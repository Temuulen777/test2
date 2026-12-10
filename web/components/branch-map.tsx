"use client";
// One map with every branch pinned (Leaflet + OpenStreetMap tiles, no API key; dark mode dims them in CSS).
// Leaflet loads only when the map comes near the screen, so the page stays light.
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

export type MapPin = { id: string; no: number; name: string; desc: string; lat: number; lng: number; url: string };

export function BranchMap({ pins, linkText, label }: { pins: MapPin[]; linkText: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "400px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let map: import("leaflet").Map | undefined;
    let gone = false;
    import("leaflet").then((L) => {
      if (gone || !box.current) return;
      map = L.map(box.current, { scrollWheelZoom: false, attributionControl: true, zoomControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
      const icon = (no: number) => L.divIcon({
        className: "map-pin",
        html: `<span class="map-pin__dot"><b>${no}</b></span>`,
        iconSize: [34, 34], iconAnchor: [17, 40], popupAnchor: [0, -38],
      });
      for (const p of pins) {
        L.marker([p.lat, p.lng], { icon: icon(p.no), title: p.name, alt: p.name }).addTo(map)
          .bindPopup(`<b>${esc(p.name)}</b><span>${esc(p.desc)}</span><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(linkText)} ↗</a>`, { className: "map-pop" });
      }
      map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])), { padding: [36, 36] });
    });
    return () => { gone = true; map?.remove(); };
  }, [near, pins, linkText]);

  return <div ref={box} className="branch-map" role="region" aria-label={label} />;
}
