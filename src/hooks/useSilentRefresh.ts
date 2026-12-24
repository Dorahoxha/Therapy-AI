import { useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import { getTokenExpiry } from "../utils/jwt";
import { requestNewToken } from "../api/refreshToken";

export function useSilentRefresh() {
useEffect(() => {
  const interval = setInterval(async () => {
    const email = await SecureStore.getItemAsync("currentUserEmail");
    if (!email) {
  console.warn("⚠ Auth not ready — skipping request");
  return;
}

    const expString = await SecureStore.getItemAsync("token_exp"); // save this when login/refresh
    if (!expString) return;


    const exp = new Date(expString).getTime();
    const now = Date.now();
    const remaining = exp - now;

    // Refresh only if less than 30s left ⏳
    // real production apps might use AccessToken : Expiration_Minutes = 15-60 minutes , and // Refresh if less than 5 minutes left

    const REFRESH_THRESHOLD = 2 * 60 * 1000; // 2 minutes
    if (remaining < REFRESH_THRESHOLD) {
      console.log("🔄 Silent refresh trigger — token expiring soon");

      const newToken = await requestNewToken(email);

      if (newToken) console.log("🟢 Token silently refreshed");
      else console.log("❗Failed to refresh — user will logout soon");
    }

  }, 30000); // check every 15s instead of 30 — smoother
  return () => clearInterval(interval);
}, []);
}
