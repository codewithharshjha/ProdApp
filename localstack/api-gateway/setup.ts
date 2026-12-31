/**
 * Creates the API gateway inside LocalStack (REST API v1):
 *   - Lambda authorizer that verifies the Clerk session token
 *   - Routes /products, /orders, /payments, /users (plus {proxy+}) using HTTP_PROXY integrations
 *   - Every route requires the authorizer; the verified Clerk user id is sent to services as x-user-id
 *
 * Run from the repo root:  npx tsx localstack/api-gateway/setup.ts
 * Re-running deletes the previous gateway and creates a fresh one.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import AdmZip from "adm-zip";
import {
  APIGatewayClient,
  CreateAuthorizerCommand,
  CreateDeploymentCommand,
  CreateResourceCommand,
  CreateRestApiCommand,
  DeleteRestApiCommand,
  GetResourcesCommand,
  GetRestApisCommand,
  PutIntegrationCommand,
  PutMethodCommand,
} from "@aws-sdk/client-api-gateway";
import {
  AddPermissionCommand,
  CreateFunctionCommand,
  DeleteFunctionCommand,
  GetFunctionCommand,
  LambdaClient,
  ResourceNotFoundException,
} from "@aws-sdk/client-lambda";

const ROOT = path.resolve(__dirname, "../..");
const ENDPOINT = process.env.LOCALSTACK_ENDPOINT ?? "http://localhost:4566";
const REGION = process.env.AWS_REGION ?? "us-east-1";
const ACCOUNT = "000000000000";
const API_NAME = "turborepo-gateway";
const STAGE = "local";
const AUTHORIZER_FN = "turborepo-clerk-authorizer";
// Host where the services run. LocalStack reaches them through the Docker host.
const UPSTREAM_HOST = process.env.UPSTREAM_HOST ?? "host.docker.internal";

const SERVICES = [
  { prefix: "products", port: 8003 },
  { prefix: "orders", port: 8001 },
  { prefix: "payments", port: 8002 },
  { prefix: "users", port: 8004 },
];

const credentials = { accessKeyId: "test", secretAccessKey: "test" };
const lambda = new LambdaClient({ endpoint: ENDPOINT, region: REGION, credentials });
const apigw = new APIGatewayClient({ endpoint: ENDPOINT, region: REGION, credentials });

/** Reads a key from the environment, falling back to apps/client/.env. The value is never printed. */
function readSecret(key: string): string {
  if (process.env[key]) return process.env[key]!;
  const file = path.join(ROOT, "apps/client/.env");
  if (existsSync(file)) {
    const line = readFileSync(file, "utf8")
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${key}=`));
    if (line) return line.slice(key.length + 1).trim();
  }
  throw new Error(`${key} not found in environment or apps/client/.env`);
}

async function bundleAuthorizer(): Promise<Buffer> {
  const outfile = path.join(__dirname, "dist/authorizer.js");
  await build({
    entryPoints: [path.join(__dirname, "authorizer/index.ts")],
    bundle: true,
    platform: "node",
    target: "node20",
    format: "cjs",
    outfile,
    minify: true,
  });
  const zip = new AdmZip();
  zip.addLocalFile(outfile, "", "index.js");
  return zip.toBuffer();
}

async function deployAuthorizerLambda(zipFile: Buffer): Promise<string> {
  try {
    await lambda.send(new DeleteFunctionCommand({ FunctionName: AUTHORIZER_FN }));
  } catch (e) {
    if (!(e instanceof ResourceNotFoundException)) throw e;
  }

  const created = await lambda.send(
    new CreateFunctionCommand({
      FunctionName: AUTHORIZER_FN,
      Runtime: "nodejs20.x",
      Handler: "index.handler",
      Role: `arn:aws:iam::${ACCOUNT}:role/lambda-role`,
      Code: { ZipFile: zipFile },
      Timeout: 10,
      Environment: {
        Variables: {
          CLERK_SECRET_KEY: readSecret("CLERK_SECRET_KEY"),
          CLERK_AUTHORIZED_PARTIES:
            process.env.CLERK_AUTHORIZED_PARTIES ??
            "http://localhost:3000,http://localhost:3002,http://localhost:3003",
        },
      },
    })
  );

  // LocalStack creates functions asynchronously; wait until the function is active.
  for (let i = 0; i < 60; i++) {
    const status = await lambda.send(new GetFunctionCommand({ FunctionName: AUTHORIZER_FN }));
    if (status.Configuration?.State === "Active") break;
    await new Promise((r) => setTimeout(r, 1000));
  }

  return created.FunctionArn!;
}

async function deleteOldApis() {
  const apis = await apigw.send(new GetRestApisCommand({}));
  for (const api of apis.items ?? []) {
    if (api.name === API_NAME && api.id) {
      await apigw.send(new DeleteRestApiCommand({ restApiId: api.id }));
      console.log(`Deleted previous gateway ${api.id}`);
    }
  }
}

async function main() {
  console.log("Bundling Clerk authorizer...");
  const zip = await bundleAuthorizer();

  console.log("Deploying authorizer Lambda...");
  const fnArn = await deployAuthorizerLambda(zip);

  await deleteOldApis();

  const api = await apigw.send(new CreateRestApiCommand({ name: API_NAME }));
  const restApiId = api.id!;
  console.log(`Created REST API ${restApiId}`);

  const resources = await apigw.send(new GetResourcesCommand({ restApiId }));
  const rootId = resources.items?.find((r) => r.path === "/")?.id;
  if (!rootId) throw new Error("Root resource not found");

  const authorizer = await apigw.send(
    new CreateAuthorizerCommand({
      restApiId,
      name: "clerk-authorizer",
      type: "TOKEN",
      authorizerUri: `arn:aws:apigateway:${REGION}:lambda:path/2015-03-31/functions/${fnArn}/invocations`,
      identitySource: "method.request.header.Authorization",
      authorizerResultTtlInSeconds: 0,
    })
  );
  const authorizerId = authorizer.id!;

  await lambda.send(
    new AddPermissionCommand({
      FunctionName: AUTHORIZER_FN,
      StatementId: `apigw-${restApiId}`,
      Action: "lambda:InvokeFunction",
      Principal: "apigateway.amazonaws.com",
      SourceArn: `arn:aws:execute-api:${REGION}:${ACCOUNT}:${restApiId}/authorizers/${authorizerId}`,
    })
  );

  for (const svc of SERVICES) {
    const serviceResource = await apigw.send(
      new CreateResourceCommand({ restApiId, parentId: rootId, pathPart: svc.prefix })
    );
    const proxyResource = await apigw.send(
      new CreateResourceCommand({ restApiId, parentId: serviceResource.id!, pathPart: "{proxy+}" })
    );

    const targets = [
      { resourceId: serviceResource.id!, uri: `http://${UPSTREAM_HOST}:${svc.port}/${svc.prefix}`, proxy: false },
      { resourceId: proxyResource.id!, uri: `http://${UPSTREAM_HOST}:${svc.port}/${svc.prefix}/{proxy}`, proxy: true },
    ];

    for (const t of targets) {
      await apigw.send(
        new PutMethodCommand({
          restApiId,
          resourceId: t.resourceId,
          httpMethod: "ANY",
          authorizationType: "CUSTOM",
          authorizerId,
          requestParameters: t.proxy ? { "method.request.path.proxy": true } : {},
        })
      );

      await apigw.send(
        new PutIntegrationCommand({
          restApiId,
          resourceId: t.resourceId,
          httpMethod: "ANY",
          type: "HTTP_PROXY",
          integrationHttpMethod: "ANY",
          uri: t.uri,
          connectionType: "INTERNET",
          requestParameters: {
            // Overwrites anything the client sent: only the verified Clerk user id reaches services.
            "integration.request.header.x-user-id": "context.authorizer.userId",
            ...(t.proxy ? { "integration.request.path.proxy": "method.request.path.proxy" } : {}),
          },
        })
      );
    }
    console.log(`Routes added: /${svc.prefix} and /${svc.prefix}/{proxy+} -> ${UPSTREAM_HOST}:${svc.port}`);
  }

  await apigw.send(new CreateDeploymentCommand({ restApiId, stageName: STAGE }));

  console.log("\nGateway ready.");
  console.log(`API_GATEWAY_URL=${ENDPOINT}/restapis/${restApiId}/${STAGE}/_user_request_`);
}

main().catch((error) => {
  console.error("Gateway setup failed:", error);
  process.exit(1);
});
