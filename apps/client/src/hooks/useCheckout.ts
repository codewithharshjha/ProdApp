"use client";

import { useState } from "react";
import { paymentService, type CheckoutPayload } from "@/services";

export function useCheckout() {
  const [loading, setLoading] = useState(false);

  const checkout = async (payload: CheckoutPayload) => {
    try {
      setLoading(true);
      const data = await paymentService.createCheckout(payload);
      console.log("checkout response data:", data);
      return data;
    } catch (error) {
      console.error("Checkout error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return { checkout, loading };
}
