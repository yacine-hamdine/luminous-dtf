"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Konva from "konva";
import { Layer, Rect, Stage, Transformer } from "react-konva";
import type { PrintArea } from "@/types";
import { useStageScale } from "@/lib/useStageScale";

const TEMPLATE_WIDTH = 600;
const TEMPLATE_HEIGHT = 800;
const MIN_SIZE = 8;

interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TransformBox {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export default function PrintAreaCalibrator({
  mockupUrl,
  initialPrintArea,
  onSave,
}: {
  mockupUrl: string;
  initialPrintArea?: PrintArea | null;
  onSave: (printArea: PrintArea) => void;
}) {
  const stageRef = useRef<Konva.Stage | null>(null);
  const rectRef = useRef<Konva.Rect | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);

  const [mockup, setMockup] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rect, setRect] = useState<PixelRect | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.src = mockupUrl;
    image.onload = () => {
      setMockup(image);
      setSaved(false);
      const w = image.naturalWidth;
      const h = image.naturalHeight;
      if (initialPrintArea) {
        setRect({
          x: initialPrintArea.x * (w / TEMPLATE_WIDTH),
          y: initialPrintArea.y * (h / TEMPLATE_HEIGHT),
          width: initialPrintArea.width * (w / TEMPLATE_WIDTH),
          height: initialPrintArea.height * (h / TEMPLATE_HEIGHT),
        });
      } else {
        const width = w * 0.5;
        const height = h * 0.5;
        setRect({ x: (w - width) / 2, y: (h - height) / 2, width, height });
      }
    };
    image.onerror = () => setError("Could not load the mockup image.");
    return () => {
      image.onload = null;
      image.onerror = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockupUrl]);

  useEffect(() => {
    if (!rect || isDrawing) return;
    if (transformerRef.current && rectRef.current) {
      transformerRef.current.nodes([rectRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [rect, isDrawing]);

  // Releasing the pointer outside the canvas used to leave isDrawing stuck on,
  // so the next click resized instead of starting a new selection.
  useEffect(() => {
    if (!isDrawing) return;
    const stop = () => {
      setIsDrawing(false);
      startRef.current = null;
    };
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchend", stop);
    window.addEventListener("touchcancel", stop);
    return () => {
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchend", stop);
      window.removeEventListener("touchcancel", stop);
    };
  }, [isDrawing]);

  // Geometry stays in natural-image coordinates; the stage is scaled for display.
  const stageWidth = mockup?.naturalWidth ?? TEMPLATE_WIDTH;
  const stageHeight = mockup?.naturalHeight ?? TEMPLATE_HEIGHT;
  const stageBox = useStageScale(canvasBoxRef, stageWidth, stageHeight);
  const stageScale = stageBox.scale;

  const normalized = rect
    ? {
        x: round2(rect.x / (stageWidth / TEMPLATE_WIDTH)),
        y: round2(rect.y / (stageHeight / TEMPLATE_HEIGHT)),
        width: round2(rect.width / (stageWidth / TEMPLATE_WIDTH)),
        height: round2(rect.height / (stageHeight / TEMPLATE_HEIGHT)),
      }
    : null;

  const clampRect = useCallback(
    (next: PixelRect): PixelRect => {
      const width = Math.max(MIN_SIZE, Math.min(next.width, stageWidth));
      const height = Math.max(MIN_SIZE, Math.min(next.height, stageHeight));
      return {
        width,
        height,
        x: Math.max(0, Math.min(next.x, stageWidth - width)),
        y: Math.max(0, Math.min(next.y, stageHeight - height)),
      };
    },
    [stageWidth, stageHeight],
  );

  /** Any edit invalidates a previously saved area, so re-enable the save button. */
  const updateRect = useCallback((next: PixelRect) => {
    setRect(next);
    setSaved(false);
  }, []);

  /**
   * The stage is displayed scaled to the container, so raw pointer coordinates
   * are in screen space. getRelativePointerPosition() applies the inverse stage
   * transform and returns natural-image coordinates, which is what the saved
   * print area is expressed in.
   */
  const pointer = useCallback((): { x: number; y: number } | null => {
    return stageRef.current?.getRelativePointerPosition() ?? null;
  }, []);

  const beginDraw = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      // Only start a new selection when the background was hit, so dragging the
      // existing rectangle still works.
      if (e.target !== e.target.getStage()) return;
      const pos = pointer();
      if (!pos) return;
      e.evt.preventDefault();
      startRef.current = pos;
      setIsDrawing(true);
      updateRect({ x: pos.x, y: pos.y, width: 0, height: 0 });
    },
    [pointer, updateRect],
  );

  const moveDraw = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (!isDrawing || !startRef.current) return;
      const pos = pointer();
      if (!pos) return;
      e.evt.preventDefault();
      const start = startRef.current;
      updateRect(
        clampRect({
          x: Math.min(start.x, pos.x),
          y: Math.min(start.y, pos.y),
          width: Math.abs(pos.x - start.x),
          height: Math.abs(pos.y - start.y),
        }),
      );
    },
    [clampRect, isDrawing, pointer, updateRect],
  );

  const endDraw = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);
    startRef.current = null;
  }, [isDrawing]);

  // dragBoundFunc and boundBoxFunc both work in ABSOLUTE (screen) coordinates,
  // so with a scaled stage the limits have to be expressed in screen units too.
  const handleDragBound = useCallback(
    (pos: Konva.Vector2d): Konva.Vector2d => {
      const node = rectRef.current;
      if (!node) return pos;
      const k = stageScale;
      const maxX = (stageWidth - node.width()) * k;
      const maxY = (stageHeight - node.height()) * k;
      return {
        x: Math.max(0, Math.min(pos.x, Math.max(0, maxX))),
        y: Math.max(0, Math.min(pos.y, Math.max(0, maxY))),
      };
    },
    [stageWidth, stageHeight, stageScale],
  );

  const handleBoundBox = useCallback(
    (oldBox: TransformBox, newBox: TransformBox): TransformBox => {
      const k = stageScale;
      const minSize = MIN_SIZE * k;
      if (
        newBox.width < minSize ||
        newBox.height < minSize ||
        newBox.x < -0.5 ||
        newBox.y < -0.5 ||
        newBox.x + newBox.width > stageWidth * k + 0.5 ||
        newBox.y + newBox.height > stageHeight * k + 0.5
      ) {
        return oldBox;
      }
      return newBox;
    },
    [stageWidth, stageHeight, stageScale],
  );

  const canSave = Boolean(rect && rect.width > MIN_SIZE && rect.height > MIN_SIZE);

  return (
    <div>
      <div
        ref={canvasBoxRef}
        className="overflow-hidden rounded-2xl border border-neutral-200 bg-white"
      >
        {mockup ? (
          <Stage
            ref={stageRef}
            width={stageBox.width}
            height={stageBox.height}
            scaleX={stageBox.scale}
            scaleY={stageBox.scale}
            className="block touch-none"
            onMouseDown={beginDraw}
            onMouseMove={moveDraw}
            onMouseUp={endDraw}
            onTouchStart={beginDraw}
            onTouchMove={moveDraw}
            onTouchEnd={endDraw}
          >
            <Layer>
              <Rect
                x={0}
                y={0}
                width={stageWidth}
                height={stageHeight}
                fillPatternImage={mockup}
                fillPatternScaleX={stageWidth / mockup.naturalWidth}
                fillPatternScaleY={stageHeight / mockup.naturalHeight}
                listening={false}
              />
              {rect && (
                <>
                  <Rect
                    ref={rectRef}
                    x={rect.x}
                    y={rect.y}
                    width={Math.max(1, rect.width)}
                    height={Math.max(1, rect.height)}
                    // Konva has no `fillOpacity`; the previous value was ignored
                    // and the area rendered as solid orange over the mockup.
                    fill="rgba(255, 107, 53, 0.15)"
                    stroke="#FF6B35"
                    strokeWidth={2}
                    dash={[8, 6]}
                    draggable={!isDrawing}
                    listening={!isDrawing}
                    onDragEnd={(e) =>
                      updateRect(
                        clampRect({
                          x: e.target.x(),
                          y: e.target.y(),
                          width: rect.width,
                          height: rect.height,
                        }),
                      )
                    }
                    dragBoundFunc={handleDragBound}
                  />
                  {!isDrawing && (
                    <Transformer
                      ref={transformerRef}
                      rotateEnabled={false}
                      flipEnabled={false}
                      boundBoxFunc={handleBoundBox}
                      onTransformEnd={(e) => {
                        const node = e.target;
                        updateRect(
                          clampRect({
                            x: node.x(),
                            y: node.y(),
                            width: node.width() * node.scaleX(),
                            height: node.height() * node.scaleY(),
                          }),
                        );
                        node.scaleX(1);
                        node.scaleY(1);
                      }}
                    />
                  )}
                </>
              )}
            </Layer>
          </Stage>
        ) : (
          <div className="flex aspect-[4/5] w-full items-center justify-center text-neutral-400">
            {error ?? "Loading mockup…"}
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-neutral-500">
        Drag on the mockup to draw the print area, then drag the rectangle to move it or its handles
        to resize it.
      </p>

      {rect && normalized && (
        <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
          {(["x", "y", "width", "height"] as const).map((key) => (
            <div key={key} className="rounded-lg bg-neutral-100 px-2 py-2">
              <dt className="uppercase tracking-wide text-neutral-500">{key}</dt>
              <dd className="font-mono font-medium text-deepNavy">{normalized[key]}</dd>
            </div>
          ))}
        </dl>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={!canSave || saved}
        onClick={() => {
          if (!normalized) return;
          onSave(normalized);
          setSaved(true);
        }}
        className="mt-4 w-full rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saved ? "Print area saved ✓" : "Save Print Area"}
      </button>
    </div>
  );
}
