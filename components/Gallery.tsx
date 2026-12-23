"use client";
import { useState } from "react";
// images: full picture URLs (uploaded photos, or the label artwork until photos are uploaded)
export default function Gallery({ name, images: paths, demo }: { name: string; images: string[]; demo: boolean }) {
  const [i, setI] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative rounded-[20px] overflow-hidden slot" style={{ aspectRatio: "1 / 1" }}>
        {paths[i] ? <img src={paths[i]} alt={`${name}${paths.length > 1 ? ` — photo ${i + 1}` : ""}`} className="w-full h-full object-cover" />
          : <div className="absolute inset-0 flex flex-col items-center justify-center gap-2"><span className="serif gold font-bold" style={{ fontSize: 88, lineHeight: 1 }}>AV</span><span className="text-sm sub">Photo coming soon</span></div>}
        {demo && <span className="demo">DEMO</span>}
      </div>
      {paths.length > 1 && (
        <div className="grid grid-cols-5 gap-3">
          {paths.map((p, j) => (
            <button key={p} onClick={() => setI(j)} aria-label={`Show photo ${j + 1}`} aria-pressed={i === j} className="rounded-xl overflow-hidden slot" style={{ aspectRatio: "1 / 1", border: `2px solid ${i === j ? "var(--gold)" : "transparent"}` }}>
              <img src={p} alt="" className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
