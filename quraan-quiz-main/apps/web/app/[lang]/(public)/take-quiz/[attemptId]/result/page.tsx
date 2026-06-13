import { Suspense } from "react";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { QuizResultHub } from "@/components/quiz/result-hub";

export default async function TakeQuizResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <QuizResultHub attemptId={attemptId} />
      </Suspense>
    </div>
  );
}
