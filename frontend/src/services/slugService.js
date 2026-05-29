import { apiClient } from "./apiClient";

export const slugService = {
  async check(type, slug, excludeId = null) {
    const params = { type, slug };
    if (excludeId) params.excludeId = excludeId;
    const response = await apiClient.get("/api/slug/check", { params });
    return response.data;
  },
};
