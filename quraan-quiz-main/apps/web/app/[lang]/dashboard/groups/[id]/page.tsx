import { GroupMembersManager } from "@/components/groups/group-members-manager";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <GroupMembersManager groupId={id} />;
}
