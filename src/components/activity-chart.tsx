import type { ActivityBucket } from "@/lib/dashboard";

// Hand-drawn SVG bar chart, no chart dependency. Two series per UTC
// day: tasks completed (black, blue on today) and tasks created
// (grey). Bars carry a <title> so hovering reads the exact numbers,
// and the whole figure has a text summary for screen readers.

const WIDTH = 720;
const HEIGHT = 240;
const PAD_LEFT = 28;
const PAD_RIGHT = 8;
const PAD_TOP = 22;
const PAD_BOTTOM = 34;

function dayLabel(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function ActivityChart({ buckets }: { buckets: ActivityBucket[] }) {
  const max = Math.max(
    1,
    ...buckets.map((bucket) => Math.max(bucket.completed, bucket.created)),
  );
  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const slot = plotWidth / buckets.length;
  const barWidth = Math.min(14, slot * 0.32);
  const baseline = PAD_TOP + plotHeight;
  const totalCompleted = buckets.reduce(
    (sum, bucket) => sum + bucket.completed,
    0,
  );
  const totalCreated = buckets.reduce((sum, bucket) => sum + bucket.created, 0);

  const y = (value: number) => baseline - (value / max) * plotHeight;
  const gridValues = [0, Math.ceil(max / 2), max].filter(
    (value, index, all) => all.indexOf(value) === index,
  );

  return (
    <figure>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-zinc-950 dark:bg-zinc-100" aria-hidden="true" />
          Completed ({totalCompleted})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-zinc-300 dark:bg-zinc-600" aria-hidden="true" />
          Created ({totalCreated})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" />
          Today
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full"
        role="img"
        aria-label={`Bar chart of the last ${buckets.length} days: ${totalCompleted} tasks completed and ${totalCreated} tasks created in active projects.`}
      >
        {gridValues.map((value) => (
          <g key={value}>
            <line
              x1={PAD_LEFT}
              x2={WIDTH - PAD_RIGHT}
              y1={y(value)}
              y2={y(value)}
              className="stroke-zinc-200 dark:stroke-zinc-800"
              strokeWidth="1"
            />
            <text
              x={PAD_LEFT - 6}
              y={y(value) + 4}
              textAnchor="end"
              className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
            >
              {value}
            </text>
          </g>
        ))}
        {buckets.map((bucket, index) => {
          const center = PAD_LEFT + slot * index + slot / 2;
          const completedHeight = (bucket.completed / max) * plotHeight;
          const createdHeight = (bucket.created / max) * plotHeight;
          return (
            <g key={bucket.day}>
              <rect
                x={center - barWidth - 1.5}
                y={baseline - completedHeight}
                width={barWidth}
                height={Math.max(completedHeight, bucket.completed > 0 ? 2 : 0)}
                rx="3"
                className={
                  bucket.isToday
                    ? "fill-accent"
                    : "fill-zinc-950 dark:fill-zinc-100"
                }
              >
                <title>{`${dayLabel(bucket.day)}: ${bucket.completed} completed`}</title>
              </rect>
              <rect
                x={center + 1.5}
                y={baseline - createdHeight}
                width={barWidth}
                height={Math.max(createdHeight, bucket.created > 0 ? 2 : 0)}
                rx="3"
                className="fill-zinc-300 dark:fill-zinc-600"
              >
                <title>{`${dayLabel(bucket.day)}: ${bucket.created} created`}</title>
              </rect>
              {bucket.completed > 0 ? (
                <text
                  x={center - barWidth / 2 - 1.5}
                  y={baseline - completedHeight - 5}
                  textAnchor="middle"
                  className="fill-zinc-700 text-[11px] font-semibold dark:fill-zinc-300"
                >
                  {bucket.completed}
                </text>
              ) : null}
              <text
                x={center}
                y={baseline + 16}
                textAnchor="middle"
                className={
                  bucket.isToday
                    ? "fill-accent text-[11px] font-bold"
                    : "fill-zinc-500 text-[11px] dark:fill-zinc-400"
                }
              >
                {dayLabel(bucket.day)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
        Last {buckets.length} days (UTC), tasks in active projects only.
        Completed counts the day a task was finished; created counts the
        day it was added.
      </figcaption>
    </figure>
  );
}
