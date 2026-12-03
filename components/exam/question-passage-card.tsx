import { RichContent } from "./rich-content";
import type { QuestionPassage } from "@/lib/exam/types";

export function QuestionPassageCard({
  passage,
}: Readonly<{ passage: QuestionPassage }>) {
  const headingId = `passage-heading-${passage.seq}`;

  return (
    <section
      id={`passage-${passage.seq}`}
      aria-labelledby={headingId}
      className="scroll-mt-24 rounded-2xl border border-primary/20 bg-primary/5 px-5 py-5 sm:px-8 sm:py-6"
    >
      <h2 id={headingId} className="mb-3 text-sm font-bold text-primary">
        {passage.firstNumber}~{passage.lastNumber}번 공통 지문
      </h2>
      <RichContent
        content={passage.text}
        images={passage.images}
        tables={passage.tables}
        className="text-sm leading-7 text-foreground sm:text-base"
      />
    </section>
  );
}
