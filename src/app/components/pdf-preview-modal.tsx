"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Paper } from "@/app/types/paper.type";

interface PdfPreviewModalProps {
  papers: Paper[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function PdfPreviewModal({
  papers,
  activeIndex,
  onClose,
  onChangeIndex,
}: PdfPreviewModalProps) {
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const isOpen = activeIndex !== null && papers.length > 0;
  const currentPaper = isOpen ? papers[activeIndex] : null;
  const hasPrev = activeIndex !== null && activeIndex > 0;
  const hasNext = activeIndex !== null && activeIndex < papers.length - 1;

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onChangeIndex(activeIndex - 1);
      if (e.key === "ArrowRight" && hasNext) onChangeIndex(activeIndex + 1);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, activeIndex, hasPrev, hasNext, onClose, onChangeIndex]);

  useEffect(() => {
    if (!currentPaper?.file_url) {
      setImages([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setImages([]);

    (async () => {
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();

        const pdf = await pdfjsLib.getDocument(currentPaper.file_url).promise;
        const rendered: string[] = [];

        for (let i = 1; i <= pdf.numPages; i++) {
          if (cancelled) return;
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;

          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvasContext: ctx, viewport }).promise;
          rendered.push(canvas.toDataURL("image/jpeg", 0.92));
        }

        if (!cancelled) setImages(rendered);
      } catch {
        if (!cancelled) {
          setImages(currentPaper.preview_url ? [currentPaper.preview_url] : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentPaper]);

  if (!isOpen || !currentPaper || activeIndex === null) return null;

  const title =
    currentPaper.sub_name || currentPaper.sub_code || currentPaper.code || "Paper";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex flex-col overflow-hidden"
      onClick={onClose}
    >
      {/* Steady Top Summary + Close Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="shrink-0 z-20 bg-zinc-950/95 border-b border-white/15 px-4 py-3 text-white"
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-semibold truncate">
                {title}
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-300">
              {currentPaper.semester && (
                <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-200">
                  Sem {currentPaper.semester}
                </span>
              )}
              {currentPaper.exam_type && (
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200">
                  {currentPaper.exam_type}
                </span>
              )}
              {currentPaper.included && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">
                  {currentPaper.included}
                </span>
              )}
              {currentPaper.acd_year && <span>Year: {currentPaper.acd_year}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 text-xs text-zinc-300">
            <span>
              {activeIndex + 1} / {papers.length}
            </span>

            {currentPaper.file_url && (
              <a
                href={currentPaper.file_url}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition"
              >
                Download
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Previous PDF */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (hasPrev) onChangeIndex(activeIndex - 1);
        }}
        disabled={!hasPrev}
        aria-label="Previous PDF"
        className="fixed left-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-20 disabled:pointer-events-none transition"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      {/* Next PDF */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (hasNext) onChangeIndex(activeIndex + 1);
        }}
        disabled={!hasNext}
        aria-label="Next PDF"
        className="fixed right-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-20 disabled:pointer-events-none transition"
      >
        <ChevronRight className="w-6 h-6" />
      </button>

      {/* Scrollable Image Stream */}
      <div
        className="flex-1 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="max-w-3xl mx-auto py-6 px-4 flex flex-col gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {loading && (
            <p className="text-center text-sm text-white/70 py-20">Loading...</p>
          )}

          {!loading &&
            images.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt=""
                className="w-full h-auto block select-none bg-white"
              />
            ))}
        </div>
      </div>
    </div>
  );
}

export default PdfPreviewModal;