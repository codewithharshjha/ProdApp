import { S3Client } from "@aws-sdk/client-s3";
import { SQSClient } from "@aws-sdk/client-sqs";
import { SNSClient } from "@aws-sdk/client-sns";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { LambdaClient } from "@aws-sdk/client-lambda";
import { EventBridgeClient } from "@aws-sdk/client-eventbridge";
import { SFNClient } from "@aws-sdk/client-sfn";
import { KinesisClient } from "@aws-sdk/client-kinesis";
import { STSClient } from "@aws-sdk/client-sts";
import { IAMClient } from "@aws-sdk/client-iam";
import { SecretsManagerClient } from "@aws-sdk/client-secrets-manager";
import { SSMClient } from "@aws-sdk/client-ssm";
import { KMSClient } from "@aws-sdk/client-kms";
import { CloudWatchLogsClient } from "@aws-sdk/client-cloudwatch-logs";
import { CloudWatchClient } from "@aws-sdk/client-cloudwatch";
import { EC2Client } from "@aws-sdk/client-ec2";
import { CloudFormationClient } from "@aws-sdk/client-cloudformation";
import { CloudFrontClient } from "@aws-sdk/client-cloudfront";
import { awsConfig, isLocal } from "./config";

const base = {
  region: awsConfig.region,
  endpoint: awsConfig.endpoint,
  credentials: awsConfig.credentials,
};

// S3 needs path-style URLs when talking to LocalStack.
export const s3 = new S3Client({ ...base, forcePathStyle: isLocal });
export const sqs = new SQSClient(base);
export const sns = new SNSClient(base);
export const dynamo = new DynamoDBClient(base);
export const lambda = new LambdaClient(base);
export const eventBridge = new EventBridgeClient(base);
export const sfn = new SFNClient(base);
export const kinesis = new KinesisClient(base);
export const sts = new STSClient(base);
export const iam = new IAMClient(base);
export const secrets = new SecretsManagerClient(base);
export const ssm = new SSMClient(base);
export const kms = new KMSClient(base);
export const logs = new CloudWatchLogsClient(base);
export const cloudwatch = new CloudWatchClient(base);
export const ec2 = new EC2Client(base);
export const cfn = new CloudFormationClient(base);
// CloudFront is a global service, so its region is always us-east-1 on real AWS.
export const cloudfront = new CloudFrontClient({ ...base, region: "us-east-1" });

export { awsConfig, isLocal, ACCOUNT_ID } from "./config";
export { cdnUrl } from "./cdn";
