import * as SecureStore from "expo-secure-store";
import { decode as atob } from "base-64";

export function decodeJwt(token: string) {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");

    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    return JSON.parse(json);
  } catch (err) {
    console.log("❌ Failed to decode JWT:", err);
    return null;
  }
}

// Get userId ("sub") from JWT stored in SecureStore
export async function getLoggedInUserId(): Promise<number | null> {
  const token = await SecureStore.getItemAsync("jwtToken");
  if (!token) return null;

  const payload = decodeJwt(token);
  if (!payload?.sub) return null;

  return Number(payload.sub);
}

// Also expose a token getter in one place
export async function getToken() {
  const realEmail = await SecureStore.getItemAsync("currentUserEmailReal");
  if (!realEmail) return null;

  const safeEmailKey = realEmail.replace(/[^a-zA-Z0-9._-]/g, "_");
  const token = await SecureStore.getItemAsync(`token_${safeEmailKey}`);

  return token;
}



export function isJwtExpired(token: string): boolean {
  try {
    const payload = decodeJwt(token);
    if (!payload?.exp) return true;

    const expMs = payload.exp * 1000;  // convert to ms
    return Date.now() > expMs;
  } catch {
    return true;
  }
}
