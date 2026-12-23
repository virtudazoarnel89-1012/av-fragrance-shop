"use client";
// The buyer's review page (AV-AR stage25). It opens from the private link in your "Ask for review"
// email or text, so only real buyers can review, once per scent. Every review waits in AV-AR
// until you show it on the website.
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/shop";
import { LONGEVITY } from "@/lib/reviews";
import { Check, ImagePlus, Loader2, X } from "lucide-react";

type Item = { product_id: string; product_name: string; sku: string | null; reviewed: boolean };
type Info = { order_no: number; first_name: string; short_name: string; items: Item[] };

export default function ReviewForm({ token }: { token: string }) {
  const [info, setInfo] = useState<Info | null | undefined>(undefined); // undefined = loading, null = bad link
  const [current, setCurrent] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    supabase().rpc("shop_review_info", { p_token: token }).then(({ data, error }) => {
      if (error || !data) return setInfo(null);
      const d = data as Info;
      setInfo(d);
      setCurrent(d.items.find((i) => !i.reviewed)?.product_id ?? null);
    });
  }, [token]);

  if (info === undefined) return <div className="flex justify-center py-16"><Loader2 className="animate-spin" aria-label="Loading" /></div>;
  if (info === null) return (
    <div className="box text-center flex flex-col gap-3 items-center">
      <h1 className="serif text-[36px] font-semibold m-0">This review link isn&apos;t working</h1>
      <p className="sub m-0 max-w-[460px]">It may have expired, or it was copied only in part. Please message us and we&apos;ll send you a new one.</p>
      <Link href="/" className="btn mt-2">Back to the shop</Link>
    </div>
  );

  const items = info.items.map((i) => ({ ...i, reviewed: i.reviewed || done.includes(i.product_id) }));
  const left = items.filter((i) => !i.reviewed);
  const item = items.find((i) => i.product_id === current && !i.reviewed) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="eyebrow">Order #{info.order_no}</div>
        <h1 className="serif text-[44px] font-semibold leading-tight mt-1.5 mb-0">Thank you, {info.first_name}!</h1>
        <p className="sub mt-2 mb-0">Tell us how your AV Fragrance smells and lasts on you. It helps other buyers choose, and it helps us make it better.</p>
      </div>
      {items.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Which scent">
          {items.map((i) => (
            <button key={i.product_id} className="chip inline-flex items-center gap-1.5" aria-pressed={i.product_id === current} disabled={i.reviewed}
              onClick={() => setCurrent(i.product_id)} style={i.reviewed ? { opacity: 0.6 } : undefined}>
              {i.reviewed && <Check size={14} />} {i.product_name}
            </button>
          ))}
        </div>
      )}
      {item ? <OneReview key={item.product_id} token={token} item={item} shortName={info.short_name}
        onDone={() => { setDone((d) => [...d, item.product_id]); setCurrent(left.find((i) => i.product_id !== item.product_id)?.product_id ?? null); }} />
        : (
        <div className="box flex flex-col gap-2" role="status" style={{ borderColor: "var(--gold)" }}>
          <div className="flex items-center gap-2 font-bold"><Check size={18} className="gold" /> {done.length ? "Thank you for your review!" : "You've already reviewed this order. Thank you!"}</div>
          <p className="text-sm sub m-0">We read every review. If you allowed it, it may appear on our website after we check it.</p>
          <Link href="/" className="btn-ghost w-fit mt-2">Back to the shop</Link>
        </div>
      )}
    </div>
  );
}

