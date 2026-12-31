"use client";

import { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "./index";
import { hydrateCart } from "./cartSlice";
import type { CartItemsType } from "@/types";

const CART_STORAGE_KEY = "cart";

// Same key and shape the previous zustand `persist` middleware used,
// so existing shoppers keep their saved cart.
const loadCart = (): CartItemsType => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.state?.cart) ? parsed.state.cart : [];
  } catch {
    return [];
  }
};

export default function StoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) storeRef.current = makeStore();
  const store = storeRef.current;

  useEffect(() => {
    store.dispatch(hydrateCart(loadCart()));

    return store.subscribe(() => {
      const { items, hasHydrated } = store.getState().cart;
      if (!hasHydrated) return;
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({ state: { cart: items }, version: 0 })
      );
    });
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
