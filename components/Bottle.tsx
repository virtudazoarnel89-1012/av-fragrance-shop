"use client";
// A drawn 50 ml bottle wearing its sticker (until real bottle photos are uploaded in AV-AR).
// FlipBottle: point at it to zoom in and turn it around (the back has the meaning of the name);
// on a phone, tap to flip and tap again to turn it back.
import { useState } from "react";
import type { ScentStory } from "@/lib/shop";

function Front({ name, story }: { name: string; story: ScentStory }) {
  return (
    <>
      <div className="bottle-cap" />
      <div className="bottle-collar" />
      <div className="bottle-glass" style={{ background: story.tint }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={story.label} alt={`${name} 50 ml bottle`} style={{ width: "63%", height: "auto", display: "block", boxShadow: "0 2px 6px rgba(0,0,0,.35)", position: "relative" }} />
      </div>
    </>
  );
}

/** Just the front of the bottle, for product cards */
export function BottleFront({ name, story }: { name: string; story: ScentStory }) {
  return <div className="flex flex-col items-center w-[62%] mx-auto" style={{ aspectRatio: "21 / 37" }}><Front name={name} story={story} /></div>;
}

export default function FlipBottle({ name, story, width = 250 }: { name: string; story: ScentStory; width?: number }) {
  const [on, setOn] = useState(false);
  function toggle(e: React.MouseEvent) {
    // with a mouse the bottle turns on hover; a click (or a tap on a phone, or Enter on a keyboard) flips it
    if (e.detail !== 0 && typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) return;
    setOn(!on);
  }
  return (
    <button type="button" className={`bottle-btn ${on ? "on" : ""}`} onClick={toggle} aria-pressed={on}
      aria-label={`${name}: ${on ? "show the front of the bottle" : "turn the bottle to read the meaning of its name"}`} style={{ width, height: width * 1.76 }}>
      <div className="bottle-inner">
        <div className="bottle-face"><Front name={name} story={story} /></div>
        <div className="bottle-face bottle-back" aria-live="polite">
          <div className="bottle-cap" />
          <div className="bottle-collar" />
          <div className="bottle-glass" style={{ background: story.tint }}>
            <div className={`relative flex flex-col items-center text-center ${width < 200 ? "gap-2 px-3" : "gap-3 px-6"}`} style={{ color: "#E8CF98" }}>
              <div className="serif font-bold leading-none" style={{ fontSize: width * 0.112 }}>{name}</div>
              <div style={{ width: 46, height: 1, background: "#C5A46D" }} />
              <p className="serif italic font-semibold m-0" style={{ fontSize: Math.max(12, width * 0.076), lineHeight: 1.3 }}>&ldquo;{story.quote}&rdquo;</p>
              <div className="uppercase" style={{ fontSize: width < 200 ? 10 : 11, letterSpacing: ".14em", color: "#D9C29A", lineHeight: 1.5 }}>{story.meaning}</div>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
