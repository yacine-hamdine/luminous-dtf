"use client";

import { useEffect, useState, type RefObject } from "react";

export interface StageScale {
  /** Displayed stage size in CSS pixels. */
  width: number;
  height: number;
  /** displayed / natural. Apply to the Stage so drawing stays in natural coords. */
  scale: number;
  /** Multiplier that exports toDataURL at the mockup's natural resolution. */
  exportPixelRatio: number;
}

/**
 * Konva writes an inline `width`/`height` onto its container and canvas, which
 * beats any `w-full` class. A mockup wider than its column therefore rendered
 * at full natural size and was simply clipped by the wrapper — the right-hand
 * side of the garment and part of the print-area guide were invisible.
 *
 * Measuring the container and scaling the stage keeps the whole mockup on
 * screen while letting callers keep working in natural-image coordinates.
 *
 * Takes the container ref rather than returning one so the result is plain
 * numbers, which keeps it usable directly in render.
 */
export function useStageScale(
  containerRef: RefObject<HTMLElement | null>,
  naturalWidth: number,
  naturalHeight: number,
  maxScale = 1,
): StageScale {
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    setContainerWidth(node.clientWidth);
    const observer = new ResizeObserver(() => setContainerWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [containerRef]);

  const safeNaturalWidth = naturalWidth > 0 ? naturalWidth : 1;
  // Before the first measurement, fall back to natural size so the stage is
  // never created with a zero dimension.
  const scale =
    containerWidth > 0 ? Math.min(maxScale, containerWidth / safeNaturalWidth) : maxScale;

  return {
    width: Math.round(safeNaturalWidth * scale),
    height: Math.round(naturalHeight * scale),
    scale,
    exportPixelRatio: scale > 0 ? 1 / scale : 1,
  };
}
