// Phase 6: Step Functions. Coordinate steps with retries and a compensation path on failure.
import { CreateStateMachineCommand, StartExecutionCommand, DescribeExecutionCommand } from "@aws-sdk/client-sfn";
import { sfn, ACCOUNT_ID } from "../src";

const definition = {
  StartAt: "ReserveInventory",
  States: {
    ReserveInventory: { Type: "Wait", Seconds: 1, Next: "ChargePayment" },
    ChargePayment: {
      Type: "Pass",
      Result: { charged: true },
      ResultPath: "$.payment",
      Next: "SendEmail",
      Catch: [{ ErrorEquals: ["States.ALL"], Next: "Compensate" }],
    },
    SendEmail: { Type: "Succeed" },
    Compensate: { Type: "Fail", Error: "PaymentFailed", Cause: "Releasing reserved inventory" },
  },
};

const { stateMachineArn } = await sfn.send(new CreateStateMachineCommand({
  name: "order-workflow",
  definition: JSON.stringify(definition),
  roleArn: `arn:aws:iam::${ACCOUNT_ID}:role/shop-lambda-role`,
}));

const exec = await sfn.send(new StartExecutionCommand({ stateMachineArn, input: JSON.stringify({ orderId: "o-3" }) }));
await new Promise((r) => setTimeout(r, 2000));
const status = await sfn.send(new DescribeExecutionCommand({ executionArn: exec.executionArn }));
console.log("execution status:", status.status);
