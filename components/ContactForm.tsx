"use client";
import { useState } from "react";
import { supabase } from "@/lib/shop";
import { Loader2 } from "lucide-react";

export default function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", mobile: "", message: "" });
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (f.name.trim().length < 2) return setErr("Please enter your name.");
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(f.email.trim())) return setErr("Please enter a valid email address.");
    if (f.message.trim().length < 5) return setErr("Please write your message.");
    setState("busy");
    const { error } = await supabase().rpc("shop_send_message", { p: f });
    if (error) { setErr(error.message); setState("idle"); return; }
    try { fetch("/api/notify", { method: "POST", keepalive: true }).catch(() => {}); } catch {}
    setState("sent");
  }

  if (state === "sent") return <div className="box" role="status"><b>Thank you, {f.name.split(" ")[0]}!</b><p className="sub mt-1">We received your message and will reply to {f.email} soon.</p></div>;
  return (
    <form onSubmit={send} className="grid sm:grid-cols-2 gap-3.5" aria-label="Contact form" noValidate>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="m-name">Your name</label><input id="m-name" className="fld" autoComplete="name" maxLength={120} value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
      <div><label className="lbl" htmlFor="m-email">Email</label><input id="m-email" className="fld" type="email" autoComplete="email" maxLength={120} value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
      <div><label className="lbl" htmlFor="m-mobile">Mobile number <span className="sub font-normal">(optional)</span></label><input id="m-mobile" className="fld" inputMode="tel" autoComplete="tel" maxLength={20} value={f.mobile} onChange={(e) => set("mobile", e.target.value)} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="m-msg">Message</label><textarea id="m-msg" className="fld" rows={5} maxLength={2000} value={f.message} onChange={(e) => set("message", e.target.value)} /></div>
      {err && <div className="err sm:col-span-2" role="alert">{err}</div>}
      <button className="btn sm:col-span-2 !min-h-[54px]" disabled={state === "busy"}>{state === "busy" ? <><Loader2 size={17} className="animate-spin" /> Sending…</> : "Send message"}</button>
    </form>
  );
}
