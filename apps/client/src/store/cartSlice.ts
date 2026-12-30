import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CartItemType, CartItemsType } from "@/types";

export type CartState = {
  items: CartItemsType;
  hasHydrated: boolean;
};

const initialState: CartState = {
  items: [],
  hasHydrated: false,
};

const isSameVariant = (a: CartItemType, b: CartItemType) =>
  a.id === b.id &&
  a.selectedSize === b.selectedSize &&
  a.selectedColor === b.selectedColor;

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<CartItemType>) {
      const product = action.payload;
      const existing = state.items.find((item) => isSameVariant(item, product));

      if (existing) {
        existing.quantity += product.quantity || 1;
        return;
      }

      state.items.push({
        ...product,
        quantity: product.quantity || 1,
      });
    },
    removeFromCart(state, action: PayloadAction<CartItemType>) {
      state.items = state.items.filter(
        (item) => !isSameVariant(item, action.payload)
      );
    },
    clearCart(state) {
      state.items = [];
    },
    hydrateCart(state, action: PayloadAction<CartItemsType>) {
      state.items = action.payload;
      state.hasHydrated = true;
    },
  },
});

export const { addToCart, removeFromCart, clearCart, hydrateCart } =
  cartSlice.actions;
export default cartSlice.reducer;
