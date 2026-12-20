import Link from "next/link";

export interface College {
  _id: string;
  code: string;
  name: string;
  nic_name: string;
  img_url: string;
  location: string;
}

interface CollegeCardProps {
  college: College;
}

export function CollegeCard({ college }: CollegeCardProps) {
  return (
    <Link
      href={`/pyq/${college.code}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface shadow-soft transition-all duration-200 hover:border-primary/40 hover:shadow-elevated"
    >
      <div className="relative h-40 w-full overflow-hidden border-b border-hairline bg-canvas-soft">
        {college.img_url ? (
          <img
            src={college.img_url}
            alt={college.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-sticker-sky/25 via-surface to-sticker-purple/25 text-2xl font-bold text-black-secondary">
            <span aria-hidden="true" className="mr-2 h-2.5 w-2.5 rounded-full bg-sticker-sky" />
            {college.nic_name || college.code}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            {college.code && (
              <span className="inline-flex items-center rounded-full border border-hairline bg-canvas-soft px-2.5 py-0.5 text-xs font-semibold text-black-secondary">
                {college.code}
              </span>
            )}
            {college.location && (
              <span className="truncate text-xs text-black-muted">
                {college.location}
              </span>
            )}
          </div>

          <h2 className="line-clamp-2 text-lg font-semibold tracking-[-0.015rem] text-black transition-colors group-hover:text-primary">
            {college.name}
          </h2>

          {college.nic_name && (
            <p className="text-sm text-black-secondary">{college.nic_name}</p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline pt-3 text-xs font-medium text-primary">
          <span>View Question Papers</span>
          <span
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </div>
      </div>
    </Link>
  );
}

export default CollegeCard;
