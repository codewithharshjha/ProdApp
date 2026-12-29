// Phase 3: SQS. A queue: each message is processed by one consumer, then deleted.
import { CreateQueueCommand, SendMessageCommand, ReceiveMessageCommand, DeleteMessageCommand, GetQueueAttributesCommand } from "@aws-sdk/client-sqs";
import { sqs } from "../src";

const { QueueUrl: dlqUrl } = await sqs.send(new CreateQueueCommand({ QueueName: "orders-dlq" }));
const dlqAttrs = await sqs.send(new GetQueueAttributesCommand({ QueueUrl: dlqUrl, AttributeNames: ["QueueArn"] }));

// Messages that fail 3 times move to the dead-letter queue.
const redrive = JSON.stringify({ deadLetterTargetArn: dlqAttrs.Attributes?.QueueArn, maxReceiveCount: 3 });
const { QueueUrl } = await sqs.send(new CreateQueueCommand({ QueueName: "orders-q", Attributes: { RedrivePolicy: redrive, VisibilityTimeout: "30" } }));

await sqs.send(new SendMessageCommand({ QueueUrl, MessageBody: JSON.stringify({ type: "order.created", orderId: "o-1" }) }));

const { Messages = [] } = await sqs.send(new ReceiveMessageCommand({ QueueUrl, MaxNumberOfMessages: 5, WaitTimeSeconds: 2 }));
for (const m of Messages) {
  console.log("processing:", m.Body);
  await sqs.send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle: m.ReceiptHandle }));
}
