"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Stage, Layer, Rect, Image as KonvaImage, Transformer } from "react-konva";
import Konva from "konva";
import type { Garment, GarmentColorVariant } from "@/types";
import { uploadFile } from "@/lib/api";
import { useCartStore } from "@/store/cart";

const TEMPLATE_WIDTH = 600;
const TEMPLATE_HEIGHT = 800;
const MIN_DPI = 150;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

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

export default function CustomizationStudio({
  garment,
  variant,
  size,
  qty,
}: {
  garment: Garment;
  variant: GarmentColorVariant;
  size: string;
  qty: number;
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);

  const [mockup, setMockup] = useState<HTMLImageElement | null>(null);
  const [mockupError, setMockupError] = useState(false);
  const [mockupRetryKey, setMockupRetryKey] = useState(0);
  const [designFile, setDesignFile] = useState<File | null>(null);
  const [designImg, setDesignImg] = useState<HTMLImageElement | null>(null);
  const [dpi, setDpi] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stageRef = useRef<Konva.Stage | null>(null);
  const designRef = useRef<Konva.Image | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const printArea = useMemo(() => {
    const { x, y, width, height } = variant.printArea;
    const sx = (mockup?.naturalWidth ?? TEMPLATE_WIDTH) / TEMPLATE_WIDTH;
    const sy = (mockup?.naturalHeight ?? TEMPLATE_HEIGHT) / TEMPLATE_HEIGHT;
    return {
      x: x * sx,
      y: y * sy,
      width: width * sx,
      height: height * sy,
    };
  }, [mockup, variant.printArea]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.src = variant.mockupImageUrl;
    image.onload = () => setMockup(image);
    image.onerror = () => setMockupError(true);
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [variant.mockupImageUrl, mockupRetryKey]);

  const resetObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const handleFileSelected = useCallback(
    (file: File | null) => {
      setError(null);
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setError("Please choose an image file.");
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError("File is too large — max 10 MB.");
        return;
      }

      resetObjectUrl();
      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;

      const image = new window.Image();
      image.onload = () => {
        if (objectUrlRef.current !== url) return;
        setDesignImg(image);
        setDpi(Math.round((image.naturalWidth * 96) / printArea.width));
      };
      image.src = url;

      setDesignFile(file);
      setDesignImg(null);
    },
    [printArea.width, resetObjectUrl],
  );

  useEffect(() => {
    return resetObjectUrl;
  }, [resetObjectUrl]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      handleFileSelected(e.dataTransfer.files?.[0] ?? null);
    },
    [handleFileSelected],
  );

  const handleDragBound = useCallback(
    (pos: Konva.Vector2d) => {
      const node = designRef.current;
      if (!node) return pos;
      const w = node.width() * node.scaleX();
      const h = node.height() * node.scaleY();
      return {
        x: Math.min(Math.max(pos.x, printArea.x), printArea.x + printArea.width - w),
        y: Math.min(Math.max(pos.y, printArea.y), printArea.y + printArea.height - h),
      };
    },
    [printArea],
  );

  const handleBoundBox = useCallback(
    (oldBox: TransformBox, newBox: TransformBox): TransformBox => {
      const minX = printArea.x;
      const minY = printArea.y;
      const maxX = printArea.x + printArea.width;
      const maxY = printArea.y + printArea.height;
      let x = Math.max(minX, newBox.x);
      let y = Math.max(minY, newBox.y);
      const width = Math.min(newBox.width, maxX - x);
      const height = Math.min(newBox.height, maxY - y);
      x = Math.min(x, maxX - width);
      y = Math.min(y, maxY - height);
      return { ...newBox, x, y, width, height };
    },
    [printArea],
  );

  useEffect(() => {
    const node = designRef.current;
    if (!node || !designImg) return;
    const w = Math.min(designImg.naturalWidth, printArea.width * 0.9);
    const scale = w / designImg.naturalWidth;
    node.scaleX(scale);
    node.scaleY(scale);
    node.x(printArea.x + (printArea.width - designImg.naturalWidth * scale) / 2);
    node.y(printArea.y + (printArea.height - designImg.naturalHeight * scale) / 2);
    node.rotation(0);
    node.getLayer()?.batchDraw();
  }, [designImg, printArea]);

  useEffect(() => {
    const transformer = transformerRef.current;
    const node = designRef.current;
    if (transformer && node) {
      transformer.nodes([node]);
      transformer.getLayer()?.batchDraw();
    }
  }, [designImg]);

  const handleAddToCart = useCallback(async () => {
    if (!designFile || !designImg) {
      setError("Upload a design first.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const designResult = await uploadFile<{ url: string }>("/uploads", designFile);

      const stage = stageRef.current;
      if (!stage) throw new Error("Studio not ready");
      const dataUrl = stage.toDataURL({ mimeType: "image/png", pixelRatio: 2 });
      const blob = await (await fetch(dataUrl)).blob();
      const previewFile = new File([blob], "preview.png", { type: "image/png" });
      const previewResult = await uploadFile<{ url: string }>("/uploads", previewFile);

      const node = designRef.current;
      if (!node) throw new Error("Design not ready");
      const designTransform = {
        x: round2(node.x() - printArea.x),
        y: round2(node.y() - printArea.y),
        scaleX: round2(node.scaleX()),
        scaleY: round2(node.scaleY()),
        rotation: round2(node.rotation()),
      };

      addItem({
        id: `${variant.id}-${Date.now()}`,
        type: "garment",
        garmentColorVariantId: variant.id,
        garmentName: garment.name,
        colorName: variant.colorName,
        size,
        quantity: qty,
        unitPrice: garment.basePrice,
        designImageUrl: designResult.url,
        previewImageUrl: previewResult.url,
        designTransform,
      });

      router.push("/cart");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }, [addItem, designFile, designImg, garment.basePrice, garment.name, printArea, qty, router, size, variant.colorName, variant.id]);

  const stageWidth = mockup?.naturalWidth ?? TEMPLATE_WIDTH;
  const stageHeight = mockup?.naturalHeight ?? TEMPLATE_HEIGHT;
  const isLowDpi = dpi !== null && dpi < MIN_DPI;

  if (typeof window === "undefined") {
    return null;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        {mockup ? (
          <Stage
            ref={stageRef}
            width={stageWidth}
            height={stageHeight}
            pixelRatio={Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2)}
            className="block w-full"
          >
            <Layer>
              <KonvaImage image={mockup} width={stageWidth} height={stageHeight} />
              <Rect
                x={printArea.x}
                y={printArea.y}
                width={printArea.width}
                height={printArea.height}
                stroke="#FF6B35"
                strokeWidth={2}
                dash={[8, 6]}
                listening={false}
              />
              {designImg && (
                <KonvaImage
                  name="design"
                  ref={designRef}
                  image={designImg}
                  width={designImg.naturalWidth}
                  height={designImg.naturalHeight}
                  draggable
                  dragBoundFunc={handleDragBound}
                />
              )}
              {designImg && (
                <Transformer ref={transformerRef} boundBoxFunc={handleBoundBox} />
              )}
            </Layer>
          </Stage>
        ) : mockupError ? (
          <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-neutral-500">Couldn&apos;t load the mockup image.</p>
            <button
              type="button"
              onClick={() => {
                setMockupError(false);
                setMockupRetryKey((k) => k + 1);
              }}
              className="rounded-lg border-2 border-deepNavy px-5 py-2.5 text-sm font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="flex aspect-[4/5] w-full animate-pulse items-center justify-center bg-neutral-100 text-sm text-neutral-400">
            Loading mockup…
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-deepNavy">{garment.name}</h1>
          <p className="mt-1 text-neutral-600">
            {variant.colorName} · Size {size} · Qty {qty}
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFileSelected(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />

        {!designImg ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-accent/60 bg-accent/5 p-6 text-center transition-colors hover:border-accent hover:bg-accent/10"
            onClick={() => fileInputRef.current?.click()}
          >
            <p className="font-semibold text-deepNavy">Upload Your Design</p>
            <p className="text-sm text-neutral-500">
              PNG or JPEG, up to 10 MB. Click or drop a file.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-deepNavy transition-colors hover:border-accent hover:text-accent"
          >
            Replace Design
          </button>
        )}

        {isLowDpi && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Your design is roughly {dpi} DPI — it may look blurry when printed. A higher-resolution file is
            recommended.
          </div>
        )}

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-200 bg-white/95 shadow-[0_-4px_20px_rgba(26,32,44,0.08)] backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <div>
            <p className="text-2xl font-bold text-deepNavy">{garment.basePrice * qty} DZD</p>
            <p className="text-sm text-neutral-500">
              {qty} × {garment.basePrice} DZD
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={saving || !designImg}
            className="rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Adding…" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}