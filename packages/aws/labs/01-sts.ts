// Phase 1: STS. Who am I, as far as AWS is concerned?
import { GetCallerIdentityCommand } from "@aws-sdk/client-sts";
import { sts } from "../src";

const id = await sts.send(new GetCallerIdentityCommand({}));
console.log({ account: id.Account, arn: id.Arn, userId: id.UserId });
