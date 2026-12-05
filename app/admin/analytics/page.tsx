"use client";

import {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useSyncExternalStore,
} from "react";
import {
  BarChart3,
  Users,
  Eye,
  Globe,
  Smartphone,
  Monitor,
  RefreshCw,
  Lock,
  ArrowUpRight,
  MapPin,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface AnalyticsRow {
  id: string;
  site_name: string;
  page_path: string;
  referrer: string;
  device_type: string;
  browser: string;
  country: string;
  city: string;
  visitor_hash: string;
  created_at: string;
}

const SITE_LABELS: Record<string, string> = {
  all: "All Grow Tech Sites",
  thegrowtech: "thegrowtech.in (Main)",
  sutranet: "SutraNet",
  "digital-solutions": "Digital Solutions",
  "computer-solutions": "Computer Solutions",
};

// sessionStorage থেকে নিরাপদে আনলক স্ট্যাটাস পড়ার হেল্পার
function subscribeUnlock(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("gt-unlock-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("gt-unlock-change", callback);
  };
}

function getUnlockSnapshot() {
  return sessionStorage.getItem("gt_analytics_unlocked") === "true";
}

function getServerUnlockSnapshot() {
  return false;
}

export default function AnalyticsDashboardPage() {
  const isUnlocked = useSyncExternalStore(
    subscribeUnlock,
    getUnlockSnapshot,
    getServerUnlockSnapshot,
  );

  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  const [rows, setRows] = useState<AnalyticsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSite, setSelectedSite] = useState<string>("all");
  const [dateRange, setDateRange] = useState<"1d" | "7d" | "30d" | "all">(
    "30d",
  );

  const expectedPin = process.env.NEXT_PUBLIC_ANALYTICS_PIN || "growtech2026";

  const loadAnalyticsData = useCallback(
    async (range: "1d" | "7d" | "30d" | "all") => {
      let query = supabase
        .from("site_analytics")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000);

      if (range !== "all") {
        const now = new Date();
        const days = range === "1d" ? 1 : range === "7d" ? 7 : 30;
        const fromDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
        query = query.gte("created_at", fromDate.toISOString());
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        setRows(data as AnalyticsRow[]);
      }
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (!isUnlocked) return;
    let isCancelled = false;

    const run = async () => {
      let query = supabase
        .from("site_analytics")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000);

      if (dateRange !== "all") {
        const now = new Date();
        const days = dateRange === "1d" ? 1 : dateRange === "7d" ? 7 : 30;
        const fromDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
        query = query.gte("created_at", fromDate.toISOString());
      }

      const { data, error } = await query;
      if (!isCancelled) {
        if (!error && Array.isArray(data)) {
          setRows(data as AnalyticsRow[]);
        }
        setLoading(false);
      }
    };

    run();
    return () => {
      isCancelled = true;
    };
  }, [isUnlocked, dateRange]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === expectedPin) {
      setPinError(false);
      setLoading(true);
      sessionStorage.setItem("gt_analytics_unlocked", "true");
      window.dispatchEvent(new Event("gt-unlock-change"));
    } else {
      setPinError(true);
    }
  };

  const handleManualRefresh = () => {
    setLoading(true);
    loadAnalyticsData(dateRange);
  };

  const handleDateRangeChange = (newRange: "1d" | "7d" | "30d" | "all") => {
    setLoading(true);
    setDateRange(newRange);
  };

  // ফিল্টার ও অ্যাগ্রিগেশন হিসাব
  const stats = useMemo(() => {
    const filtered =
      selectedSite === "all"
        ? rows
        : rows.filter((r) => r.site_name === selectedSite);

    const totalViews = filtered.length;
    const uniqueVisitors = new Set(filtered.map((r) => r.visitor_hash)).size;

    const countBy = (key: keyof AnalyticsRow) => {
      const map = new Map<string, number>();
      filtered.forEach((r) => {
        const val = (r[key] as string) || "Unknown";
        map.set(val, (map.get(val) || 0) + 1);
      });
      return Array.from(map.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);
    };

    return {
      totalViews,
      uniqueVisitors,
      viewsPerUser:
        uniqueVisitors > 0 ? (totalViews / uniqueVisitors).toFixed(2) : "0",
      topPages: countBy("page_path").slice(0, 10),
      topSources: countBy("referrer").slice(0, 8),
      topCities: countBy("city").slice(0, 8),
      devices: countBy("device_type"),
      bySite: countBy("site_name"),
    };
  }, [rows, selectedSite]);

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm bg-neutral-900 border border-neutral-800 p-6 rounded-lg space-y-4 shadow-2xl"
        >
          <div className="flex items-center gap-2.5 text-emerald-400">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-mono uppercase tracking-widest">
              Grow Tech Internal
            </span>
          </div>
          <h1 className="text-xl font-bold">Analytics Command Center</h1>
          <p className="text-xs text-neutral-400">
            Enter your admin PIN to view real-time traffic across all Grow Tech
            properties.
          </p>
          <input
            type="password"
            placeholder="Enter Admin PIN..."
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-700 rounded-md text-sm focus:outline-none focus:border-emerald-400"
          />
          {pinError && (
            <p className="text-xs text-red-400">Incorrect PIN. Try again.</p>
          )}
          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold text-sm rounded-md transition-colors cursor-pointer"
          >
            Unlock Dashboard
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* হেডার ও ফিল্টার কন্ট্রোল */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-neutral-200 p-5 rounded-lg shadow-2xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-600 font-semibold">
              <BarChart3 className="h-4 w-4" />
              <span>Grow Tech Live Analytics</span>
            </div>
            <h1 className="text-2xl font-bold text-neutral-950 mt-1">
              {SITE_LABELS[selectedSite] || selectedSite}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedSite}
              onChange={(e) => setSelectedSite(e.target.value)}
              className="px-3 py-2 text-xs font-medium border border-neutral-300 rounded-md bg-white focus:outline-none focus:border-neutral-950"
            >
              {Object.entries(SITE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={dateRange}
              onChange={(e) =>
                handleDateRangeChange(
                  e.target.value as "1d" | "7d" | "30d" | "all",
                )
              }
              className="px-3 py-2 text-xs font-medium border border-neutral-300 rounded-md bg-white focus:outline-none focus:border-neutral-950"
            >
              <option value="1d">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="all">All Time</option>
            </select>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-neutral-950 text-white rounded-md hover:bg-neutral-800 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* টপ ৪টি সামারি কার্ড */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-neutral-200 p-5 rounded-lg">
            <div className="flex items-center justify-between text-neutral-500 text-xs font-medium">
              <span>TOTAL PAGE VIEWS</span>
              <Eye className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-3xl font-bold mt-2">
              {stats.totalViews.toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-neutral-200 p-5 rounded-lg">
            <div className="flex items-center justify-between text-neutral-500 text-xs font-medium">
              <span>UNIQUE VISITORS</span>
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-3xl font-bold mt-2">
              {stats.uniqueVisitors.toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-neutral-200 p-5 rounded-lg">
            <div className="flex items-center justify-between text-neutral-500 text-xs font-medium">
              <span>VIEWS / VISITOR</span>
              <ArrowUpRight className="h-4 w-4 text-purple-600" />
            </div>
            <p className="text-3xl font-bold mt-2">{stats.viewsPerUser}</p>
          </div>

          <div className="bg-white border border-neutral-200 p-5 rounded-lg">
            <div className="flex items-center justify-between text-neutral-500 text-xs font-medium">
              <span>ACTIVE PROPERTIES</span>
              <Globe className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-3xl font-bold mt-2">{stats.bySite.length}</p>
          </div>
        </div>

        {/* ডিটেইলড রিপোর্ট গ্রিড */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Pages */}
          <div className="bg-white border border-neutral-200 p-5 rounded-lg space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-700">
              Top Visited Pages
            </h2>
            {stats.topPages.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">
                No page views recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {stats.topPages.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-neutral-100 last:border-0"
                  >
                    <span className="font-mono text-neutral-800 truncate pr-4">
                      {item.name}
                    </span>
                    <span className="font-bold bg-neutral-100 px-2 py-0.5 rounded-xs">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Traffic Sources */}
          <div className="bg-white border border-neutral-200 p-5 rounded-lg space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-700">
              Traffic Sources (Referrers)
            </h2>
            {stats.topSources.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">
                No referrer data yet.
              </p>
            ) : (
              <div className="space-y-2">
                {stats.topSources.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-neutral-100 last:border-0"
                  >
                    <span className="text-neutral-800 font-medium">
                      {item.name}
                    </span>
                    <span className="font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-xs">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cities */}
          <div className="bg-white border border-neutral-200 p-5 rounded-lg space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-700 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-neutral-500" />
              <span>Visitor Cities</span>
            </h2>
            {stats.topCities.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">
                Location data will appear once deployed on Vercel.
              </p>
            ) : (
              <div className="space-y-2">
                {stats.topCities.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-neutral-100 last:border-0"
                  >
                    <span className="text-neutral-800">{item.name}</span>
                    <span className="font-bold bg-neutral-100 px-2 py-0.5 rounded-xs">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Devices */}
          <div className="bg-white border border-neutral-200 p-5 rounded-lg space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-700">
              Devices Breakdown
            </h2>
            {stats.devices.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">
                No device data yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {stats.devices.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-neutral-100 last:border-0"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-neutral-800">
                      {item.name === "Mobile" ? (
                        <Smartphone className="h-4 w-4 text-neutral-500" />
                      ) : (
                        <Monitor className="h-4 w-4 text-neutral-500" />
                      )}
                      {item.name}
                    </span>
                    <span className="font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-xs">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
