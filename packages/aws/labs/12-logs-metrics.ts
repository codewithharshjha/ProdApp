// Phase 9: CloudWatch Logs (text events) and Metrics (numbers over time).
import { CreateLogGroupCommand, CreateLogStreamCommand, PutLogEventsCommand, FilterLogEventsCommand } from "@aws-sdk/client-cloudwatch-logs";
import { PutMetricDataCommand } from "@aws-sdk/client-cloudwatch";
import { logs, cloudwatch } from "../src";

const logGroupName = "/shop/order-service";
const logStreamName = "lab-run-1";

try {
  await logs.send(new CreateLogGroupCommand({ logGroupName }));
} catch {
  console.log("log group already exists");
}
try {
  await logs.send(new CreateLogStreamCommand({ logGroupName, logStreamName }));
} catch {
  console.log("log stream already exists");
}

await logs.send(new PutLogEventsCommand({
  logGroupName,
  logStreamName,
  logEvents: [{ timestamp: Date.now(), message: "order.created orderId=o-4" }],
}));

const found = await logs.send(new FilterLogEventsCommand({ logGroupName, filterPattern: "order.created" }));
console.log("matching log events:", found.events?.length);

await cloudwatch.send(new PutMetricDataCommand({
  Namespace: "Shop/Orders",
  MetricData: [{ MetricName: "OrdersCreated", Value: 1, Unit: "Count" }],
}));
console.log("metric published: Shop/Orders OrdersCreated");
