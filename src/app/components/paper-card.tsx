"use client";

import { useState } from "react";

export interface Paper {
  _id: string;
  code: string;
  col_code?: string;
  uni_code?: string;
  sub_code: string;
  sub_name: string;
  semester: string | number;
  acd_year: string | number;
  included?: string;
  exam_type: string;
  file_url: string;
  preview_url: string;
  downloads?: number;
  views?: number;
}

interface PaperCardProps {
  paper: Paper;
  onView: (paper: Paper) => void;
  onClick: () => void;
  onDownload?: (paper: Paper) => void;
}

const CATEGORY_DOTS: Record<string, string> = {
  major: "bg-sticker-purple",
  minor: "bg-sticker-sky",
  vac: "bg-sticker-green",
  sec: "bg-sticker-pink",
  aec: "bg-sticker-teal",
  md: "bg-sticker-orange",
};

export function PaperCard({
  paper,
  onView,
  onClick,
  onDownload,
}: PaperCardProps) {
  const [imgError, setImgError] = useState(false);

  const paperCode = paper.sub_code || paper.code || "Paper";
  const paperTitle = paper.sub_name || paperCode;
  const showPreviewImage = Boolean(paper.preview_url) && !imgError;
  const categoryDot = paper.included
    ? CATEGORY_DOTS[paper.included.toLowerCase()]
    : undefined;
  const showSubtitle =
    paperTitle !== paperCode &&
    Boolean(paper.sub_code || paper.code);

  return (
    <article
      className="group flex cursor-pointer flex-row items-stretch gap-3.5 rounded-xl border border-hairline bg-surface p-3.5 shadow-soft transition-all duration-200 hover:border-primary/40 hover:shadow-elevated sm:gap-4 sm:p-4"
      onClick={onClick}
    >
      {/* Left: preview thumbnail */}
      <div className="flex w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-hairline bg-canvas-soft sm:w-28">
        {showPreviewImage ? (
          <img
            src={paper.preview_url}
            alt={`${paperCode} preview`}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="break-words px-2 text-center font-mono text-[11px] font-semibold text-black-muted">
            {paperCode}
          </span>
        )}
      </div>

      {/* Right: details + actions */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {paper.semester && (
                <span className="inline-flex items-center rounded-full border border-hairline bg-canvas-soft px-2 py-0.5 text-[11px] font-medium text-black-secondary">
                  Sem {paper.semester}
                </span>
              )}

              {paper.exam_type && (
                <span className="inline-flex items-center rounded-full border border-hairline bg-canvas-soft px-2 py-0.5 text-[11px] font-medium text-black-secondary">
                  {paper.exam_type}
                </span>
              )}

              {paper.included && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas-soft px-2 py-0.5 text-[11px] font-medium text-black-secondary">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      categoryDot ?? "bg-black-faint"
                    }`}
                  />
                  {paper.included}
                </span>
              )}
            </div>

            {paper.acd_year && (
              <span className="shrink-0 text-xs font-medium tabular-nums text-black-muted">
                {paper.acd_year}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <h3
              title={paperTitle}
              className="truncate text-sm font-semibold tracking-[-0.01rem] text-black sm:text-base"
            >
              {paperTitle}
            </h3>
            {showSubtitle && (
              <p className="truncate font-mono text-[11px] text-black-faint">
                {paper.sub_code}
                {paper.code && paper.code !== paper.sub_code
                  ? ` · ${paper.code}`
                  : ""}
              </p>
            )}
          </div>
        </div>

        {/* View | Download row */}
        <div className="flex items-center gap-2 border-t border-hairline pt-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onView(paper);
            }}
            className="flex-1 cursor-pointer rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-black-secondary transition-colors hover:bg-canvas-soft hover:text-black sm:py-1.5"
          >
            View
          </button>

          {paper.file_url ? (
            <a
              href={paper.file_url}
              download
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                onDownload?.(paper);
              }}
              className="flex-1 rounded-lg bg-primary px-3 py-2 text-center text-xs font-medium text-white transition-colors hover:bg-primary-active sm:py-1.5"
            >
              Download
            </a>
          ) : (
            <span
              aria-disabled="true"
              className="flex-1 cursor-not-allowed select-none rounded-lg border border-hairline bg-canvas-soft px-3 py-2 text-center text-xs font-medium text-black-faint sm:py-1.5"
            >
              Unavailable
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default PaperCard;
