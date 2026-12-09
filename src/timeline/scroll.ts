// Turns how far the reader has scrolled into a point on the timeline. Each
// chapter's section is an anchor, so a chapter's scene arrives as its words
// do; between anchors the position is linear in the scroll.

export interface Anchor {
  readonly scroll: number;
  readonly position: number;
}

export function scrollToPosition(scroll: number, anchors: readonly Anchor[]): number {
  if (anchors.length === 0) return 0;
  const first = anchors[0]!;
  if (scroll <= first.scroll) return first.position;
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1]!;
    const b = anchors[i]!;
    if (scroll <= b.scroll) {
      const span = b.scroll - a.scroll;
      return span > 0 ? a.position + ((scroll - a.scroll) / span) * (b.position - a.position) : b.position;
    }
  }
  return anchors.at(-1)!.position;
}
