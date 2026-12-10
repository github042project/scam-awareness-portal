/**
 * Block registry: maps each `type` in a lesson's blocks (src/lib/content.ts)
 * to the component that renders it. To add a new activity type, add it to
 * the Block union in content.ts, the editor schema, and this map.
 */
import type { Block } from "@/lib/content";
import type { BlockProps } from "./Feedback";
import { ReadCards } from "./activities/ReadCards";
import { VideoBlock } from "./activities/VideoBlock";
import { Matching } from "./activities/Matching";
import { SortList } from "./activities/SortList";
import { SpotThePhish } from "./activities/SpotThePhish";
import { RealOrFake } from "./activities/RealOrFake";
import { FlipCards } from "./activities/FlipCards";

type Registry = { [T in Block["type"]]: React.ComponentType<BlockProps<Extract<Block, { type: T }>>> };

export const BLOCKS: Registry = {
  cards: ReadCards,
  video: VideoBlock,
  matching: Matching,
  sort: SortList,
  spot: SpotThePhish,
  realOrFake: RealOrFake,
  flip: FlipCards,
};

/** Short label for the step indicator. */
export const BLOCK_LABELS: Record<Block["type"], string> = {
  cards: "Read",
  video: "Watch",
  matching: "Match",
  sort: "Order",
  spot: "Spot",
  realOrFake: "Real or fake",
  flip: "Key terms",
};

/** Reading and video screens never block "Continue". */
export const PASSIVE: ReadonlySet<Block["type"]> = new Set(["cards", "video"]);

export function BlockView({ block, onDone }: { block: Block; onDone: () => void }) {
  const C = BLOCKS[block.type] as React.ComponentType<BlockProps<Block>>;
  return <C block={block} onDone={onDone} />;
}
