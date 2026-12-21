import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="serif text-5xl font-semibold">Page not found</h1>
      <p className="sub mt-3">This fragrance or page isn&apos;t available.</p>
      <Link href="/" className="btn mt-8">Back to the shop</Link>
    </div>
  );
}
