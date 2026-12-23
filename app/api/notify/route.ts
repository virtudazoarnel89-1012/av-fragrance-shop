// Email alerts to the shop owner: new orders, new contact messages and new pre-orders (stage 24).
// Called by the checkout and contact form right after they succeed (POST), and once a day
// by Vercel Cron as a safety net (GET, see vercel.json). Each order/message is emailed once:
// the database hands over only items not yet announced (shop_pending_notices, stage 18).
//
// Environment variables in Vercel (server-only — never start these with NEXT_PUBLIC_):
//   RESEND_API_KEY       from resend.com (free plan)
//   SHOP_NOTIFY_SECRET   the "alert key" from AV-AR → Shop settings → Email alerts
//   AVAR_URL             optional, your AV-AR address (default https://av-ar-project.vercel.app)
//   NOTIFY_FROM          optional sender; needs your own domain verified in Resend
//   CRON_SECRET          optional; when set, only Vercel Cron can use the GET check
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

type Item = { name: string; size: string; qty: number; price: number; line_total: number };
type Order = { id: string; order_no: number; created_at: string; full_name: string; mobile: string; email: string; city: string; province: string;
  payment_method: string; reference_no: string; subtotal: number; shipping_fee: number; total: number; notes: string | null; items: Item[] };
type Pre = { preorder_no: number; name: string; size: string; qty: number; full_name: string; mobile: string; email: string; created_at: string; waiting: number };
type Msg = { id: number; name: string; email: string; mobile: string | null; message: string; created_at: string };

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const peso = (n: number) => `₱${Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (d: string) => new Date(d).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

const shell = (title: string, body: string) => `<div style="background:#F4F4F4;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:auto;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #e5e5e5">
    <div style="background:#101010;padding:18px 22px"><span style="color:#C5A46D;font:700 22px Georgia,serif">AV</span>
      <span style="color:#FFFFFF;font-size:11px;letter-spacing:4px;margin-left:6px">FRAGRANCE</span></div>
    <div style="padding:22px;color:#101010"><h2 style="margin:0 0 6px;font:700 20px Georgia,serif">${title}</h2>${body}</div>
    <div style="padding:12px 22px;background:#F4F4F4;color:#777;font-size:11px">Automatic alert from your AV Fragrance shop. Turn it off in AV-AR → Shop settings → Email alerts.</div>
  </div></div>`;

const button = (href: string, label: string) =>
  `<p style="margin:20px 0 4px"><a href="${esc(href)}" style="background:#C5A46D;color:#101010;padding:11px 18px;border-radius:999px;text-decoration:none;font-weight:700">${label}</a></p>`;

function orderEmail(o: Order, avar: string) {
  const rows = o.items.map((i) => `<tr><td style="padding:7px 0;border-bottom:1px solid #eee">${esc(i.name)} <span style="color:#777">· ${esc(i.size)} × ${i.qty}</span></td>
    <td style="padding:7px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${peso(i.line_total)}</td></tr>`).join("");
  const line = (k: string, v: string) => `<tr><td style="padding:3px 12px 3px 0;color:#777;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:3px 0">${v}</td></tr>`;
  return shell(`New order #${o.order_no} — ${peso(o.total)}`, `
    <div style="color:#777;font-size:13px">${when(o.created_at)}</div>
    <div style="margin:14px 0;padding:12px 14px;border-radius:10px;background:#FFF7E6;border:1px solid #F1D9A8;font-size:14px">
      <b>Check your ${esc(o.payment_method)} first.</b> Look for <b>${peso(o.total)}</b> with reference <b>${esc(o.reference_no)}</b>,
      then confirm or reject the payment in AV-AR. Stock for this order is already reserved.</div>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
      <tr><td style="padding:7px 0;color:#777">Shipping</td><td style="padding:7px 0;text-align:right">${Number(o.shipping_fee) ? peso(o.shipping_fee) : "Free"}</td></tr>
      <tr><td style="padding:7px 0;font-weight:700">Total</td><td style="padding:7px 0;text-align:right;font-weight:700">${peso(o.total)}</td></tr></table>
    <table style="margin-top:12px;font-size:14px;border-collapse:collapse">
      ${line("Customer", esc(o.full_name))}${line("Mobile", esc(o.mobile))}${line("Email", esc(o.email))}
      ${line("Deliver to", `${esc(o.city)}, ${esc(o.province)}`)}${o.notes ? line("Note", esc(o.notes)) : ""}</table>
    ${button(`${avar}/dashboard/shop/orders?order=${encodeURIComponent(o.id)}`, "Open order in AV-AR")}`);
}

