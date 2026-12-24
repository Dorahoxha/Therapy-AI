import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { getTokens, saveTokens } from "./tokenStorage";
import { API_BASE_URL } from "../config/config";

// 🔒 refresh lock
let refreshPromise: Promise<string | null> | null = null;

export const requestNewToken = async (
  emailKey: string
): Promise<string | null> => {

  // prevent multiple refresh calls
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const realEmail = await SecureStore.getItemAsync("currentUserEmailReal");
      if (!realEmail) {
        console.log("❌ No real email stored");
        return null;
      }

      const { token, refreshToken } = await getTokens(emailKey);
      if (!token || !refreshToken) {
        console.log("❌ Missing tokens");
        return null;
      }

      console.log("🔄 Refreshing token…");

      // ✅ IMPORTANT: plain axios (NO interceptors)
      const res = await axios.post(
        `${API_BASE_URL}/Account/generate-new-jwt-token`,
        {
          token,
          refreshToken,
          email: realEmail,
        },
        { timeout: 20000 }
      );

      const data = res.data;

      await saveTokens(emailKey, data.token, data.refreshToken);
      await SecureStore.setItemAsync("token_exp", data.expirationTime);
      await SecureStore.setItemAsync("jwtToken", data.token);

      if (data.userType) {
        await SecureStore.setItemAsync("userRole", data.userType);
      }

      console.log("🟢 Refresh success");
      return data.token;

    } catch (e) {
      console.log("❌ REFRESH FAILED:", e);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};
