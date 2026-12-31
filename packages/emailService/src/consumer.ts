// Consumers for the buy flow. Both acknowledge a message only after their work succeeds.
import { consumeQueue, QUEUES } from "./sqs.js";
import { sendOrderEmail } from "./sendEmail.js";

type PaymentSuccessEvent = { paymentId?: string; userId: string; items: unknown[] };
type OrderCreatedEvent = { order: any; email: string };

function isValidPaymentSuccess(data: unknown): data is PaymentSuccessEvent {
  return Boolean(
    data &&
      typeof data === "object" &&
      typeof (data as { userId?: unknown }).userId === "string" &&
      Array.isArray((data as { items?: unknown }).items)
  );
}

/** Order service: creates the order for each completed payment. */
export function CreatingOrderAfterpaymentSuccessConsumer(
  createOrder: (userId: string, input: { items: unknown[] }) => Promise<unknown>
) {
  return consumeQueue<PaymentSuccessEvent>(QUEUES.paymentSuccess, async (data) => {
    if (!isValidPaymentSuccess(data)) {
      // Retrying a malformed event cannot succeed, so drop it with a warning.
      console.warn("[Consumer] Skipping malformed payment-success message:", data);
      return;
    }
    await createOrder(data.userId, { items: data.items });
    console.log("[Consumer] Order created for user:", data.userId);
  });
}

/** Email: sends the order confirmation for each created order. */
export function startEmailConsumer() {
  console.log("[Consumer] Starting order-created consumer...");
  return consumeQueue<OrderCreatedEvent>(QUEUES.orderCreated, async ({ order, email }) => {
    await sendOrderEmail(order, email);
  });
}
