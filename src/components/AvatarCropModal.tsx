"use client";

import { useEffect, useRef, useState } from "react";
import { X, ZoomIn, Check } from "lucide-react";

export function AvatarCropModal({
  file,
  onCancel,
  onConfirm,
}: {
  file: File;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1.2);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setImgEl(img);
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 320;
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, size, size);

    const baseScale = Math.max(size / imgEl.width, size / imgEl.height);
    const scale = baseScale * zoom;
    const drawW = imgEl.width * scale;
    const drawH = imgEl.height * scale;
    const x = (size - drawW) / 2 + offsetX;
    const y = (size - drawH) / 2 + offsetY;

    ctx.drawImage(imgEl, x, y, drawW, drawH);
  }, [imgEl, zoom, offsetX, offsetY]);

  function handleSave() {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob(
      (blob) => {
        if (!blob) return;
        const ext = blob.type === "image/webp" ? "webp" : "png";
        const cropped = new File([blob], `avatar.${ext}`, { type: blob.type || "image/webp" });
        onConfirm(cropped);
      },
      "image/webp",
      0.86
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="clay-surface w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold text-[#141414]">Adjust Profile Photo</h3>
          <button type="button" onClick={onCancel} className="clay-pill p-1.5 text-zinc-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex justify-center">
          <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-white shadow-lg bg-zinc-100">
            <canvas ref={canvasRef} className="w-full h-full object-cover" />
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex items-center justify-between text-zinc-600 mb-1">
              <span className="inline-flex items-center gap-1 font-medium">
                <ZoomIn className="w-3.5 h-3.5 text-[#0095D9]" /> Zoom
              </span>
              <span>{zoom.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-[#0095D9]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Horizontal</label>
              <input
                type="range"
                min="-140"
                max="140"
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="w-full accent-[#0095D9]"
              />
            </div>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Vertical</label>
              <input
                type="range"
                min="-140"
                max="140"
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="w-full accent-[#0095D9]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onCancel} className="clay-pill px-4 py-2 text-xs font-semibold text-zinc-600">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="clay-btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold"
          >
            <Check className="w-4 h-4" />
            Crop &amp; Save Photo
          </button>
        </div>
      </div>
    </div>
  );
}
