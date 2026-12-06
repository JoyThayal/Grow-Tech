import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { supabase } from "@/lib/supabaseClient";

function getCorsHeaders(origin: string | null) {
  const isAllowed =
    origin &&
    (origin.endsWith(".thegrowtech.in") ||
      origin === "https://thegrowtech.in" ||
      origin.startsWith("http://localhost:"));

  return {
    "Access-Control-Allow-Origin": isAllowed
      ? origin
      : "https://thegrowtech.in",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Credentials": "true",
  };
}

// Preflight CORS রিকোয়েস্ট হ্যান্ডেল করা
export async function OPTIONS(req: NextRequest) {
  const origin = req.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

// সাধারণ বট বা ক্রলার শনাক্ত করার ফাংশন
function isBot(userAgent: string): boolean {
  const botPattern =
    /bot|crawler|spider|crawling|headless|lighthouse|pingdom|gtmetrix|slurp|mediapartners/i;
  return botPattern.test(userAgent);
}

// নির্দিষ্ট ডিভাইস ও OS-এর নাম বের করা
function getDeviceType(userAgent: string): string {
  if (/ipad|tablet|playbook|silk/i.test(userAgent)) return "iPad / Tablet";
  if (/android/i.test(userAgent)) return "Android Phone";
  if (/iphone|ipod/i.test(userAgent)) return "iPhone";
  if (/windows/i.test(userAgent)) return "Windows PC";
  if (/macintosh|mac os/i.test(userAgent)) return "MacBook / Mac";
  if (/linux/i.test(userAgent)) return "Linux PC";
  if (/mobile|blackberry|opera mini|iemobile/i.test(userAgent))
    return "Mobile Device";
  return "Desktop PC";
}

// ব্রাউজারের নাম বের করা
function getBrowser(userAgent: string): string {
  if (/edg/i.test(userAgent)) return "Edge";
  if (/chrome|crios/i.test(userAgent) && !/edg/i.test(userAgent))
    return "Chrome";
  if (/safari/i.test(userAgent) && !/chrome|crios/i.test(userAgent))
    return "Safari";
  if (/firefox|fxios/i.test(userAgent)) return "Firefox";
  if (/opr|opera/i.test(userAgent)) return "Opera";
  return "Other";
}

// Referrer URL থেকে পরিষ্কার সোর্সের নাম বের করা
function cleanReferrer(rawReferrer: string | undefined): string {
  if (!rawReferrer) return "Direct";
  try {
    const url = new URL(rawReferrer);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    // নিজেদের সাব-ডোমেইন থেকে এলে সেটাকে Internal বা Direct হিসেবে ধরা
    if (host.endsWith("thegrowtech.in") || host === "localhost") {
      return "Direct / Internal";
    }
    if (host.includes("google.")) return "Google Search";
    if (host.includes("linkedin.")) return "LinkedIn";
    if (host.includes("facebook.") || host.includes("fb.")) return "Facebook";
    if (host.includes("instagram.")) return "Instagram";
    if (host.includes("whatsapp.")) return "WhatsApp";
    if (host.includes("youtube.")) return "YouTube";
    return host;
  } catch {
    return "Direct";
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const userAgent = req.headers.get("user-agent") || "";

    // বট ট্রাফিক হলে সেভ না করেই সফল রেসপন্স ফেরত পাঠানো
    if (!userAgent || isBot(userAgent)) {
      return NextResponse.json(
        { tracked: false, reason: "bot" },
        { headers: corsHeaders },
      );
    }

    const body = await req.json();
    const siteName = typeof body.site === "string" ? body.site.trim() : "";
    const pagePath = typeof body.path === "string" ? body.path.trim() : "/";
    const rawReferrer = typeof body.referrer === "string" ? body.referrer : "";

    if (!siteName) {
      return NextResponse.json(
        { error: "Site name is required" },
        { status: 400, headers: corsHeaders },
      );
    }

    // Vercel হেডার থেকে আইপি, দেশ ও শহর নেওয়া
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : "unknown-ip";
    const country = decodeURIComponent(
      req.headers.get("x-vercel-ip-country") || "India",
    );
    const city = decodeURIComponent(
      req.headers.get("x-vercel-ip-city") || "Unknown",
    );

    // প্রাইভেসি-সেফ দৈনিক ইউনিক ভিজিটর হ্যাশ (কোনো আসল IP সেভ হবে না)
    const today = new Date().toISOString().split("T")[0];
    const visitorHash = createHash("sha256")
      .update(`${ip}-${userAgent}-${today}`)
      .digest("hex")
      .slice(0, 16);

    const { error } = await supabase.from("site_analytics").insert({
      site_name: siteName,
      page_path: pagePath || "/",
      referrer: cleanReferrer(rawReferrer),
      device_type: getDeviceType(userAgent),
      browser: getBrowser(userAgent),
      country,
      city,
      visitor_hash: visitorHash,
    });

    if (error) {
      console.error("Analytics insert error:", error.message);
      return NextResponse.json(
        { tracked: false },
        { status: 500, headers: corsHeaders },
      );
    }

    return NextResponse.json({ tracked: true }, { headers: corsHeaders });
  } catch (err) {
    console.error("Track API error:", err);
    return NextResponse.json(
      { tracked: false },
      { status: 400, headers: corsHeaders },
    );
  }
}
