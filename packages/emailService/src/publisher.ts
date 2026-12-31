// Publishes buy-flow events to SQS.
import { QUEUES, sendEvent } from "./sqs.js";

/** Payment service: called by the Stripe webhook after a payment is marked PAID. */
export async function publishPaymentSuccess(data: { paymentId: string; userId: string; items: unknown[] }) {
  await sendEvent(QUEUES.paymentSuccess, data);
  console.log("Published payment-success for payment:", data.paymentId);
}

/** Order service: called after an order is created. */
export async function publishOrderEmail(order: unknown, email: string) {
  await sendEvent(QUEUES.orderCreated, { order, email });
  console.log("Published order-created for:", email);
}
