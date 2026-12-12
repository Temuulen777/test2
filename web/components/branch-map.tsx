"use client";
// One Google map with every Coffee Namu branch. Loads only when it comes near the screen.
// MY_MAPS_ID set: the shop's own Google My Maps map (only our 8 pins, clean base map).
// Empty: a keyless Google Maps search for "Coffee Namu" (also shows Google's other places).
import { useEffect, useRef, useState } from "react";

/** The "mid" from the My Maps embed link: https://www.google.com/maps/d/embed?mid=… */
const MY_MAPS_ID = "";

export function BranchMap({ label, lang }: { label: string; lang: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState("");

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const zoom = innerWidth < 640 ? 12 : 13; // phones: one step out so every pin fits
      setSrc(MY_MAPS_ID ? `https://www.google.com/maps/d/embed?mid=${MY_MAPS_ID}&ehbc=2E312F&hl=${lang === "en" ? "en" : "mn"}`
        : `https://maps.google.com/maps?q=${encodeURIComponent("Coffee Namu")}&ll=47.906,106.918&z=${zoom}&hl=${lang === "en" ? "en" : "mn"}&output=embed`);
    }, { rootMargin: "400px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, [lang]);

  return (
    <div ref={box} className="branch-map">
      {src && <iframe src={src} title={label} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />}
    </div>
  );
}
