// Real customer reviews on the shop (AV-AR stage25). Server components: no sample reviews, ever.
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { reviewDate, type Review, type Summary } from "@/lib/reviews";

export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  const full = Math.round(n * 2) / 2;
  return (
    <span className="inline-flex" role="img" aria-label={`${n.toFixed(1).replace(/\.0$/, "")} out of 5 stars`} style={{ fontSize: size, lineHeight: 1, letterSpacing: 1 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} aria-hidden="true" style={{ color: i <= full ? "var(--gold)" : i - 0.5 === full ? "var(--gold)" : "var(--line)", opacity: i - 0.5 === full ? 0.55 : 1 }}>★</span>
      ))}
    </span>
  );
}

export function ReviewCard({ r, showScent = false }: { r: Review; showScent?: boolean }) {
  return (
    <article className="rounded-2xl p-5 flex flex-col gap-2.5" style={{ border: "1px solid var(--line)" }}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars n={r.rating} />
        {showScent && (r.sku ? <Link href={`/p/${encodeURIComponent(r.sku.toLowerCase())}`} className="font-semibold">{r.product_name}</Link> : <span className="font-semibold">{r.product_name}</span>)}
      </div>
      <p className="m-0 text-[15px] leading-[1.7] whitespace-pre-line" style={{ color: "var(--tx)" }}>{r.comment}</p>
      {r.longevity && <div className="text-[13px] sub">Lasted on me: <b style={{ color: "var(--tx)" }}>{r.longevity}</b></div>}
      {r.photo && (
        <a href={r.photo} target="_blank" rel="noopener noreferrer" className="w-fit" aria-label={`Open the photo from ${r.display_name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={r.photo} alt={`${r.product_name}, photo from ${r.display_name}`} loading="lazy" className="h-36 w-36 rounded-xl object-cover" />
        </a>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] sub mt-auto">
        <span className="font-semibold" style={{ color: "var(--tx)" }}>{r.display_name}</span>
        <span className="inline-flex items-center gap-1 gold"><BadgeCheck size={14} /> Verified buyer</span>
        <span>· {reviewDate(r.created_at)}</span>
      </div>
    </article>
  );
}

export function SummaryLine({ s }: { s: Summary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2"><span className="serif text-4xl font-bold leading-none">{s.average.toFixed(1)}</span><Stars n={s.average} size={20} /></div>
      <span className="text-sm sub">from {s.count} {s.count === 1 ? "review" : "reviews"} by verified buyers</span>
      {s.lasting && (
        <span className="text-sm sub">· {s.lasting.answered === 1 ? "One buyer says it lasted " : "Most buyers say it lasts "}<b style={{ color: "var(--tx)" }}>{s.lasting.answer.toLowerCase()}</b>{s.lasting.answered > 1 ? ` (${s.lasting.votes} of ${s.lasting.answered})` : ""}</span>
      )}
    </div>
  );
}
