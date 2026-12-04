import type { ReadingPosition } from "./reading-positions";

interface BlockRect {
  top: number;
  height: number;
}

/**
 * How far through an article body the reader is: 0 while its top is at or
 * below the top of the screen, 1 once its end reaches the bottom of the
 * screen. A body that fits on one screen is always 1.
 */
export function bodyProgress(rect: BlockRect, viewportHeight: number): number {
  const readable = rect.height - viewportHeight;
  if (readable <= 0) return 1;
  return Math.min(1, Math.max(0, -rect.top / readable));
}

/**
 * The blocks an article body is made of, in order: its children, without the
 * ones laid out beside the text (like the contents rail).
 */
export function flowBlocks(body: Element): Element[] {
  return Array.from(body.children).filter((child) => {
    const { position } = getComputedStyle(child);
    return position !== "absolute" && position !== "fixed";
  });
}

/**
 * The block a line across the screen crosses, and how far down it. Anchoring
 * to content rather than a share of the page height keeps the position right
 * when images above it load and change the page's height.
 */
export function positionAtLine(
  blocks: BlockRect[],
  line: number
): ReadingPosition | null {
  if (blocks.length === 0) return null;
  const crossed = blocks.findIndex((block) => block.top + block.height > line);
  const index = crossed === -1 ? blocks.length - 1 : crossed;
  const { top, height } = blocks[index];
  const offset = height > 0 ? (line - top) / height : 0;
  return { block: index, offset: Math.min(1, Math.max(0, offset)) };
}

/**
 * The page scroll offset that puts `position` on the line, or undefined when
 * the post no longer has that block.
 */
export function scrollYForPosition(
  position: ReadingPosition,
  blocks: BlockRect[],
  line: number,
  scrollY: number
): number | undefined {
  const block = blocks[position.block];
  if (!block) return undefined;
  return block.top + scrollY + position.offset * block.height - line;
}
