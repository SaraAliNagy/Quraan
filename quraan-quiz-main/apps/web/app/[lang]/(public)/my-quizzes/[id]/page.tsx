import { MyQuizDetailHub } from "@/components/my-quizzes/my-quiz-detail-hub";

export default async function MyQuizDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <MyQuizDetailHub attemptId={id} />
    </div>
  );
}
