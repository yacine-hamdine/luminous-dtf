"use client";

import { useEffect, useRef, useState } from "react";
import Konva from "konva";
import { Layer, Rect, Stage, Transformer } from "react-konva";
import type { PrintArea } from "@/types";

const TEMPLATE_WIDTH = 600;
const TEMPLATE_HEIGHT = 800;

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

  const stageWidth = mockup?.naturalWidth ?? TEMPLATE_WIDTH;
  const stageHeight = mockup?.naturalHeight ?? TEMPLATE_HEIGHT;

  const normalized = rect
    ? {
        x: round2(rect.x / (stageWidth / TEMPLATE_WIDTH)),
        y: round2(rect.y / (stageHeight / TEMPLATE_HEIGHT)),
        width: round2(rect.width / (stageWidth / TEMPLATE_WIDTH)),
        height: round2(rect.height / (stageHeight / TEMPLATE_HEIGHT)),
      }
    : null;

  const clampRect = (next: PixelRect): PixelRect => ({
    x: Math.max(0, Math.min(next.x, stageWidth - next.width)),
    y: Math.max(0, Math.min(next.y, stageHeight - next.height)),
    width: Math.max(1, Math.min(next.width, stageWidth - next.x)),
    height: Math.max(1, Math.min(next.height, stageHeight - next.y)),
  });

  const handleDragBound = (pos: Konva.Vector2d): Konva.Vector2d => {
    const node = rectRef.current;
    if (!node) return pos;
    return {
      x: Math.max(0, Math.min(pos.x, stageWidth - node.width())),
      y: Math.max(0, Math.min(pos.y, stageHeight - node.height())),
    };
  };

  const handleBoundBox = (oldBox: TransformBox, newBox: TransformBox): TransformBox => ({
    ...newBox,
    x: Math.max(0, Math.min(newBox.x, stageWidth - newBox.width)),
    y: Math.max(0, Math.min(newBox.y, stageHeight - newBox.height)),
    width: Math.min(newBox.width, stageWidth - newBox.x),
    height: Math.min(newBox.height, stageHeight - newBox.y),
  });

  if (typeof window === "undefined") {
    return null;
  }

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        {mockup ? (
          <Stage
            ref={stageRef}
            width={stageWidth}
            height={stageHeight}
            className="block w-full"
            onMouseDown={(e) => {
              if (e.target !== e.target.getStage()) return;
              startRef.current = { x: e.evt.offsetX, y: e.evt.offsetY };
              setIsDrawing(true);
              setRect({ x: e.evt.offsetX, y: e.evt.offsetY, width: 0, height: 0 });
            }}
            onMouseMove={(e) => {
              if (!isDrawing || !startRef.current) return;
              const start = startRef.current;
              const x = Math.min(start.x, e.evt.offsetX);
              const y = Math.min(start.y, e.evt.offsetY);
              setRect(
                clampRect({
                  x,
                  y,
                  width: Math.abs(e.evt.offsetX - start.x),
                  height: Math.abs(e.evt.offsetY - start.y),
                }),
              );
            }}
            onMouseUp={() => {
              if (!isDrawing) return;
              setIsDrawing(false);
              startRef.current = null;
            }}
          >
            <Layer>
              {mockup && (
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
              )}
              {rect && (
                <>
                  <Rect
                    ref={rectRef}
                    x={rect.x}
                    y={rect.y}
                    width={Math.max(1, rect.width)}
                    height={Math.max(1, rect.height)}
                    fill="#FF6B35"
                    fillOpacity={0.15}
                    stroke="#FF6B35"
                    strokeWidth={2}
                    dash={[8, 6]}
                    draggable={!isDrawing}
                    listening={!isDrawing}
                    onDragEnd={(e) => setRect(clampRect({ x: e.target.x(), y: e.target.y(), width: rect.width, height: rect.height }))}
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
                        setRect(clampRect({ x: node.x(), y: node.y(), width: node.width() * node.scaleX(), height: node.height() * node.scaleY() }));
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
        Drag on the mockup to draw the print area, then drag the rectangle to move it or its handles to resize it.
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

      {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

      <button
        type="button"
        disabled={!rect || rect.width <= 1 || rect.height <= 1 || saved}
        onClick={() => {
          if (!normalized) return;
          onSave({ x: normalized.x, y: normalized.y, width: normalized.width, height: normalized.height });
          setSaved(true);
        }}
        className="mt-4 w-full rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saved ? "Print area saved" : "Save Print Area"}
      </button>
    </div>
  );
}