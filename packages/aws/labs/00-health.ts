// Phase 0: confirm LocalStack is up and which services it reports.
import { awsConfig } from "../src";

const endpoint = awsConfig.endpoint ?? "http://localhost:4566";
const res = await fetch(`${endpoint}/_localstack/health`);
const body = (await res.json()) as { services: Record<string, string>; version: string };

console.log("LocalStack version:", body.version);
for (const [name, status] of Object.entries(body.services)) {
  console.log(`${name.padEnd(22)} ${status}`);
}
