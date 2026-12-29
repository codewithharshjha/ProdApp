// Phase 1: IAM. A role has a trust policy (who may assume it) and attached permissions.
import { CreateRoleCommand, CreatePolicyCommand, AttachRolePolicyCommand, ListRolesCommand } from "@aws-sdk/client-iam";
import { iam, awsConfig } from "../src";

const trustPolicy = {
  Version: "2012-10-17",
  Statement: [{ Effect: "Allow", Principal: { Service: "lambda.amazonaws.com" }, Action: "sts:AssumeRole" }],
};

const permissions = {
  Version: "2012-10-17",
  Statement: [{ Effect: "Allow", Action: ["s3:*", "sqs:*", "dynamodb:*"], Resource: "*" }],
};

try {
  await iam.send(new CreateRoleCommand({ RoleName: "shop-lambda-role", AssumeRolePolicyDocument: JSON.stringify(trustPolicy) }));
} catch (e) {
  console.log("role already exists, continuing");
}

const policy = await iam.send(new CreatePolicyCommand({ PolicyName: "shop-lab-policy", PolicyDocument: JSON.stringify(permissions) }));
await iam.send(new AttachRolePolicyCommand({ RoleName: "shop-lambda-role", PolicyArn: policy.Policy?.Arn }));

const roles = await iam.send(new ListRolesCommand({}));
console.log("roles:", roles.Roles?.map((r) => r.RoleName));
console.log("region:", awsConfig.region);
