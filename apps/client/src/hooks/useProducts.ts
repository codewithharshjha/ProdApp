"use client";

import { useCallback } from "react";
import { productService } from "@/services";

export function useProducts() {
  const getProducts = useCallback(
    (page = 1, limit = 12, category?: string, search?: string) =>
      productService.getProducts(page, limit, category, search),
    []
  );

  return { getProducts };
}
