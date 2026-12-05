"use client";

import { useState, useRef } from "react";
import { TrendingUp, BarChart2, Activity } from "lucide-react";

export interface DailyTrendItem {
  dateLabel: string;
  fullDate: string;
  views: number;
  visitors: number;
}

interface TrafficTrendChartProps {
  data: DailyTrendItem[];
}

export default function TrafficTrendChart({ data }: TrafficTrendChartProps) {
  const [chartType, setChartType] = useState<"line" | "bar">("line");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const chartAreaRef = useRef<HTMLDivElement | null>(null);

  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.views, d.visitors)));

  // SVG Line/Area গ্রাফের জন্য পয়েন্ট হিসাব
  const svgWidth = 800;
  const svgHeight = 200;
  const padX = 24;
  const padY = 24;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const getCoords = (index: number, value: number) => {
    const x =
      data.length === 1
        ? svgWidth / 2
        : padX + (index / (data.length - 1)) * plotW;
    const y = padY + plotH - (value / maxVal) * plotH;
    return { x, y };
  };

  // স্মুথ কার্ভ পাথ তৈরি করার ফাংশন (Cubic Bezier)
  const buildSmoothPath = (points: { x: number; y: number }[]) => {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      const ctrlX = (curr.x + next.x) / 2;
      path += ` C ${ctrlX} ${curr.y}, ${ctrlX} ${next.y}, ${next.x} ${next.y}`;
    }
    return path;
  };

  const viewPoints = data.map((d, i) => getCoords(i, d.views));
  const visitorPoints = data.map((d, i) => getCoords(i, d.visitors));

  const viewLinePath = buildSmoothPath(viewPoints);
  const visitorLinePath = buildSmoothPath(visitorPoints);

  const viewAreaPath =
    viewPoints.length > 1
      ? `${viewLinePath} L ${viewPoints[viewPoints.length - 1].x} ${
          padY + plotH
        } L ${viewPoints[0].x} ${padY + plotH} Z`
      : "";

  const visitorAreaPath =
    visitorPoints.length > 1
      ? `${visitorLinePath} L ${visitorPoints[visitorPoints.length - 1].x} ${
          padY + plotH
        } L ${visitorPoints[0].x} ${padY + plotH} Z`
      : "";

  // পুরো গ্রাফ জুড়ে মাউস সরালে স্মুথলি নিকটতম তারিখ বের করার ফাংশন
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!chartAreaRef.current || data.length === 0) return;
    const rect = chartAreaRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    if (data.length === 1) {
      setHoveredIdx(0);
      return;
    }
    const ratio = relX / rect.width;
    const nearestIdx = Math.round(ratio * (data.length - 1));
    setHoveredIdx(nearestIdx);
  };

  const activeItem = hoveredIdx !== null ? data[hoveredIdx] : null;
  const activeLeftPct =
    hoveredIdx !== null
      ? data.length === 1
        ? 50
        : 3 + (hoveredIdx / (data.length - 1)) * 94
      : 0;

  return (
    <div className="bg-white border border-neutral-200 p-5 rounded-lg space-y-4">
      {/* হেডার, লেজেন্ড এবং Line / Bar সুইচ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <span>Daily Traffic Overview</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Day-by-day trend of page views and unique visitors
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* কালার লেজেন্ড */}
          <div className="flex items-center gap-3.5 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="text-neutral-700">Page Views</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
              <span className="text-neutral-700">Unique Visitors</span>
            </div>
          </div>

          {/* Line / Bar টগল বাটন */}
          <div className="inline-flex rounded-md border border-neutral-200 bg-neutral-100 p-0.5">
            <button
              type="button"
              onClick={() => setChartType("line")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-xs transition-all cursor-pointer ${
                chartType === "line"
                  ? "bg-white text-neutral-900 shadow-2xs"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              <Activity className="h-3 w-3" />
              <span>Graph</span>
            </button>
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-xs transition-all cursor-pointer ${
                chartType === "bar"
                  ? "bg-white text-neutral-900 shadow-2xs"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              <BarChart2 className="h-3 w-3" />
              <span>Bar</span>
            </button>
          </div>
        </div>
      </div>

      {/* ডেটা না থাকলে */}
      {data.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-xs text-neutral-400 border border-dashed border-neutral-200 rounded-md">
          No daily traffic data available for this date range yet.
        </div>
      ) : chartType === "line" ? (
        /* ১. SILK-SMOOTH LINE / AREA GRAPH ভিউ */
        <div className="relative pt-2 select-none">
          <div
            ref={chartAreaRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoveredIdx(null)}
            className="relative w-full h-56 cursor-crosshair"
          >
            {/* ফ্লোটিং টুলটিপ (কোনো লেআউট লাফাবে না) */}
            {activeItem && (
              <div
                style={{
                  left: `${Math.min(Math.max(activeLeftPct, 12), 88)}%`,
                }}
                className="absolute top-1 -translate-x-1/2 z-20 pointer-events-none transition-all duration-150 ease-out bg-neutral-950/95 backdrop-blur-xs text-white text-[11px] px-3 py-1.5 rounded-md shadow-lg border border-neutral-800 whitespace-nowrap"
              >
                <p className="font-semibold text-neutral-300 border-b border-neutral-800 pb-0.5 mb-1">
                  {activeItem.fullDate}
                </p>
                <div className="flex items-center gap-3">
                  <span className="text-emerald-400">
                    Views: <b>{activeItem.views}</b>
                  </span>
                  <span className="text-blue-400">
                    Visitors: <b>{activeItem.visitors}</b>
                  </span>
                </div>
              </div>
            )}

            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-full overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="gtViewGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="gtVisitorGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* হরাইজন্টাল গ্রিড লাইন */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padY + plotH * ratio;
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    y1={y}
                    x2={svgWidth - padX}
                    y2={y}
                    stroke="#f1f5f9"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* গ্রেডিয়েন্ট এরিয়া শেড */}
              {viewAreaPath && (
                <path d={viewAreaPath} fill="url(#gtViewGrad)" />
              )}
              {visitorAreaPath && (
                <path d={visitorAreaPath} fill="url(#gtVisitorGrad)" />
              )}

              {/* স্মুথ লাইন পাথ */}
              <path
                d={viewLinePath}
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d={visitorLinePath}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>

            {/* স্মুথ ভার্টিক্যাল ট্র্যাকার লাইন */}
            {hoveredIdx !== null && (
              <div
                style={{ left: `${activeLeftPct}%` }}
                className="absolute top-3 bottom-3 w-px bg-neutral-300/80 pointer-events-none transition-all duration-150 ease-out"
              />
            )}

            {/* সব ডেটা পয়েন্টের ডট */}
            {data.map((item, idx) => {
              const leftPct =
                data.length === 1 ? 50 : 3 + (idx / (data.length - 1)) * 94;
              const viewTopPct =
                ((padY + plotH - (item.views / maxVal) * plotH) / svgHeight) *
                100;
              const visTopPct =
                ((padY + plotH - (item.visitors / maxVal) * plotH) /
                  svgHeight) *
                100;
              const isActive = hoveredIdx === idx;

              return (
                <div
                  key={item.fullDate}
                  style={{ left: `${leftPct}%` }}
                  className="absolute inset-y-0 -translate-x-1/2 pointer-events-none"
                >
                  {/* Page Views ডট */}
                  <span
                    style={{ top: `${viewTopPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500 ring-2 ring-white transition-all duration-150 ease-out ${
                      isActive
                        ? "h-3.5 w-3.5 shadow-[0_0_8px_#10b981]"
                        : "h-2.5 w-2.5"
                    }`}
                  />
                  {/* Unique Visitors ডট */}
                  <span
                    style={{ top: `${visTopPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500 ring-2 ring-white transition-all duration-150 ease-out ${
                      isActive
                        ? "h-3.5 w-3.5 shadow-[0_0_8px_#3b82f6]"
                        : "h-2 w-2"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* নিচের তারিখ লেবেল */}
          <div className="flex justify-between px-[3%] pt-2 border-t border-neutral-100">
            {data.map((item, idx) => (
              <span
                key={item.fullDate}
                className={`text-[10px] font-mono text-center transition-colors duration-150 ${
                  hoveredIdx === idx
                    ? "text-neutral-950 font-bold"
                    : "text-neutral-500"
                }`}
              >
                {item.dateLabel}
              </span>
            ))}
          </div>
        </div>
      ) : (
        /* ২. SMOOTH BAR CHART ভিউ */
        <div className="relative pt-8 pb-2 select-none">
          <div className="absolute inset-x-0 top-8 bottom-8 flex flex-col justify-between pointer-events-none">
            {[1, 0.5, 0].map((step) => (
              <div
                key={step}
                className="w-full border-b border-dashed border-neutral-100 flex items-center"
              >
                <span className="text-[10px] font-mono text-neutral-400 -mt-4 bg-white pr-1">
                  {Math.round(maxVal * step)}
                </span>
              </div>
            ))}
          </div>

          <div className="relative h-48 pl-7 flex items-end gap-1.5 sm:gap-2.5 overflow-x-auto">
            {data.map((item, idx) => {
              const viewHeightPct = Math.max(
                item.views > 0 ? 6 : 0,
                Math.round((item.views / maxVal) * 100),
              );
              const visitorHeightPct = Math.max(
                item.visitors > 0 ? 6 : 0,
                Math.round((item.visitors / maxVal) * 100),
              );
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={item.fullDate}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 min-w-7 h-full flex flex-col justify-end items-center relative cursor-pointer"
                >
                  {/* স্মুথ ফেড টুলটিপ */}
                  <div
                    className={`absolute -top-9 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap bg-neutral-950 text-white text-[11px] px-2.5 py-1.5 rounded shadow-xl pointer-events-none transition-all duration-150 ease-out ${
                      isHovered
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-1"
                    }`}
                  >
                    <p className="font-semibold text-neutral-300 border-b border-neutral-800 pb-0.5 mb-0.5">
                      {item.fullDate}
                    </p>
                    <p className="text-emerald-400">
                      Views: <b>{item.views}</b>
                    </p>
                    <p className="text-blue-400">
                      Visitors: <b>{item.visitors}</b>
                    </p>
                  </div>

                  <div className="w-full h-[85%] flex items-end justify-center gap-1 px-0.5">
                    <div
                      style={{ height: `${viewHeightPct}%` }}
                      className="w-2.5 sm:w-3.5 bg-emerald-500 hover:bg-emerald-400 rounded-t-xs transition-all duration-200 ease-out"
                    />
                    <div
                      style={{ height: `${visitorHeightPct}%` }}
                      className="w-2.5 sm:w-3.5 bg-blue-500 hover:bg-blue-400 rounded-t-xs transition-all duration-200 ease-out"
                    />
                  </div>

                  <span
                    className={`text-[10px] font-mono mt-2 truncate max-w-full transition-colors duration-150 ${
                      isHovered
                        ? "text-neutral-950 font-bold"
                        : "text-neutral-500"
                    }`}
                  >
                    {item.dateLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
