import * as SecureStore from "expo-secure-store";

export const getTokens = async (email: string) => {
  const key = email.replace(/[^a-zA-Z0-9._-]/g, "_");
  const token = await SecureStore.getItemAsync(`token_${key}`);
  const refreshToken = await SecureStore.getItemAsync(`refreshToken_${key}`);
  return { token, refreshToken };
};

export const saveTokens = async (email: string, token: string, refreshToken: string) => {
  const key = email.replace(/[^a-zA-Z0-9._-]/g, "_");
  await SecureStore.setItemAsync(`token_${key}`, token);
  await SecureStore.setItemAsync(`refreshToken_${key}`, refreshToken);
};

export const clearTokens = async (email: string) => {
  const key = email.replace(/[^a-zA-Z0-9._-]/g, "_");
  await SecureStore.deleteItemAsync(`token_${key}`);
  await SecureStore.deleteItemAsync(`refreshToken_${key}`);
  // await SecureStore.deleteItemAsync("currentUserEmail");
};
