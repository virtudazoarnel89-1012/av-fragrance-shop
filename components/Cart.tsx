"use client";
// The shopping cart: kept in this browser (localStorage), so it survives a refresh or closing the tab.
// Prices here are only for display — the database recalculates every price when the order is placed.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartLine = { variantId: string; sku: string; name: string; label: string; price: number; qty: number; photo: string | null };
type Cart = {
  lines: CartLine[]; count: number; subtotal: number; ready: boolean;
  add: (l: Omit<CartLine, "qty">, qty: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  replace: (lines: CartLine[]) => void;
};
const KEY = "avf-cart-v1";
const Ctx = createContext<Cart | null>(null);
export const MAX_QTY = 10;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) setLines(v.filter((l) => l && l.variantId && l.qty > 0).slice(0, 20)); } catch {}
    setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) { try { setLines(JSON.parse(e.newValue ?? "[]")); } catch {} } };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {} }, [lines, ready]);

  const add = useCallback((l: Omit<CartLine, "qty">, qty: number) => setLines((cur) => {
    const i = cur.findIndex((x) => x.variantId === l.variantId);
    if (i >= 0) return cur.map((x, j) => (j === i ? { ...x, ...l, qty: Math.min(MAX_QTY, x.qty + qty) } : x));
    return [...cur, { ...l, qty: Math.min(MAX_QTY, qty) }].slice(0, 20);
  }), []);
  const setQty = useCallback((id: string, qty: number) => setLines((cur) => cur.map((x) => (x.variantId === id ? { ...x, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : x))), []);
  const remove = useCallback((id: string) => setLines((cur) => cur.filter((x) => x.variantId !== id)), []);
  const clear = useCallback(() => setLines([]), []);
  const replace = useCallback((l: CartLine[]) => setLines(l), []);

  const value = useMemo(() => ({
    lines, ready, add, setQty, remove, clear, replace,
    count: lines.reduce((s, l) => s + l.qty, 0), subtotal: lines.reduce((s, l) => s + l.price * l.qty, 0),
  }), [lines, ready, add, setQty, remove, clear, replace]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be inside CartProvider");
  return c;
}
