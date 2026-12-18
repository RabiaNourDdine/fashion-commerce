'use client';

import { useSyncExternalStore } from 'react';

/**
 * The bag lives in the browser (localStorage) until checkout. It stores what the customer
 * chose and a DISPLAY copy of the price; every amount is recalculated by the server (ADR-05).
 */
export interface CartLine {
  variantId: string;
  quantity: number;
  slug: string;
  name: string;
  optionsLabel: string;
  priceMinor: number;
  colourHex: string | null;
  categorySlug: string | null;
  gender: string;
}

const KEY = 'fc.cart.v1';
const MAX_PER_LINE = 10;
const listeners = new Set<() => void>();
let cache: CartLine[] | null = null;
const EMPTY: CartLine[] = [];

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(parsed) ? (parsed as CartLine[]).filter((l) => l && l.variantId) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Private mode or full storage: the bag still works for this page view.
  }
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      cache = null;
      listeners.forEach((l) => l());
    }
  });
}

export const cart = {
  add(line: CartLine) {
    const lines = read();
    const existing = lines.find((l) => l.variantId === line.variantId);
    write(
      existing
        ? lines.map((l) =>
            l.variantId === line.variantId
              ? { ...l, quantity: Math.min(MAX_PER_LINE, l.quantity + line.quantity) }
              : l,
          )
        : [...lines, { ...line, quantity: Math.min(MAX_PER_LINE, line.quantity) }],
    );
  },
  setQuantity(variantId: string, quantity: number) {
    write(
      read().map((l) =>
        l.variantId === variantId
          ? { ...l, quantity: Math.max(1, Math.min(MAX_PER_LINE, quantity)) }
          : l,
      ),
    );
  },
  remove(variantId: string) {
    write(read().filter((l) => l.variantId !== variantId));
  },
  clear() {
    write([]);
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useCartCount(): number {
  return useCart().reduce((n, l) => n + l.quantity, 0);
}

export const CART_MAX_PER_LINE = MAX_PER_LINE;
