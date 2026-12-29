// Phase 12: VPC and security groups (networking concepts). Compare these to Docker networks.
import { CreateVpcCommand, CreateSubnetCommand, CreateSecurityGroupCommand, AuthorizeSecurityGroupIngressCommand, DescribeVpcsCommand } from "@aws-sdk/client-ec2";
import { ec2 } from "../src";

const { Vpc } = await ec2.send(new CreateVpcCommand({ CidrBlock: "10.0.0.0/16" }));
const { Subnet } = await ec2.send(new CreateSubnetCommand({ VpcId: Vpc?.VpcId, CidrBlock: "10.0.1.0/24" }));
const { GroupId } = await ec2.send(new CreateSecurityGroupCommand({ GroupName: "web-sg", Description: "web traffic", VpcId: Vpc?.VpcId }));

// Allow HTTP in from anywhere. Security groups are stateful allow-lists; there are no deny rules.
await ec2.send(new AuthorizeSecurityGroupIngressCommand({
  GroupId,
  IpPermissions: [{ IpProtocol: "tcp", FromPort: 80, ToPort: 80, IpRanges: [{ CidrIp: "0.0.0.0/0" }] }],
}));

console.log("vpc:", Vpc?.VpcId, "subnet:", Subnet?.SubnetId, "sg:", GroupId);
const vpcs = await ec2.send(new DescribeVpcsCommand({}));
console.log("vpc count:", vpcs.Vpcs?.length);
