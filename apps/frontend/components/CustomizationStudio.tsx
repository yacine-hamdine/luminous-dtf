"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Stage, Layer, Rect, Image as KonvaImage, Transformer } from "react-konva";
import Konva from "konva";
import type { Garment, GarmentColorVariant } from "@/types";
import { uploadFile } from "@/lib/api";
import Icon from "@/components/Icon";
import { formatAmount } from "@/lib/format";
import { useCartStore } from "@/store/cart";
import { useStageScale } from "@/lib/useStageScale";

const TEMPLATE_WIDTH = 600;
const TEMPLATE_HEIGHT = 800;
const MIN_DPI = 150;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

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

/** Axis-aligned bounding box of a rotated rect, used to keep art inside the print area. */
function rotatedBounds(box: TransformBox): { width: number; height: number } {
  const rad = (box.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    width: box.width * cos + box.height * sin,
    height: box.width * sin + box.height * cos,
  };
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
  const [designScale, setDesignScale] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stageRef = useRef<Konva.Stage | null>(null);
  const designRef = useRef<Konva.Image | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const guideRef = useRef<Konva.Rect | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);

  const naturalWidth = mockup?.naturalWidth ?? TEMPLATE_WIDTH;
  const naturalHeight = mockup?.naturalHeight ?? TEMPLATE_HEIGHT;
  const stageBox = useStageScale(canvasBoxRef, naturalWidth, naturalHeight);
  const stageScale = stageBox.scale;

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
      // Mirrors the formats the API accepts; SVG is excluded on both sides.
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError("Please choose a PNG, JPEG, WebP or GIF image.");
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
      };
      // A corrupt or unreadable file used to fail silently, leaving the studio
      // stuck with no design and no explanation.
      image.onerror = () => {
        if (objectUrlRef.current !== url) return;
        resetObjectUrl();
        setDesignFile(null);
        setDesignImg(null);
        setError("That image could not be read. Please try another file.");
      };
      image.src = url;

      setDesignFile(file);
      setDesignImg(null);
    },
    [resetObjectUrl],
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

  // Konva hands these callbacks ABSOLUTE (screen) coordinates, so the print
  // area — which is stored in natural-image units — is scaled to match.
  const handleDragBound = useCallback(
    (pos: Konva.Vector2d) => {
      const node = designRef.current;
      if (!node) return pos;
      const k = stageScale;
      // Rotated bounding box, so a turned design cannot be dragged out of the
      // printable region.
      const { width: w, height: h } = rotatedBounds({
        x: pos.x,
        y: pos.y,
        width: node.width() * node.scaleX() * k,
        height: node.height() * node.scaleY() * k,
        rotation: node.rotation(),
      });
      const minX = printArea.x * k;
      const minY = printArea.y * k;
      const maxX = (printArea.x + printArea.width) * k - w;
      const maxY = (printArea.y + printArea.height) * k - h;
      return {
        x: Math.min(Math.max(pos.x, minX), Math.max(minX, maxX)),
        y: Math.min(Math.max(pos.y, minY), Math.max(minY, maxY)),
      };
    },
    [printArea, stageScale],
  );

  const handleBoundBox = useCallback(
    (oldBox: TransformBox, newBox: TransformBox): TransformBox => {
      const k = stageScale;
      const { width: bw, height: bh } = rotatedBounds(newBox);
      // Reject any resize whose rotated footprint would leave the print area.
      if (
        newBox.x < printArea.x * k - 0.5 ||
        newBox.y < printArea.y * k - 0.5 ||
        newBox.x + bw > (printArea.x + printArea.width) * k + 0.5 ||
        newBox.y + bh > (printArea.y + printArea.height) * k + 0.5 ||
        newBox.width < 10 * k ||
        newBox.height < 10 * k
      ) {
        return oldBox;
      }
      return newBox;
    },
    [printArea, stageScale],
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
    setDesignScale(scale);
  }, [designImg, printArea]);

  useEffect(() => {
    const transformer = transformerRef.current;
    const node = designRef.current;
    if (transformer && node) {
      transformer.nodes([node]);
      transformer.getLayer()?.batchDraw();
    }
  }, [designImg]);

  /**
   * Effective print resolution. This is recomputed on every transform: it used
   * to be captured once at upload, so scaling a small file up kept showing the
   * original (reassuring) DPI while the real output quality dropped.
   */
  const dpi = useMemo(() => {
    if (!designImg || printArea.width <= 0) return null;
    const renderedWidth = designImg.naturalWidth * designScale;
    if (renderedWidth <= 0) return null;
    const printedInches = (renderedWidth / printArea.width) * (variant.printArea.width / 96);
    if (printedInches <= 0) return null;
    return Math.round(designImg.naturalWidth / printedInches);
  }, [designImg, designScale, printArea.width, variant.printArea.width]);

  const syncScaleFromNode = useCallback(() => {
    const node = designRef.current;
    if (node) setDesignScale(node.scaleX());
  }, []);

  const handleAddToCart = useCallback(async () => {
    if (!designFile || !designImg) {
      setError("Upload a design first.");
      return;
    }
    setSaving(true);
    setError(null);

    // Selection chrome must not end up in the customer's preview or on the
    // print sheet the workshop sees.
    const transformer = transformerRef.current;
    const guide = guideRef.current;
    let previewFile: File | null = null;

    try {
      const konvaStage = stageRef.current;
      if (!konvaStage) throw new Error("Studio not ready");

      transformer?.hide();
      guide?.hide();
      konvaStage.draw();
      try {
        const dataUrl = konvaStage.toDataURL({
          mimeType: "image/png",
          // Counteract the display scale so the preview keeps full resolution.
          pixelRatio: stageBox.exportPixelRatio,
        });
        const blob = await (await fetch(dataUrl)).blob();
        previewFile = new File([blob], "preview.png", { type: "image/png" });
      } finally {
        // Always restore the chrome, even if the capture throws.
        transformer?.show();
        guide?.show();
        konvaStage.draw();
      }

      const node = designRef.current;
      if (!node) throw new Error("Design not ready");
      const designTransform = {
        x: round2(node.x() - printArea.x),
        y: round2(node.y() - printArea.y),
        scaleX: round2(node.scaleX()),
        scaleY: round2(node.scaleY()),
        rotation: round2(node.rotation()),
      };

      // Upload the preview first: if this fails we have not yet stored an
      // orphaned original in the bucket.
      const [designResult, previewResult] = await Promise.all([
        uploadFile<{ url: string }>("/uploads", designFile),
        uploadFile<{ url: string }>("/uploads", previewFile),
      ]);

      addItem({
        id: `${variant.id}-${Date.now()}`,
        type: "garment",
        garmentColorVariantId: variant.id,
        garmentName: garment.name,
        colorName: variant.colorName,
        size,
        quantity: qty,
        maxQuantity: variant.stock,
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
  }, [
    addItem,
    designFile,
    designImg,
    garment.basePrice,
    garment.name,
    printArea,
    qty,
    router,
    size,
    variant.colorName,
    variant.id,
    variant.stock,
    stageBox.exportPixelRatio,
  ]);

  const isLowDpi = dpi !== null && dpi < MIN_DPI;

  return (
    <div className="gap-gutter grid lg:grid-cols-[1fr_340px]">
      <div
        ref={canvasBoxRef}
        className="bg-surface-container-high overflow-hidden rounded-2xl"
      >
        {mockup ? (
          // Stage is sized to the container and scaled, so all child geometry
          // below stays in natural-image coordinates.
          <Stage
            ref={stageRef}
            width={stageBox.width}
            height={stageBox.height}
            scaleX={stageBox.scale}
            scaleY={stageBox.scale}
            className="block"
          >
            <Layer>
              <KonvaImage image={mockup} width={naturalWidth} height={naturalHeight} />
              <Rect
                ref={guideRef}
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
                  onTransform={syncScaleFromNode}
                  onTransformEnd={syncScaleFromNode}
                />
              )}
              {designImg && (
                <Transformer ref={transformerRef} boundBoxFunc={handleBoundBox} />
              )}
            </Layer>
          </Stage>
        ) : mockupError ? (
          <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-body-md text-on-surface-variant">Couldn&apos;t load the mockup image.</p>
            <button
              type="button"
              onClick={() => {
                setMockupError(false);
                setMockupRetryKey((k) => k + 1);
              }}
              className="border-outline-variant text-on-surface hover:bg-surface-container text-label-bold rounded-lg border-2 px-5 py-2.5 transition-colors"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="bg-surface-container text-on-surface-variant/70 text-body-md flex aspect-[4/5] w-full animate-pulse items-center justify-center">
            Loading mockup…
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <h1 className="text-headline-md text-on-surface">{garment.name}</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            {variant.colorName} · Size {size} · Qty {qty}
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            handleFileSelected(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />

        {!designImg ? (
          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10 focus:ring-primary/30 flex min-h-52 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors focus:ring-2 focus:outline-none"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <span className="bg-surface text-primary flex h-12 w-12 items-center justify-center rounded-full shadow-sm">
              <Icon name="upload" size={22} />
            </span>
            <p className="text-body-md text-on-surface">
              <span className="text-primary font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-label-sm text-on-surface-variant">
              PNG, JPEG, WebP or GIF · Max 10 MB
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="border-outline-variant text-on-surface hover:border-primary hover:text-primary text-label-bold w-full rounded-lg border px-4 py-3 transition-colors"
          >
            Replace Design
          </button>
        )}

        {isLowDpi && (
          <div
            role="status"
            aria-live="polite"
            className="border-primary/30 bg-primary-container/10 text-on-primary-container text-body-md rounded-lg border px-4 py-3"
          >
            Your design is roughly {dpi} DPI at this size — it may look blurry when printed. Scale it
            down or use a higher-resolution file.
          </div>
        )}

        {error && (
          <p role="alert" className="text-body-md text-error font-medium">
            {error}
          </p>
        )}
      </div>

      <div className="border-outline-variant/40 bg-surface/95 fixed inset-x-0 bottom-0 z-20 border-t shadow-[0_-4px_20px_rgba(26,32,44,0.08)] backdrop-blur">
        <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-label-sm text-on-surface-variant uppercase tracking-wide">
              Estimated total
            </p>
            <p className="text-headline-sm text-on-surface">
              {formatAmount(garment.basePrice * qty)} DZD
              <span className="text-body-md text-on-surface-variant font-normal">
                {" "}
                · {qty} × {formatAmount(garment.basePrice)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={saving || !designImg}
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold flex items-center gap-2 rounded-lg px-8 py-4 uppercase shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon name="cart" size={18} />
            {saving ? "Adding…" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
