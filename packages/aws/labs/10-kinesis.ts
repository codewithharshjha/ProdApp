// Phase 7: Kinesis. Ordered, replayable streams (unlike SQS, records are not deleted on read).
import { CreateStreamCommand, DescribeStreamCommand, PutRecordCommand, GetShardIteratorCommand, GetRecordsCommand } from "@aws-sdk/client-kinesis";
import { kinesis } from "../src";

const StreamName = "user-activity";
try {
  await kinesis.send(new CreateStreamCommand({ StreamName, ShardCount: 1 }));
} catch {
  console.log("stream already exists");
}

// Wait until the stream is ACTIVE before writing.
while ((await kinesis.send(new DescribeStreamCommand({ StreamName }))).StreamDescription?.StreamStatus !== "ACTIVE") {
  await new Promise((r) => setTimeout(r, 500));
}

await kinesis.send(new PutRecordCommand({ StreamName, PartitionKey: "u-1", Data: Buffer.from("page_view:/products") }));

const desc = await kinesis.send(new DescribeStreamCommand({ StreamName }));
const shardId = desc.StreamDescription?.Shards?.[0]?.ShardId!;
const it = await kinesis.send(new GetShardIteratorCommand({ StreamName, ShardId: shardId, ShardIteratorType: "TRIM_HORIZON" }));

// Read twice to show replay: the records are still there.
for (let pass = 1; pass <= 2; pass++) {
  const recs = await kinesis.send(new GetRecordsCommand({ ShardIterator: it.ShardIterator }));
  console.log(`pass ${pass}:`, recs.Records?.map((r) => Buffer.from(r.Data ?? []).toString()));
}
