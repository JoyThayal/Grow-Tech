"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface AnalyticsTrackerProps {
  site: "thegrowtech" | "sutranet" | "digital-solutions" | "computer-solutions";
}

export default function AnalyticsTracker({ site }: AnalyticsTrackerProps) {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    // নিজের ব্রাউজার বা লোকালহোস্টের অপ্রয়োজনীয় টেস্ট ভিজিট বাদ রাখার জন্য
    if (typeof window === "undefined") return;
    if (localStorage.getItem("gt_ignore_analytics") === "true") return;

    // একই পেজ রিরেন্ডার হলে ডাবল কাউন্ট আটকানো
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;

    // অ্যাডমিন পেজের ভিজিট ট্র্যাক করার দরকার নেই
    if (pathname.startsWith("/admin")) return;

    const endpoint =
      window.location.hostname === "localhost"
        ? "http://localhost:3000/api/track"
        : "https://thegrowtech.in/api/track";

    const payload = JSON.stringify({
      site,
      path: pathname,
      referrer: document.referrer || "",
    });

    // পেজ লোড বা নেভিগেশনে কোনো বাধা না দিয়ে ব্যাকগ্রাউন্ডে ডেটা পাঠানো
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon(endpoint, blob);
    } else {
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  }, [pathname, site]);

  return null;
}
