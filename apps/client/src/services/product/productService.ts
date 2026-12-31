import type { PaginatedProductsResponse, ProductType } from "@/types";
import { apiRequest, type ApiRequestOptions } from "../apiClient";

export const getProducts = (
  page = 1,
  limit = 12,
  category?: string,
  search?: string
) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    category: category ?? "",
    search: search ?? "",
  });

  return apiRequest<PaginatedProductsResponse>(`/api/products?${params}`, {
    errorMessage: "Failed to fetch products",
  });
};

export const getProductById = (id: string, options: ApiRequestOptions = {}) =>
  apiRequest<ProductType>(`/api/products/${id}`, {
    errorMessage: "Failed to fetch product",
    ...options,
  });