function messageEmail(m: Msg, avar: string) {
  return shell(`New message from ${esc(m.name)}`, `
    <div style="color:#777;font-size:13px">${when(m.created_at)} · ${esc(m.email)}${m.mobile ? ` · ${esc(m.mobile)}` : ""}</div>
    <div style="margin:14px 0;padding:12px 14px;border-radius:10px;background:#F4F4F4;white-space:pre-wrap;font-size:14px">${esc(m.message)}</div>
    ${button(`mailto:${m.email}?subject=${encodeURIComponent("Re: your message to AV Fragrance")}`, "Reply by email")}
    <p style="font-size:12px;color:#777">Mark it answered in AV-AR → Messages: <a href="${esc(avar)}/dashboard/shop/messages" style="color:#7D6233">${esc(avar)}/dashboard/shop/messages</a></p>`);
}

function preorderEmail(r: Pre, avar: string) {
  return shell(`New pre-order: ${esc(r.name)} × ${r.qty}`, `
    <div style="color:#777;font-size:13px">${when(r.created_at)} · pre-order #${r.preorder_no}</div>
    <div style="margin:14px 0;padding:12px 14px;border-radius:10px;background:#F4F4F4;font-size:14px">
      <b>${esc(r.full_name)}</b> wants <b>${r.qty} × ${esc(r.name)} (${esc(r.size)})</b> when it's back. No payment yet.<br>
      ${esc(r.mobile)} · ${esc(r.email)}<br><span style="color:#777">Bottles now waiting for ${esc(r.name)}: ${r.waiting}</span></div>
    ${button(`${avar}/dashboard/shop/preorders`, "Open pre-orders in AV-AR")}`);
}

async function run() {
  const key = process.env.RESEND_API_KEY, secret = process.env.SHOP_NOTIFY_SECRET;
  if (!key || !secret) return Response.json({ sent: 0, note: "Email alerts are off: add RESEND_API_KEY and SHOP_NOTIFY_SECRET in Vercel." });
  const avar = (process.env.AVAR_URL || "https://av-ar-project.vercel.app").replace(/\/+$/, "");
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc("shop_pending_notices", { p_secret: secret });
  if (error) return Response.json({ sent: 0, error: /not allowed/i.test(error.message) ? "SHOP_NOTIFY_SECRET doesn't match the alert key in AV-AR Shop settings." : error.message }, { status: 500 });

  const to: string[] = data?.to ?? [];
  const mails = [
    ...((data?.orders ?? []) as Order[]).map((o) => ({ subject: `🛍️ New order #${o.order_no} — ${peso(o.total)} (${o.payment_method})`, html: orderEmail(o, avar) })),
    ...((data?.messages ?? []) as Msg[]).map((m) => ({ subject: `💬 New message from ${m.name}`, html: messageEmail(m, avar) })),
    ...((data?.preorders ?? []) as Pre[]).map((r) => ({ subject: `⏳ New pre-order: ${r.name} × ${r.qty} from ${r.full_name}`, html: preorderEmail(r, avar) })),
  ];
  let sent = 0; const errors: string[] = [];
  for (const m of mails) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.NOTIFY_FROM || "AV Fragrance Shop <onboarding@resend.dev>", to, subject: m.subject, html: m.html }),
    });
    if (res.ok) sent++; else errors.push((await res.text()).slice(0, 300));
  }
  return Response.json({ sent, ...(errors.length ? { errors } : {}) });
}

export async function POST() { return run(); }

export async function GET(req: Request) {
  const cron = process.env.CRON_SECRET;
  if (cron && req.headers.get("authorization") !== `Bearer ${cron}`) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return run();
}
