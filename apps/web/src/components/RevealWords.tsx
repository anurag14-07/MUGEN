import { Fragment } from "react";
import { revealWordPlan } from "@/lib/scroll-reveal";

export interface RevealWordsProps {
  readonly text: string;
  /** Offset into the direction/delay pattern so adjacent blocks continue the rhythm. */
  readonly start?: number;
}

/**
 * Server helper that splits a phrase into inline word spans. The closest
 * ancestor with `data-reveal` releases the words from their `data-from`
 * direction once the observer marks it revealed.
 */
export function RevealWords({ text, start = 0 }: RevealWordsProps) {
  const plan = revealWordPlan(text, start);
  const seen = new Map<string, number>();
  const keyed = plan.map((item) => {
    const occurrence = seen.get(item.word) ?? 0;
    seen.set(item.word, occurrence + 1);
    return { ...item, key: `${item.word}-${occurrence}` };
  });
  return (
    <>
      {keyed.map((item, index) => (
        <Fragment key={item.key}>
          {index > 0 ? " " : null}
          <span className={`reveal-word reveal-delay-${item.delay}`} data-from={item.from}>
            {item.word}
          </span>
        </Fragment>
      ))}
    </>
  );
}
