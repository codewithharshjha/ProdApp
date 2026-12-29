// Phase 10: CloudFormation. Describe resources in a template; AWS creates and tracks them as one stack.
import { readFileSync } from "node:fs";
import { CreateStackCommand, DeleteStackCommand, DescribeStacksCommand, waitUntilStackCreateComplete, waitUntilStackDeleteComplete } from "@aws-sdk/client-cloudformation";
import { cfn } from "../src";

const StackName = "shop-dev";
const TemplateBody = readFileSync("infra/stack.yaml", "utf8");

// Remove a leftover stack from an earlier failed run so the lab can be re-run.
try {
  await cfn.send(new DeleteStackCommand({ StackName }));
  await waitUntilStackDeleteComplete({ client: cfn, maxWaitTime: 120 }, { StackName });
  console.log("deleted leftover stack");
} catch {
  // no existing stack
}

await cfn.send(new CreateStackCommand({ StackName, TemplateBody }));
await waitUntilStackCreateComplete({ client: cfn, maxWaitTime: 120 }, { StackName });

const { Stacks } = await cfn.send(new DescribeStacksCommand({ StackName }));
console.log("stack:", Stacks?.[0]?.StackName, Stacks?.[0]?.StackStatus);
