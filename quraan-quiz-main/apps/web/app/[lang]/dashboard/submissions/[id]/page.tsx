import { SubmissionDetailSection } from "@/components/dashboard/submission-detail-section";

export default async function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SubmissionDetailSection attemptId={id} />;
}
