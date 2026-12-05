"use client";

import { useEffect, useRef } from "react";
import { Globe } from "lucide-react";
import "leaflet/dist/leaflet.css";

export interface MapPinItem {
  city: string;
  country: string;
  count: number;
  lat: number;
  lng: number;
}

interface VisitorMapProps {
  pins: MapPinItem[];
}

export default function VisitorMap({ pins }: VisitorMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const markersLayerRef = useRef<import("leaflet").LayerGroup | null>(null);

  // প্রথমবার আসল Leaflet ম্যাপ ইনিশিয়ালাইজ করা
  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      if (!mapContainerRef.current || mapInstanceRef.current) return;
      const L = await import("leaflet");
      if (!isMounted || !mapContainerRef.current) return;

      // ভারতের ওপর ফোকাস রেখে ম্যাপ তৈরি
      const map = L.map(mapContainerRef.current, {
        center: [22.9, 82.0],
        zoom: 4,
        zoomControl: true,
        attributionControl: true,
      });

      // ১০০% ফ্রি OpenStreetMap টাইলস (কোনো API Key বা ওয়াটারমার্ক ছাড়াই)
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        className: "gt-dark-map-tiles",
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      markersLayerRef.current = layerGroup;
    };

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // ভিজিটর পিনগুলো ম্যাপে আপডেট করা
  useEffect(() => {
    const updatePins = async () => {
      if (!mapInstanceRef.current || !markersLayerRef.current) return;
      const L = await import("leaflet");
      const layerGroup = markersLayerRef.current;
      layerGroup.clearLayers();

      pins.forEach((pin) => {
        const pulseIcon = L.divIcon({
          className: "custom-gt-pin",
          html: `
            <div style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
              <span style="position:absolute;width:22px;height:22px;border-radius:9999px;background:rgba(16,185,129,0.35);animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
              <span style="position:relative;width:11px;height:11px;border-radius:9999px;background:#10b981;border:2px solid #020617;box-shadow:0 0 10px #10b981;"></span>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const marker = L.marker([pin.lat, pin.lng], { icon: pulseIcon });
        marker.bindTooltip(
          `<div style="font-family:sans-serif;font-size:12px;padding:2px 4px;">
            <strong style="color:#059669;">${pin.city}</strong> (${pin.country})<br/>
            <span><b>${pin.count}</b> ${pin.count === 1 ? "view" : "views"}</span>
          </div>`,
          { direction: "top", offset: [0, -8] },
        );
        marker.addTo(layerGroup);
      });
    };

    updatePins();
  }, [pins]);

  return (
    <div className="lg:col-span-2 bg-neutral-950 text-white border border-neutral-800 p-5 rounded-lg flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
            <Globe className="h-4 w-4" />
            <span>Live Visitor World Map</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Zoom & pan to inspect real cities and visitor locations
          </p>
        </div>
        <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/50 px-2.5 py-1 rounded-md border border-emerald-800/60">
          {pins.length} Active {pins.length === 1 ? "Location" : "Locations"}
        </span>
      </div>

      {/* আসল ইন্টারেক্টিভ ম্যাপ ক্যানভাস */}
      <div
        ref={mapContainerRef}
        className="w-full h-72 sm:h-80 rounded-md border border-neutral-800 overflow-hidden z-0"
      />
      
    </div>
  );
}
