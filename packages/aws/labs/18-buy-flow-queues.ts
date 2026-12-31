// Creates the buy-flow SQS queues and their dead-letter queues.
// Messages that fail 5 times move to "<name>-dlq" so they can be inspected and replayed.
import { CreateQueueCommand, GetQueueAttributesCommand } from "@aws-sdk/client-sqs";
import { sqs } from "../src";
// Queue names must match packages/emailService/src/sqs.ts
const QUEUES = { paymentSuccess: "payment-success", orderCreated: "order-created" } as const;

for (const name of Object.values(QUEUES)) {
  const { QueueUrl: dlqUrl } = await sqs.send(new CreateQueueCommand({ QueueName: `${name}-dlq` }));
  const dlq = await sqs.send(new GetQueueAttributesCommand({ QueueUrl: dlqUrl, AttributeNames: ["QueueArn"] }));

  const redrive = JSON.stringify({ deadLetterTargetArn: dlq.Attributes?.QueueArn, maxReceiveCount: 5 });
  // Visibility timeout: how long a message stays hidden while its handler runs.
  await sqs.send(
    new CreateQueueCommand({
      QueueName: name,
      Attributes: { RedrivePolicy: redrive, VisibilityTimeout: "60" },
    })
  );
  console.log(`queue ready: ${name} (dlq: ${name}-dlq)`);
}
