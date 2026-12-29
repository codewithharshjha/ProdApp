// Phase 5: Lambda. Zip the handler, create the function, invoke it.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { CreateFunctionCommand, InvokeCommand, GetFunctionCommand } from "@aws-sdk/client-lambda";
import { lambda, ACCOUNT_ID } from "../src";

const dir = "labs/lambda/payment-webhook";
const zipPath = "labs/lambda/payment-webhook.zip";

// Zip with PowerShell on Windows, zip on Linux and macOS.
if (process.platform === "win32") {
  execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${dir}/*' -DestinationPath '${zipPath}' -Force"`);
} else {
  execSync(`cd ${dir} && zip -r ../payment-webhook.zip .`);
}

const FunctionName = "payment-webhook";
try {
  await lambda.send(new CreateFunctionCommand({
    FunctionName,
    Runtime: "nodejs20.x",
    Role: `arn:aws:iam::${ACCOUNT_ID}:role/shop-lambda-role`,
    Handler: "index.handler",
    Code: { ZipFile: readFileSync(zipPath) },
  }));
} catch {
  console.log("function already exists");
}

await lambda.send(new GetFunctionCommand({ FunctionName })); // confirms it exists

const res = await lambda.send(new InvokeCommand({
  FunctionName,
  Payload: JSON.stringify({ paymentId: "p-1", status: "succeeded" }),
}));
console.log("response:", Buffer.from(res.Payload ?? []).toString());
