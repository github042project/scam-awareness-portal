"use client";
/**
 * Renders a single lesson screen exactly as a trainee sees it, for the admin
 * "Preview" toggle. Uses the real learner block components inside a no-op
 * course context so nothing is tracked or saved.
 */
import { BlockView } from "@/components/learn/blocks";
import { PreviewProvider } from "@/lib/progress";

/* eslint-disable @typescript-eslint/no-explicit-any */

export function ScreenPreview({ block }: { block: any }) {
  return (
    <PreviewProvider>
      <div className="learn rounded-xl border border-dashed border-line bg-canvas/40 p-5 sm:p-6">
        <div className="mx-auto max-w-prose">
          <BlockView key={JSON.stringify(block)} block={block} onDone={() => {}} />
        </div>
      </div>
    </PreviewProvider>
  );
}
