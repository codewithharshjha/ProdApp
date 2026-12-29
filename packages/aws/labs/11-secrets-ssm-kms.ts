// Phase 8: Secrets Manager (sensitive values), SSM Parameter Store (plain config), KMS (encryption keys).
import { CreateSecretCommand, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";
import { PutParameterCommand, GetParameterCommand } from "@aws-sdk/client-ssm";
import { CreateKeyCommand, EncryptCommand, DecryptCommand } from "@aws-sdk/client-kms";
import { secrets, ssm, kms } from "../src";

try {
  await secrets.send(new CreateSecretCommand({ Name: "shop/dev/db-password", SecretString: "dev-only-password" }));
} catch {
  console.log("secret already exists");
}
const secret = await secrets.send(new GetSecretValueCommand({ SecretId: "shop/dev/db-password" }));
console.log("secret length:", secret.SecretString?.length); // print length, not the value

await ssm.send(new PutParameterCommand({ Name: "/shop/dev/feature-new-checkout", Value: "true", Type: "String", Overwrite: true }));
const param = await ssm.send(new GetParameterCommand({ Name: "/shop/dev/feature-new-checkout" }));
console.log("feature flag:", param.Parameter?.Value);

const key = await kms.send(new CreateKeyCommand({ Description: "shop lab key" }));
const enc = await kms.send(new EncryptCommand({ KeyId: key.KeyMetadata?.KeyId, Plaintext: Buffer.from("card-token-123") }));
const dec = await kms.send(new DecryptCommand({ CiphertextBlob: enc.CiphertextBlob }));
console.log("kms round-trip:", Buffer.from(dec.Plaintext ?? []).toString());
