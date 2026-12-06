import { notFound } from "next/navigation";
import { TestRunner } from "@/components/TestRunner";
import { isExamId } from "@/lib/exams";

export const dynamic = "force-dynamic";

export default async function TestPage({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  if (!isExamId(exam)) notFound();
  return <TestRunner exam={exam} serverTranscription={Boolean(process.env.OPENAI_API_KEY)} />;
}
