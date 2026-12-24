import * as SecureStore from "expo-secure-store";
import { requestNewToken } from "../api/refreshToken";

// API requests and SignalR must share the same in-flight refresh operation.
export const refreshAccessToken = async (): Promise<string | null> => {
  const emailKey = await SecureStore.getItemAsync("currentUserEmail");
  if (!emailKey) return null;
  return requestNewToken(emailKey);
};
