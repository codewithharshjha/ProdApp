import { apiRequest } from "../apiClient";

export const syncUser = () =>
  apiRequest<unknown>("/api/users/sync", {
    method: "POST",
    errorMessage: "Failed to sync user",
  });