function OneReview({ token, item, shortName, onDone }: { token: string; item: Item; shortName: string; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [longevity, setLongevity] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [showName, setShowName] = useState(true);
  const [websiteOk, setWebsiteOk] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errs, setErrs] = useState<{ rating?: string; comment?: string; photo?: string }>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<{ file: File; path: string } | null>(null);

  useEffect(() => { if (!file) return setPreview(null); const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }, [file]);

  function pick(x: File | null) {
    if (x && !/^image\/(jpeg|png|webp)$/.test(x.type)) return setErrs((e) => ({ ...e, photo: "Please choose a JPG, PNG or WEBP picture." }));
    if (x && x.size > 5 * 1024 * 1024) return setErrs((e) => ({ ...e, photo: "The picture is over 5 MB. Please choose a smaller one." }));
    setFile(x); setErrs((e) => ({ ...e, photo: undefined }));
  }

  async function send() {
    setFail(null);
    const e: typeof errs = {};
    if (!rating) e.rating = "Please choose 1 to 5 stars.";
    if (comment.trim().length < 3) e.comment = "Please write a few words about the scent.";
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const db = supabase();
      let path: string | null = null;
      if (file) {
        path = uploaded?.file === file ? uploaded.path : null;
        if (!path) {
          const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
          path = `reviews/${crypto.randomUUID()}.${ext}`;
          const up = await db.storage.from("shop-review-photos").upload(path, file, { contentType: file.type, upsert: false });
          if (up.error) throw new Error("We couldn't upload your photo. Please check your connection, or send your review without it.");
          setUploaded({ file, path });
        }
      }
      const { error } = await db.rpc("shop_submit_review", { p: {
        token, product_id: item.product_id, rating, longevity, comment: comment.trim(), show_name: showName, website_ok: websiteOk, photo_path: path,
      } });
      if (error) throw new Error(error.message);
      onDone();
    } catch (err: any) { setFail(err.message ?? "Something went wrong. Please try again."); }
    setBusy(false);
  }

  const shown = hover || rating;
  return (
    <section className="box flex flex-col gap-5" aria-labelledby="h-review">
      <h2 id="h-review" className="text-xl font-semibold m-0">Your review of {item.product_name}</h2>

      <div>
        <span className="lbl" id="l-stars">Your rating</span>
        <div className="flex gap-1" role="radiogroup" aria-labelledby="l-stars" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
              onClick={() => { setRating(n); setErrs((x) => ({ ...x, rating: undefined })); }} onMouseEnter={() => setHover(n)}
              className="text-[38px] leading-none px-0.5 bg-transparent border-0 cursor-pointer" style={{ color: n <= shown ? "var(--gold)" : "var(--line)" }}>★</button>
          ))}
        </div>
        {errs.rating && <div className="err mt-1">{errs.rating}</div>}
      </div>

      <div>
        <span className="lbl" id="l-last">How long did it last on you? <span className="sub font-normal">(optional)</span></span>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="l-last">
          {LONGEVITY.map((a) => <button key={a} type="button" className="chip" aria-pressed={longevity === a} onClick={() => setLongevity(longevity === a ? null : a)}>{a}</button>)}
        </div>
      </div>

      <div>
        <label className="lbl" htmlFor="rv-comment">Your review</label>
        <textarea id="rv-comment" className="fld" rows={5} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)}
          placeholder="How does it smell? When do you wear it? Would you buy it again?" aria-invalid={!!errs.comment} aria-describedby={errs.comment ? "rv-comment-err" : undefined} />
        <div className="flex justify-between mt-1">{errs.comment ? <div id="rv-comment-err" className="err">{errs.comment}</div> : <span />}<span className="text-xs sub">{comment.length}/1000</span></div>
      </div>

      <div>
        <span className="lbl" id="l-photo">Add a photo <span className="sub font-normal">(optional)</span></span>
        {preview ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Your photo" className="h-24 w-24 rounded-xl object-cover" />
            <button type="button" className="btn-ghost" onClick={() => pick(null)}><X size={15} /> Remove</button>
          </div>
        ) : (
          <label className="flex items-center gap-2.5 rounded-xl px-4 h-[52px] cursor-pointer w-fit" style={{ border: `1.5px dashed ${errs.photo ? "var(--bad)" : "var(--fbd)"}` }}>
            <ImagePlus size={17} className="gold" /> Choose a picture
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-labelledby="l-photo" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          </label>
        )}
        {errs.photo && <div className="err mt-1">{errs.photo}</div>}
      </div>

      <fieldset className="border-0 p-0 m-0 flex flex-col gap-2">
        <legend className="lbl">Show my review as</legend>
        <label className="flex items-center gap-2.5 text-[15px] cursor-pointer"><input type="radio" name="rv-name" checked={showName} onChange={() => setShowName(true)} /> {shortName}</label>
        <label className="flex items-center gap-2.5 text-[15px] cursor-pointer"><input type="radio" name="rv-name" checked={!showName} onChange={() => setShowName(false)} /> Anonymous</label>
      </fieldset>

      <label className="flex items-start gap-2.5 text-[15px] cursor-pointer">
        <input type="checkbox" className="mt-1" checked={websiteOk} onChange={(e) => setWebsiteOk(e.target.checked)} />
        <span>Yes, AV Fragrance may show my review{file ? " and photo" : ""} on its website. <span className="sub">Leave it unticked to send it to us privately.</span></span>
      </label>

      {fail && <div className="err" role="alert">{fail}</div>}
      <button onClick={send} disabled={busy} className="btn !min-h-[54px] text-base">{busy ? <Loader2 size={17} className="animate-spin" /> : null} Send my review</button>
    </section>
  );
}
