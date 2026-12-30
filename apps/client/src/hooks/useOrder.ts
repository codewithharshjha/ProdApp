"use client";

import { useCallback, useState } from "react";
import { orderService } from "@/services";

export const useGetUserOrders = () => {
  const [loading, setLoading] = useState(false);

  const getUserOrders = useCallback(async () => {
    try {
      setLoading(true);
      return await orderService.getUserOrders();
    } catch (error) {
      console.error("Error fetching user orders:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  return { getUserOrders, loading };
};

export default useGetUserOrders;
