import type { RootState } from "./index";

export const selectCartItems = (state: RootState) => state.cart.items;
export const selectCartHasHydrated = (state: RootState) => state.cart.hasHydrated;
export const selectCartCount = (state: RootState) =>
  state.cart.items.reduce((acc, item) => acc + item.quantity, 0);
