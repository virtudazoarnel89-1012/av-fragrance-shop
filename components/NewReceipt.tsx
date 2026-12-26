"use client";
// Send a new payment receipt for an order whose payment couldn't be confirmed (AV-AR stage27).
// The receipt goes to the same private storage as at checkout; the database checks the link,
// holds the bottles again if they're still in stock, and puts the order back to "Awaiting payment check".
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/shop";

export default function NewReceipt({ token, triesLeft }: { token: string | null; triesLeft: number }) {
  const router = useRouter();
  const [ref, setRef] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errs, setErrs] = useState<{ ref?: string; file?: string }>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const uploaded = useRef<{ file: File; path: string } | null>(null);

  function pickFile(x: File | null) {
    setFail(null);
    if (x && !/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(x.type)) return setErrs((e) => ({ ...e, file: "Please upload a JPG, PNG, WEBP or PDF file." }));
    if (x && x.size > 5 * 1024 * 1024) return setErrs((e) => ({ ...e, file: "The file is over 5 MB. Please upload a smaller screenshot." }));
    setFile(x); setErrs((e) => ({ ...e, file: undefined }));
  }

  async function send() {
    setFail(null);
    const e: typeof errs = {};
    if (ref.trim().length < 4) e.ref = "Enter the reference number from your receipt.";
    if (!file) e.file = "Please upload the screenshot of your payment.";
    setErrs(e);
    if (Object.keys(e).length) return;
    if (!token) return setFail("This is a sample page, so nothing was sent.");
    setBusy(true);
    try {
      const db = supabase();
      let path = uploaded.current?.file === file ? uploaded.current.path : null;
      if (!path) {
        const ext = file!.type === "application/pdf" ? "pdf" : file!.type === "image/png" ? "png" : file!.type === "image/webp" ? "webp" : "jpg";
        path = `receipts/${crypto.randomUUID()}.${ext}`;
        const up = await db.storage.from("shop-receipts").upload(path, file!, { contentType: file!.type, upsert: false });
        if (up.error) throw new Error("We couldn't upload your receipt. Please check your connection and try again.");
        uploaded.current = { file: file!, path };
      }
      const { error } = await db.rpc("shop_resubmit_payment", { p: { token, reference_no: ref.trim(), receipt_path: path } });
      if (error) throw new Error(error.message);
      setDone(true);
      router.refresh();
    } catch (err: any) {
      setFail(err?.message ?? "Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  if (done) return <div className="flex items-center gap-2 font-semibold"><CheckCircle2 size={18} /> Thank you! We got your new receipt and will check it soon.</div>;
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-base font-semibold m-0">Send a new receipt</h3>
      <div>
        <label className="lbl" htmlFor="nr-ref">Reference number</label>
        <input id="nr-ref" className="fld" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={40} inputMode="numeric" placeholder="e.g. 1048 866 826824"
          aria-invalid={!!errs.ref} aria-describedby={errs.ref ? "nr-ref-e" : undefined} />
        {errs.ref && <div id="nr-ref-e" className="err mt-1">{errs.ref}</div>}
      </div>
      <div>
        <span className="lbl">Screenshot of your payment</span>
        <label className="btn-ghost w-full cursor-pointer" style={{ justifyContent: "flex-start" }}>
          <Upload size={16} /> {file ? file.name : "Choose a picture or PDF"}
          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} aria-invalid={!!errs.file} />
        </label>
        {errs.file && <div className="err mt-1">{errs.file}</div>}
      </div>
      {fail && <div className="err" role="alert">{fail}</div>}
      <div className="flex items-center gap-3 flex-wrap">
        <button className="btn" onClick={send} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : null} Send new receipt</button>
        <span className="text-sm sub">You can send up to {triesLeft} more {triesLeft === 1 ? "time" : "times"}.</span>
      </div>
    </div>
  );
}
