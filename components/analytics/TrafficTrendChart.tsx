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

  const svgWidth = 800;
  const svgHeight = 200;
  const padX = 28;
  const padY = 20;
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

  const updatePointerIndex = (clientX: number) => {
    if (!chartAreaRef.current || data.length === 0) return;
    const rect = chartAreaRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(clientX - rect.left, rect.width));
    if (data.length === 1) {
      setHoveredIdx(0);
      return;
    }
    const ratio = relX / rect.width;
    const nearestIdx = Math.round(ratio * (data.length - 1));
    setHoveredIdx(nearestIdx);
  };

  // হোভার না করলে সর্বশেষ দিনের ডেটা দেখাবে, হোভার করলে ওই দিনের ডেটা দেখাবে (জিরো লেআউট জাম্প!)
  const displayIdx = hoveredIdx !== null ? hoveredIdx : data.length - 1;
  const displayItem = data[displayIdx] || null;
  const activeLeftPct =
    hoveredIdx !== null
      ? data.length === 1
        ? 50
        : (padX / svgWidth) * 100 +
          (hoveredIdx / (data.length - 1)) * ((plotW / svgWidth) * 100)
      : 0;

  return (
    <div className="bg-white border border-neutral-200 p-4 sm:p-5 rounded-lg space-y-3">
      {/* হেডার ও টগল বাটন */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Daily Traffic Overview</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-neutral-400 mt-0.5">
            Day-by-day trend of page views and unique visitors
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          {/* কালার লেজেন্ড */}
          <div className="flex items-center gap-3 text-[11px] sm:text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-neutral-700">Views</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500 shrink-0" />
              <span className="text-neutral-700">Visitors</span>
            </div>
          </div>

          {/* Graph / Bar টগল বাটন */}
          <div className="inline-flex rounded-md border border-neutral-200 bg-neutral-100 p-0.5 shrink-0">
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

      {/* ফিক্সড স্ট্যাটাস বার (গ্রাফের কোনো লাইন বা লেখা কখনোই ঢেকে যাবে না) */}
      {displayItem && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-neutral-50 border border-neutral-200/80 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-200/70 text-neutral-700 font-semibold">
              {hoveredIdx !== null ? "Selected" : "Latest"}
            </span>
            <span className="font-semibold text-neutral-800">
              {displayItem.fullDate}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-emerald-700 font-medium">
              Page Views:{" "}
              <b className="text-emerald-600">{displayItem.views}</b>
            </span>
            <span className="text-blue-700 font-medium">
              Visitors: <b className="text-blue-600">{displayItem.visitors}</b>
            </span>
          </div>
        </div>
      )}

      {data.length === 0 ? (
        <div className="h-44 sm:h-52 flex items-center justify-center text-xs text-neutral-400 border border-dashed border-neutral-200 rounded-md">
          No daily traffic data available for this date range yet.
        </div>
      ) : chartType === "line" ? (
        /* ১. একদম পরিষ্কার SMOOTH LINE / AREA GRAPH */
        <div className="relative pt-1 select-none">
          <div
            ref={chartAreaRef}
            onMouseMove={(e) => updatePointerIndex(e.clientX)}
            onTouchStart={(e) => {
              if (e.touches[0]) updatePointerIndex(e.touches[0].clientX);
            }}
            onTouchMove={(e) => {
              if (e.touches[0]) updatePointerIndex(e.touches[0].clientX);
            }}
            onMouseLeave={() => setHoveredIdx(null)}
            className="relative w-full h-44 sm:h-52 cursor-crosshair touch-pan-y"
          >
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-full overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="gtViewGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="gtVisitorGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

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

              {viewAreaPath && (
                <path d={viewAreaPath} fill="url(#gtViewGrad)" />
              )}
              {visitorAreaPath && (
                <path d={visitorAreaPath} fill="url(#gtVisitorGrad)" />
              )}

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

            {/* ভার্টিক্যাল ট্র্যাকার লাইন */}
            {hoveredIdx !== null && (
              <div
                style={{ left: `${activeLeftPct}%` }}
                className="absolute top-2 bottom-2 w-px bg-neutral-400/70 pointer-events-none transition-all duration-100 ease-out"
              />
            )}

            {/* সব ডেটা পয়েন্টের ডট */}
            {data.map((item, idx) => {
              const leftPct =
                data.length === 1
                  ? 50
                  : (padX / svgWidth) * 100 +
                    (idx / (data.length - 1)) * ((plotW / svgWidth) * 100);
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
                  <span
                    style={{ top: `${viewTopPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500 ring-2 ring-white transition-all duration-100 ease-out ${
                      isActive
                        ? "h-3.5 w-3.5 shadow-[0_0_8px_#10b981]"
                        : "h-2.5 w-2.5"
                    }`}
                  />
                  <span
                    style={{ top: `${visTopPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500 ring-2 ring-white transition-all duration-100 ease-out ${
                      isActive
                        ? "h-3.5 w-3.5 shadow-[0_0_8px_#3b82f6]"
                        : "h-2 w-2"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* প্রতিটি তারিখ ঠিক তার পয়েন্টের নিচেই সোজাসুজি বসানো */}
          <div className="relative h-6 border-t border-neutral-100 mt-1">
            {data.map((item, idx) => {
              const leftPct =
                data.length === 1
                  ? 50
                  : (padX / svgWidth) * 100 +
                    (idx / (data.length - 1)) * ((plotW / svgWidth) * 100);
              const showOnMobile =
                data.length <= 6 ||
                idx === 0 ||
                idx === data.length - 1 ||
                idx % 2 === 0;

              return (
                <span
                  key={item.fullDate}
                  style={{ left: `${leftPct}%` }}
                  className={`absolute top-1.5 -translate-x-1/2 whitespace-nowrap text-[9px] sm:text-[10px] font-mono transition-colors duration-150 ${
                    !showOnMobile ? "hidden sm:inline" : ""
                  } ${
                    hoveredIdx === idx
                      ? "text-neutral-950 font-bold"
                      : "text-neutral-500"
                  }`}
                >
                  {item.dateLabel}
                </span>
              );
            })}
          </div>
        </div>
      ) : (
        /* ২. পরিষ্কার BAR CHART ভিউ (কোনো ওভারল্যাপ ছাড়াই) */
        <div className="relative pt-4 pb-1 select-none">
          <div className="absolute inset-x-0 top-4 bottom-7 flex flex-col justify-between pointer-events-none">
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

          <div className="relative h-44 sm:h-48 pl-6 sm:pl-7 flex items-end gap-1.5 sm:gap-2.5 overflow-x-auto pb-1">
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
                  onClick={() => setHoveredIdx(isHovered ? null : idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`flex-1 min-w-[30px] h-full flex flex-col justify-end items-center relative cursor-pointer rounded-xs transition-colors ${
                    isHovered ? "bg-neutral-100/70" : ""
                  }`}
                >
                  <div className="w-full h-[85%] flex items-end justify-center gap-1 px-0.5">
                    <div
                      style={{ height: `${viewHeightPct}%` }}
                      className="w-2 sm:w-3.5 bg-emerald-500 hover:bg-emerald-400 rounded-t-xs transition-all duration-200 ease-out"
                    />
                    <div
                      style={{ height: `${visitorHeightPct}%` }}
                      className="w-2 sm:w-3.5 bg-blue-500 hover:bg-blue-400 rounded-t-xs transition-all duration-200 ease-out"
                    />
                  </div>

                  <span
                    className={`text-[9px] sm:text-[10px] font-mono mt-2 truncate max-w-full transition-colors duration-150 ${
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
