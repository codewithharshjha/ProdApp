import type { Order } from "@/types";
import { apiRequest } from "../apiClient";

export const getUserOrders = () =>
  apiRequest<Order[]>("/api/orders/me", {
    method: "GET",
    errorMessage: "Failed to fetch user orders",
  });
