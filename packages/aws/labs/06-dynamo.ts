// Phase 4: DynamoDB. Design keys around your access patterns; prefer Query over Scan.
import { CreateTableCommand, PutItemCommand, QueryCommand } from "@aws-sdk/client-dynamodb";
import { dynamo } from "../src";

const TableName = "Orders";

try {
  await dynamo.send(new CreateTableCommand({
    TableName,
    AttributeDefinitions: [
      { AttributeName: "userId", AttributeType: "S" },
      { AttributeName: "orderId", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "userId", KeyType: "HASH" },   // partition key
      { AttributeName: "orderId", KeyType: "RANGE" }, // sort key
    ],
    BillingMode: "PAY_PER_REQUEST",
  }));
} catch {
  console.log("table already exists");
}

await dynamo.send(new PutItemCommand({
  TableName,
  Item: { userId: { S: "u-1" }, orderId: { S: "o-100" }, status: { S: "PAID" }, total: { N: "49.90" } },
}));

// All orders for one user: a single efficient Query.
const res = await dynamo.send(new QueryCommand({
  TableName,
  KeyConditionExpression: "userId = :u",
  ExpressionAttributeValues: { ":u": { S: "u-1" } },
}));
console.log("orders for u-1:", res.Items);
