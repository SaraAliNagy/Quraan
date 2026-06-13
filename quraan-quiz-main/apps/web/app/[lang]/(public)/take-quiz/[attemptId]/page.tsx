import { QuizPlayHub } from "@/components/quiz/quiz-play-hub";

export default async function TakeQuizAttemptPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <QuizPlayHub attemptId={attemptId} />
    </div>
  );
}
