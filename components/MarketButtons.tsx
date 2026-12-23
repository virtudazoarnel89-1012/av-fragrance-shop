// "Buy on TikTok Shop" (and Shopee, Lazada) buttons — shown only for marketplaces whose link is filled in AV-AR.
import { ExternalLink } from "lucide-react";

export function TikTokIcon({ size = 16 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3v11a4 4 0 1 1-4-4" /><path d="M14 3c.5 3 2.5 5 5 5" /></svg>;
}

export default function MarketButtons({ markets, name, compact }: { markets: { label: string; url: string }[]; name: string; compact?: boolean }) {
  if (!markets.length) return null;
  return (
    <div className="flex flex-col gap-2">
      {markets.map((m) => (
        <a key={m.label} href={m.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Buy ${name} on ${m.label} (opens in a new tab)`}
          className={compact ? "btn-ghost w-full !min-h-[44px] text-sm" : "btn-ghost w-full !min-h-[54px]"}>
          {m.label === "TikTok Shop" ? <TikTokIcon size={compact ? 15 : 17} /> : <ExternalLink size={compact ? 14 : 16} />} Buy on {m.label}
        </a>
      ))}
    </div>
  );
}
