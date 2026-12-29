// Phase 5: EventBridge. Route events to a target based on a pattern.
import { PutRuleCommand, PutTargetsCommand, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { GetFunctionCommand } from "@aws-sdk/client-lambda";
import { eventBridge, lambda, ACCOUNT_ID } from "../src";

const RuleName = "payment-events";
const FunctionName = "payment-webhook";

await eventBridge.send(new PutRuleCommand({
  Name: RuleName,
  EventPattern: JSON.stringify({ source: ["payment"], "detail-type": ["PaymentSucceeded"] }),
}));

const fn = await lambda.send(new GetFunctionCommand({ FunctionName }));
await eventBridge.send(new PutTargetsCommand({
  Rule: RuleName,
  Targets: [{ Id: "payment-webhook", Arn: fn.Configuration?.FunctionArn ?? `arn:aws:lambda:us-east-1:${ACCOUNT_ID}:function:${FunctionName}` }],
}));

const res = await eventBridge.send(new PutEventsCommand({
  Entries: [{
    Source: "payment",
    DetailType: "PaymentSucceeded",
    Detail: JSON.stringify({ paymentId: "p-2", amount: 49.9 }),
  }],
}));
console.log("event entries:", res.Entries);
