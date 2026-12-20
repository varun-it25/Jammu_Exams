"use client";

import { useEffect, useState } from "react";
import type { Paper } from "@/app/components/paper-card";

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

interface PdfPreviewModalProps {
  papers: Paper[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onDownload?: (paper: Paper) => void;
}

export function PdfPreviewModal({
  papers,
  activeIndex,
  onClose,
  onChangeIndex,
  onDownload,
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
    let cancelled = false;

    const loadPdf = async () => {
      // Yield once so state updates happen after the effect body (and after
      // any rapid paper switch) rather than synchronously during render commit.
      await Promise.resolve();
      if (cancelled) return;

      if (!currentPaper?.file_url) {
        setImages([]);
        setLoading(false);
        return;
      }

      const paper = currentPaper;
      setLoading(true);
      setImages([]);

      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();

        const pdf = await pdfjsLib.getDocument({ url: paper.file_url }).promise;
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
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          rendered.push(canvas.toDataURL("image/jpeg", 0.92));
        }

        if (!cancelled) setImages(rendered);
      } catch {
        if (!cancelled) {
          setImages(paper.preview_url ? [paper.preview_url] : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
    };
  }, [currentPaper]);

  if (!isOpen || !currentPaper || activeIndex === null) return null;

  const title =
    currentPaper.sub_name || currentPaper.sub_code || currentPaper.code || "Paper";

  const metaChipClass =
    "inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Steady top summary + close bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="z-20 shrink-0 border-b border-white/10 bg-black/95 px-4 py-3 text-white"
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 className="truncate text-sm font-semibold tracking-[-0.01rem] sm:text-base">
              {title}
            </h2>

            <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/60">
              {currentPaper.semester && (
                <span className={metaChipClass}>Sem {currentPaper.semester}</span>
              )}
              {currentPaper.exam_type && (
                <span className={metaChipClass}>{currentPaper.exam_type}</span>
              )}
              {currentPaper.included && (
                <span className={metaChipClass}>{currentPaper.included}</span>
              )}
              {currentPaper.acd_year && (
                <span className="ml-1 tabular-nums">
                  Year: {currentPaper.acd_year}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 text-xs text-white/60 sm:gap-3">
            <span className="hidden font-mono tabular-nums sm:inline">
              {activeIndex + 1} / {papers.length}
            </span>

            {currentPaper.file_url && (
              <a
                href={currentPaper.file_url}
                download
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onDownload?.(currentPaper)}
                className="rounded-full bg-primary px-3.5 py-1.5 font-medium text-white transition-colors hover:bg-primary-active"
              >
                Download
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Previous paper */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (hasPrev) onChangeIndex(activeIndex - 1);
        }}
        disabled={!hasPrev}
        aria-label="Previous paper"
        className="fixed left-3 top-1/2 z-20 -translate-y-1/2 cursor-pointer rounded-full border border-white/10 bg-white/10 p-2.5 text-white backdrop-blur transition-colors hover:bg-white/20 disabled:pointer-events-none disabled:opacity-20 sm:left-5"
      >
        <ChevronLeftIcon className="h-6 w-6" />
      </button>

      {/* Next paper */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (hasNext) onChangeIndex(activeIndex + 1);
        }}
        disabled={!hasNext}
        aria-label="Next paper"
        className="fixed right-3 top-1/2 z-20 -translate-y-1/2 cursor-pointer rounded-full border border-white/10 bg-white/10 p-2.5 text-white backdrop-blur transition-colors hover:bg-white/20 disabled:pointer-events-none disabled:opacity-20 sm:right-5"
      >
        <ChevronRightIcon className="h-6 w-6" />
      </button>

      {/* Scrollable page stream */}
      <div className="flex-1 overflow-y-auto" onClick={onClose}>
        <div
          className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6"
          onClick={(e) => e.stopPropagation()}
        >
          {loading && (
            <div className="flex flex-col items-center gap-3 py-24 text-white/70">
              <span
                aria-hidden="true"
                className="h-7 w-7 animate-spin rounded-full border-2 border-white/20 border-t-white"
              />
              <p className="text-sm">Rendering pages…</p>
            </div>
          )}

          {!loading && images.length === 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 px-6 py-14 text-center">
              <p className="text-sm font-medium text-white">
                Preview isn&apos;t available for this paper
              </p>
              <p className="mt-1 text-xs text-white/60">
                Use the download button above to open the PDF.
              </p>
            </div>
          )}

          {!loading &&
            images.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt=""
                className="block h-auto w-full select-none rounded-lg bg-white shadow-elevated"
              />
            ))}
        </div>
      </div>
    </div>
  );
}

export default PdfPreviewModal;
