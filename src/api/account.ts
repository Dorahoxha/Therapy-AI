import API from "api/axios";
import * as SecureStore from "expo-secure-store";

/** Set at sign-in when the server says the user must choose a new password (temporary password). */
export const MUST_CHANGE_KEY = "mustChangePassword";

export const changePassword = (currentPassword: string, newPassword: string) =>
  API.post("/Account/change-password", { currentPassword, newPassword });

export const clearMustChangePassword = () => SecureStore.deleteItemAsync(MUST_CHANGE_KEY);

export const accountError = (e: any, fallback = "Please check your connection and try again.") =>
  typeof e?.response?.data === "string" && e.response.data ? e.response.data : fallback;
