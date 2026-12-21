import Script from "next/script";

// Google Analytics and Facebook Pixel load ONLY when you add their IDs in Vercel
// (NEXT_PUBLIC_GA_ID = "G-XXXXXXX", NEXT_PUBLIC_FB_PIXEL_ID = digits). Nothing loads otherwise.
export default function Analytics() {
  const ga = process.env.NEXT_PUBLIC_GA_ID;
  const px = process.env.NEXT_PUBLIC_FB_PIXEL_ID;
  const safeGa = ga && /^G-[A-Z0-9]+$/.test(ga) ? ga : null;
  const safePx = px && /^\d{5,20}$/.test(px) ? px : null;
  return (
    <>
      {safeGa && <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${safeGa}`} strategy="afterInteractive" />
        <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${safeGa}');`}</Script>
      </>}
      {safePx && <Script id="fb-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${safePx}');fbq('track','PageView');`}</Script>}
    </>
  );
}
