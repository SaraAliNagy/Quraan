import { GroupMemberStats } from "@/components/groups/group-member-stats";

export default async function GroupMemberStatsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <GroupMemberStats groupId={id} />
    </div>
  );
}
