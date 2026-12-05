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
  Radio,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import VisitorMap, { MapPinItem } from "@/components/analytics/VisitorMap";
import LiveActiveFeed from "@/components/analytics/LiveActiveFeed";
import TrafficTrendChart, {
  DailyTrendItem,
} from "@/components/analytics/TrafficTrendChart";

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

// শহরের নাম পরিষ্কার ও মানসম্মত করার হেল্পার
function normalizeCityName(rawCity: string): string {
  const c = rawCity.trim();
  if (c.toLowerCase() === "bhātpāra" || c.toLowerCase() === "bhatpara") {
    return "Barrackpore";
  }
  return c || "Unknown";
}

// শহরের নাম অনুযায়ী আসল Latitude ও Longitude বের করার ফাংশন
function getCityCoordinates(
  city: string,
  country: string,
): { lat: number; lng: number } {
  const c = city.toLowerCase();
  const cnt = country.toLowerCase();

  if (
    c.includes("barrackpore") ||
    c.includes("bhatpara") ||
    c.includes("bhātpāra")
  ) {
    return { lat: 22.7674, lng: 88.3883 };
  }
  if (c.includes("madhyamgram")) return { lat: 22.6922, lng: 88.4465 };
  if (c.includes("kolkata") || c.includes("howrah"))
    return { lat: 22.5726, lng: 88.3639 };
  if (c.includes("durgapur")) return { lat: 23.5204, lng: 87.3119 };
  if (c.includes("siliguri")) return { lat: 26.7271, lng: 88.3953 };
  if (c.includes("delhi") || c.includes("noida") || c.includes("gurgaon"))
    return { lat: 28.6139, lng: 77.209 };
  if (c.includes("mumbai") || c.includes("pune"))
    return { lat: 19.076, lng: 72.8777 };
  if (c.includes("bengaluru") || c.includes("bangalore"))
    return { lat: 12.9716, lng: 77.5946 };
  if (c.includes("hyderabad")) return { lat: 17.385, lng: 78.4867 };
  if (c.includes("chennai")) return { lat: 13.0827, lng: 80.2707 };
  if (c.includes("dhaka") || cnt.includes("bangladesh"))
    return { lat: 23.8103, lng: 90.4125 };
  if (cnt.includes("india") || cnt === "in")
    return { lat: 22.5726, lng: 88.3639 };
  if (cnt.includes("united states") || cnt === "us")
    return { lat: 37.0902, lng: -95.7129 };
  if (cnt.includes("united kingdom") || cnt === "gb")
    return { lat: 51.5074, lng: -0.1278 };
  if (cnt.includes("singapore") || cnt === "sg")
    return { lat: 1.3521, lng: 103.8198 };

  return { lat: 22.5726, lng: 88.3639 };
}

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
  const [nowMs, setNowMs] = useState<number>(0);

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
      setNowMs(Date.now());
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (!isUnlocked) return;
    let isCancelled = false;

    const fetchLatest = async () => {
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
        setNowMs(Date.now());
        setLoading(false);
      }
    };

    fetchLatest();
    const intervalId = setInterval(fetchLatest, 15000);

    return () => {
      isCancelled = true;
      clearInterval(intervalId);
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

  const stats = useMemo(() => {
    const filtered =
      selectedSite === "all"
        ? rows
        : rows.filter((r) => r.site_name === selectedSite);

    const fiveMinutesAgo = nowMs > 0 ? nowMs - 5 * 60 * 1000 : Infinity;
    const recentRows = filtered.filter(
      (r) => new Date(r.created_at).getTime() >= fiveMinutesAgo,
    );

    const activeVisitorsMap = new Map<string, AnalyticsRow>();
    recentRows.forEach((r) => {
      if (!activeVisitorsMap.has(r.visitor_hash)) {
        activeVisitorsMap.set(r.visitor_hash, {
          ...r,
          city: normalizeCityName(r.city),
        });
      }
    });
    const activeUsersList = Array.from(activeVisitorsMap.values());

    const totalViews = filtered.length;
    const uniqueVisitors = new Set(filtered.map((r) => r.visitor_hash)).size;

    const countBy = (key: keyof AnalyticsRow) => {
      const map = new Map<string, number>();
      filtered.forEach((r) => {
        const rawVal = (r[key] as string) || "Unknown";
        const val = key === "city" ? normalizeCityName(rawVal) : rawVal;
        map.set(val, (map.get(val) || 0) + 1);
      });
      return Array.from(map.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);
    };

    // ম্যাপের জন্য শহর অনুযায়ী পিন
    const cityPinMap = new Map<string, MapPinItem>();
    filtered.forEach((r) => {
      const cityName = normalizeCityName(r.city || "Unknown");
      const countryName = r.country || "India";
      const key = `${cityName}-${countryName}`;
      const existing = cityPinMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        const coords = getCityCoordinates(cityName, countryName);
        cityPinMap.set(key, {
          city: cityName,
          country: countryName,
          count: 1,
          lat: coords.lat,
          lng: coords.lng,
        });
      }
    });

    // ডেইলি ট্রাফিক চার্টের জন্য তারিখ অনুযায়ী গ্রুপ করা
    const dailyMap = new Map<
      string,
      { views: number; visitorsSet: Set<string>; dateObj: Date }
    >();
    filtered.forEach((r) => {
      const d = new Date(r.created_at);
      // ভারতীয় সময় (IST) অনুযায়ী তারিখ বের করা
      const dateKey = d.toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
      });
      const existing = dailyMap.get(dateKey);
      if (existing) {
        existing.views += 1;
        existing.visitorsSet.add(r.visitor_hash);
      } else {
        dailyMap.set(dateKey, {
          views: 1,
          visitorsSet: new Set([r.visitor_hash]),
          dateObj: d,
        });
      }
    });

    const dailyTrend: DailyTrendItem[] = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14) // সর্বোচ্চ শেষ ১৪ দিনের বার দেখাবে যাতে ক্লিন থাকে
      .map(([fullDate, val]) => ({
        fullDate,
        dateLabel: val.dateObj.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          timeZone: "Asia/Kolkata",
        }),
        views: val.views,
        visitors: val.visitorsSet.size,
      }));

    return {
      activeCount: activeUsersList.length,
      activeUsersList: activeUsersList.slice(0, 6),
      totalViews,
      uniqueVisitors,
      viewsPerUser:
        uniqueVisitors > 0 ? (totalViews / uniqueVisitors).toFixed(2) : "0",
      topPages: countBy("page_path").slice(0, 10),
      topSources: countBy("referrer").slice(0, 8),
      topCities: countBy("city").slice(0, 8),
      devices: countBy("device_type"),
      bySite: countBy("site_name"),
      mapPins: Array.from(cityPinMap.values()),
      dailyTrend,
    };
  }, [rows, selectedSite, nowMs]);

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
              <span className="ml-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                AUTO-SYNC 15S
              </span>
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

        {/* টপ ৫টি সামারি কার্ড */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-neutral-950 text-white border border-neutral-800 p-5 rounded-lg relative overflow-hidden">
            <div className="flex items-center justify-between text-emerald-400 text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                ACTIVE NOW
              </span>
              <Radio className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-3xl font-bold mt-2">{stats.activeCount}</p>
            <p className="text-[11px] text-neutral-400 mt-1">
              In last 5 minutes
            </p>
          </div>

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

        {/* ডেইলি ট্রাফিক চার্ট */}
        <TrafficTrendChart data={stats.dailyTrend} />

        {/* রিয়েল-টাইম ভিজিটর ম্যাপ ও লাইভ অ্যাক্টিভিটি ফিড */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <VisitorMap pins={stats.mapPins} />
          <LiveActiveFeed
            activeCount={stats.activeCount}
            activeUsers={stats.activeUsersList}
            siteLabels={SITE_LABELS}
          />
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
