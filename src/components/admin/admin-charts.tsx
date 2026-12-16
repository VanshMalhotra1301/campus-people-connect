"use client";

import type { AdminTimeSeriesPoint } from "@/types";

interface SeriesCardProps {
  title: string;
  subtitle: string;
  points: AdminTimeSeriesPoint[];
  metricKey: keyof Omit<AdminTimeSeriesPoint, "date">;
  barClassName?: string;
}

export function AdminTrendChart({
  title,
  subtitle,
  points,
  metricKey,
  barClassName = "from-violet-500 to-fuchsia-500",
}: SeriesCardProps) {
  const recent = points.slice(-14);
  const maxVal = Math.max(1, ...recent.map((p) => Number(p[metricKey] ?? 0)));
  const total = points.reduce((acc, p) => acc + Number(p[metricKey] ?? 0), 0);

  return (
    <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {title}
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <span className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-violet-300">
          {total}
        </span>
      </div>

      {recent.length === 0 ? (
        <div className="mt-4 flex h-24 items-center justify-center text-xs text-slate-500">
          No database records in range
        </div>
      ) : (
        <>
          <div className="mt-4 flex h-24 items-end gap-1.5">
            {recent.map((pt) => {
              const val = Number(pt[metricKey] ?? 0);
              const pct = val === 0 ? 4 : Math.max(10, Math.round((val / maxVal) * 100));
              return (
                <div
                  key={pt.date}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                  title={`${pt.date}: ${val}`}
                >
                  <div
                    className={`w-full rounded-t-md bg-gradient-to-t ${barClassName} transition-opacity group-hover:opacity-90`}
                    style={{ height: `${pct}%`, opacity: val === 0 ? 0.2 : 0.85 }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>{recent[0]?.date.slice(5)}</span>
            <span>Peak/day: {Math.max(0, ...recent.map((p) => Number(p[metricKey] ?? 0)))}</span>
            <span>{recent[recent.length - 1]?.date.slice(5)}</span>
          </div>
        </>
      )}
    </div>
  );
}
