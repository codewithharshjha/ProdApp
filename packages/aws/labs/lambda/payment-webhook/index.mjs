// Phase 5: a Lambda handler. Packaged as a zip by labs/07-lambda.ts.
export const handler = async (event) => {
  console.log("payment event:", JSON.stringify(event));
  return { statusCode: 200, body: JSON.stringify({ ok: true, received: event }) };
};
