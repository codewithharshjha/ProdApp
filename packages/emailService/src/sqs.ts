// SQS helpers for the buy flow. Config is read lazily because services load .env after imports run.
import {
  DeleteMessageCommand,
  GetQueueUrlCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
  SQSClient,
} from "@aws-sdk/client-sqs";

export const QUEUES = {
  /** Payment service → order service: a payment was completed. */
  paymentSuccess: "payment-success",
  /** Order service → email consumer: an order was created. */
  orderCreated: "order-created",
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

let client: SQSClient | undefined;

function sqsClient() {
  if (!client) {
    const endpoint = process.env.AWS_ENDPOINT_URL;
    const local = Boolean(endpoint);
    client = new SQSClient({
      region: process.env.AWS_REGION ?? "us-east-1",
      endpoint,
      // Fake keys only for LocalStack; production uses the default credential chain.
      credentials: local
        ? {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "test",
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "test",
          }
        : undefined,
    });
  }
  return client;
}

const urlCache = new Map<string, string>();

export async function getQueueUrl(name: QueueName): Promise<string> {
  const cached = urlCache.get(name);
  if (cached) return cached;

  const { QueueUrl } = await sqsClient().send(new GetQueueUrlCommand({ QueueName: name }));
  if (!QueueUrl) throw new Error(`SQS queue not found: ${name} (run packages/aws/labs/18-buy-flow-queues.ts)`);

  urlCache.set(name, QueueUrl);
  return QueueUrl;
}

/** Sends a JSON event to a queue. */
export async function sendEvent(name: QueueName, body: unknown): Promise<void> {
  await sqsClient().send(
    new SendMessageCommand({
      QueueUrl: await getQueueUrl(name),
      MessageBody: JSON.stringify(body),
    })
  );
}

/**
 * Long-polls a queue and calls `handler` for each message.
 * A message is deleted only after the handler succeeds. If it throws, the message becomes
 * visible again and, after maxReceiveCount tries, moves to the dead-letter queue.
 * Messages that are not valid JSON are deleted, because retrying them cannot help.
 */
export function consumeQueue<T>(name: QueueName, handler: (body: T) => Promise<void>): () => void {
  let running = true;

  const loop = async () => {
    const QueueUrl = await getQueueUrl(name);
    console.log(`[SQS] consuming ${name}`);

    while (running) {
      try {
        const { Messages = [] } = await sqsClient().send(
          new ReceiveMessageCommand({ QueueUrl, MaxNumberOfMessages: 5, WaitTimeSeconds: 20 })
        );

        for (const message of Messages) {
          const remove = () =>
            sqsClient().send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle: message.ReceiptHandle }));

          let body: T;
          try {
            body = JSON.parse(message.Body ?? "");
          } catch {
            console.error(`[SQS] ${name}: dropping message that is not JSON`);
            await remove();
            continue;
          }

          try {
            await handler(body);
            await remove();
          } catch (error) {
            console.error(`[SQS] ${name}: handler failed, message will be retried`, error);
          }
        }
      } catch (error) {
        console.error(`[SQS] ${name}: receive failed, retrying in 5s`, error);
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  };

  loop().catch((error) => console.error(`[SQS] ${name}: consumer stopped`, error));

  return () => {
    running = false;
  };
}
