import axios from "axios";
import * as SecureStore from "expo-secure-store"; 
import { requestNewToken } from "./refreshToken";
import { getTokens, clearTokens } from "./tokenStorage";
import { API_BASE_URL } from "../config/config";
// import * as SecureStore from "expo-secure-store";

const API = axios.create({
  baseURL : API_BASE_URL,
  timeout: 20000
  
});


// === REQUEST INTERCEPTOR ===

// axios.ts
API.interceptors.request.use(async (config) => {
  const emailKey = await SecureStore.getItemAsync("currentUserEmail");
  if (!emailKey) {
    console.warn("No currentUserEmail found. Skipping Authorization header.");
    return config;
  }

  const token = await SecureStore.getItemAsync(`token_${emailKey}`);
  if (token) config.headers.Authorization = `Bearer ${token}`;

  return config;
});


API.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    if (!original || original._retry) return Promise.reject(error);

    // Make sure we detect 401 correctly
    if (error.response && error.response.status === 401) {
      original._retry = true;

      const email = await SecureStore.getItemAsync("currentUserEmail");
      if (!email) {
        console.log("⚠ No email found — cannot refresh.");
        return Promise.reject(error);
      }

      console.log("🔄 401 detected → trying refresh for:", email);

      const newToken = await requestNewToken(email);

      if (newToken) {
        console.log("✅ Refresh successful → retrying request.");

        original.headers.Authorization = `Bearer ${newToken}`;
        return API.request(original);
      }

      // await clearTokens(email); , maybe uncomment try for debugging for presenceprovider 
console.log("🔴 Refresh failed (network/backend). Keeping user logged in for now.");
      return Promise.reject(error);
    }

    console.log("API request failed", {
      method: error.config?.method?.toUpperCase(),
      path: error.config?.url?.split("?")[0],
      status: error.response?.status ?? "network error",
    });
    return Promise.reject(error);
  }
);


export default API;
