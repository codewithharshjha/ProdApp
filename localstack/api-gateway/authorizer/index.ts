import { verifyToken } from "@clerk/backend";

/**
 * API Gateway (LocalStack) TOKEN authorizer.
 * Verifies the Clerk session token sent as `Authorization: Bearer <token>` and returns an
 * IAM policy allowing the call, with the Clerk user id in the context. The gateway forwards
 * that user id to services as `x-user-id`.
 */
type TokenAuthorizerEvent = {
  type?: string;
  authorizationToken?: string;
  methodArn: string;
};

type PolicyResponse = {
  principalId: string;
  policyDocument: {
    Version: "2012-10-17";
    Statement: { Action: "execute-api:Invoke"; Effect: "Allow" | "Deny"; Resource: string }[];
  };
  context?: Record<string, string>;
};

/** Allow every method of this API stage so one authorization covers all routes. */
const widenResource = (methodArn: string) => {
  // arn:aws:execute-api:region:account:apiId/stage/METHOD/path
  const parts = methodArn.split(":");
  const [apiId, stage] = (parts[5] ?? "").split("/");
  return [...parts.slice(0, 5), `${apiId}/${stage}/*`].join(":");
};

const deny = (methodArn: string): PolicyResponse => ({
  principalId: "anonymous",
  policyDocument: {
    Version: "2012-10-17",
    Statement: [{ Action: "execute-api:Invoke", Effect: "Deny", Resource: widenResource(methodArn) }],
  },
});

export const handler = async (event: TokenAuthorizerEvent): Promise<PolicyResponse> => {
  const header = event.authorizationToken ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";

  if (!token) return deny(event.methodArn);

  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    console.error("CLERK_SECRET_KEY is not set on the authorizer Lambda");
    return deny(event.methodArn);
  }

  const authorizedParties = (process.env.CLERK_AUTHORIZED_PARTIES ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  try {
    const claims = await verifyToken(token, {
      secretKey,
      ...(authorizedParties.length ? { authorizedParties } : {}),
    });
    if (!claims.sub) return deny(event.methodArn);

    return {
      principalId: claims.sub,
      policyDocument: {
        Version: "2012-10-17",
        Statement: [
          { Action: "execute-api:Invoke", Effect: "Allow", Resource: widenResource(event.methodArn) },
        ],
      },
      context: { userId: claims.sub },
    };
  } catch (error) {
    console.error("Token verification failed:", error);
    return deny(event.methodArn);
  }
};
