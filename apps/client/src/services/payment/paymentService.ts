import type { CartItemsType } from "@/types";
import { apiRequest } from "../apiClient";

export type CheckoutPayload = {
  items: CartItemsType;
  [key: string]: unknown;
};

export const createCheckout = (payload: CheckoutPayload) =>
  apiRequest<{ checkoutUrl?: string; [key: string]: unknown }>(
    "/api/payments/create",
    {
      method: "POST",
      body: JSON.stringify(payload),
      errorMessage: "Checkout failed",
    }
  );
