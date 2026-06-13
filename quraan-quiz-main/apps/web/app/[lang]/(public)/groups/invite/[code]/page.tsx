import { GroupInvite } from "@/components/groups/group-invite";

export default async function GroupInvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-10">
      <GroupInvite code={code} />
    </div>
  );
}
