"use client";

import { useState } from "react";
import type { Paper } from "@/app/types/paper.type";

interface PaperCardProps {
  paper: Paper;
  onView: (paper: Paper) => void;
  onClick: () => void;
}

export function PaperCard({ paper, onView, onClick }: PaperCardProps) {
  const [imgError, setImgError] = useState(false);

  const paperCode = paper.sub_code || paper.code || "Paper";
  const paperTitle = paper.sub_name || paperCode;
  const showSecondaryCode =
    Boolean(paper.sub_name) && paper.sub_name !== paperCode;
  const showPreviewImage = Boolean(paper.preview_url) && !imgError;

  return (
    <article className="group flex flex-row items-stretch gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:border-blue-500/50 hover:shadow-md transition" onClick={onClick}>
      {/* Left: Preview Image */}
      <div className="w-20 sm:w-28 shrink-0 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200/70 dark:border-gray-700/70 flex items-center justify-center">
        {showPreviewImage ? (
          <img
            src={paper.preview_url}
            alt={`${paperCode} preview`}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 px-2 text-center wrap-break-word">
            {paperCode}
          </span>
        )}
      </div>

      {/* Right: Details + View | Download */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {paper.semester && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  Sem {paper.semester}
                </span>
              )}

              {paper.exam_type && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                  {paper.exam_type}
                </span>
              )}

              {paper.included && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {paper.included}
                </span>
              )}
            </div>

            {paper.acd_year && (
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0">
                {paper.acd_year}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <h3
              title={paperTitle}
              className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 truncate"
            >
              {paperTitle}
            </h3>
          </div>
        </div>

        {/* View | Download Row */}
        <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={() => onView(paper)}
            className="flex-1 px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition cursor-pointer"
          >
            View
          </button>

          <span
            aria-hidden="true"
            className="text-gray-300 dark:text-gray-700 select-none"
          >
            |
          </span>

          {paper.file_url ? (
            <a
              href={paper.file_url}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition"
            >
              Download
            </a>
          ) : (
            <span
              aria-disabled="true"
              className="flex-1 text-center px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed select-none"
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