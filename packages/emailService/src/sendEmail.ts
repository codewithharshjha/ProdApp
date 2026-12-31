// Sends the order confirmation email with Resend. Throws on failure so the SQS message is retried.
import { Resend } from "resend";

let resend: Resend | undefined;

function client() {
  if (!resend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error("RESEND_API_KEY is not set");
    resend = new Resend(key);
  }
  return resend;
}

export async function sendOrderEmail(order: any, useremail: string) {
  console.log("Sending order email for order:", order?.id ?? order?.orderId, "to:", useremail);

  const { error } = await client().emails.send({
    from: process.env.ORDER_EMAIL_FROM ?? "onboarding@resend.dev",
    to: useremail,
    subject: "Order Confirmation",
    html: `
      <h1>Thanks for your order!</h1>
      <p>Order ID: ${order?.orderId ?? order?.id}</p>
    `,
  });

  if (error) throw new Error(`Resend rejected the email: ${error.message}`);
  console.log("Order email sent to:", useremail);
}
