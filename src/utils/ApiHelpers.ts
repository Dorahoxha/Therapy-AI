import { refreshAccessToken } from "./authRefresh";
import API from "api/axios";

export const callProtectedEndpoint = async (endpoint: string) => {
  try {
    const response = await API.get(endpoint);
    return response.data;
  } catch (err: any) {
    if (err.response?.status === 401) {
      console.log("[Interceptor] Access token expired. Refreshing...");
      const newToken = await refreshAccessToken();
      if (newToken) {
        API.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
        const retry = await API.get(endpoint);
        return retry.data;
      }
    }
    throw err;
  }
};