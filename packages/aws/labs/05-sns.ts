// Phase 3: SNS. Pub/sub: one publish fans out to every subscriber (here, two SQS queues).
import { CreateTopicCommand, SubscribeCommand, PublishCommand } from "@aws-sdk/client-sns";
import { CreateQueueCommand, GetQueueAttributesCommand, ReceiveMessageCommand } from "@aws-sdk/client-sqs";
import { sns, sqs } from "../src";

const { TopicArn } = await sns.send(new CreateTopicCommand({ Name: "order-events" }));

const queues = ["inventory-q", "email-q"];
for (const name of queues) {
  const { QueueUrl } = await sqs.send(new CreateQueueCommand({ QueueName: name }));
  const { Attributes } = await sqs.send(new GetQueueAttributesCommand({ QueueUrl, AttributeNames: ["QueueArn"] }));
  await sns.send(new SubscribeCommand({ TopicArn, Protocol: "sqs", Endpoint: Attributes?.QueueArn }));
}

await sns.send(new PublishCommand({ TopicArn, Message: JSON.stringify({ type: "order.created", orderId: "o-2" }) }));
console.log("published to", TopicArn);

// Both queues should now contain the same message.
for (const name of queues) {
  const { QueueUrl } = await sqs.send(new CreateQueueCommand({ QueueName: name }));
  const { Messages = [] } = await sqs.send(new ReceiveMessageCommand({ QueueUrl, WaitTimeSeconds: 2 }));
  console.log(name, "received", Messages.length, "message(s)");
}
