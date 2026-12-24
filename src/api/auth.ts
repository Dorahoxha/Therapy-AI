// // src/api/auth.js
// import API from "api/axios";
// import { RegisterDto } from "api/dto/RegisterDto";
// import { LoginDto } from "api/dto/LoginDto";
// import * as SecureStore from "expo-secure-store";

// export const registerUser = async (data: RegisterDto) => {
//   // Backend endpoint: AccountController.PostRegister  , need to fix the route name 
//   return await API.post("/Account/PostRegister", data);


// };


// export const loginUser = async (data: LoginDto) => {
//   return await API.post("/Account/PostLogin", data);
// };


// export const refreshToken = async (refreshToken: string , token: string) => {
//   return await API.post("/Account/generate-new-jwt-token", { refreshToken , token });
// };

// export const logoutUser = async () => {
//   const currentUserEmail = await SecureStore.getItemAsync("currentUserEmail");
//   if (currentUserEmail) {
//     await SecureStore.deleteItemAsync(`token_${currentUserEmail}`);
//     await SecureStore.deleteItemAsync(`refreshToken_${currentUserEmail}`);
//     await SecureStore.deleteItemAsync("currentUserEmail");
//   }

//   await API.get("/Account/logout");
// };

// src/api/auth.js
import API from "api/axios";
import * as SecureStore from "expo-secure-store";
import { RegisterDto } from "api/dto/RegisterDto";
import { LoginDto } from "api/dto/LoginDto";

export const registerUser = async (data: RegisterDto) => {
  return await API.post("Account/PostRegister", data);
};

export const loginUser = async (data: LoginDto) => {
  const res = await API.post("Account/PostLogin", data);


  const email = res.data.email;
  const userType = res.data.userType;  // Role from backend response
  if (!email) throw new Error("Email missing from API response");

  // sanitize email for key storage
  const safeKey = email.replace(/[^a-zA-Z0-9._-]/g, "_");

  await SecureStore.setItemAsync("currentUserEmail", safeKey);

  await SecureStore.setItemAsync("currentUserEmailReal", email);
  await SecureStore.setItemAsync(`token_${safeKey}`, res.data.token);
  await SecureStore.setItemAsync(`refreshToken_${safeKey}`, res.data.refreshToken);
  // SignalR/chat read the token from this one fixed key
  await SecureStore.setItemAsync("jwtToken", res.data.token);

   // store role , which will be used for creating dynamic layouts
  // before the role: the router must show "choose a new password" first, never the app
  if (res.data.mustChangePassword) await SecureStore.setItemAsync("mustChangePassword", "1");
  else await SecureStore.deleteItemAsync("mustChangePassword");
  await SecureStore.setItemAsync("userRole", userType);

  // Save token expiration time for silent refresh
  await SecureStore.setItemAsync("token_exp", res.data.expirationTime);

  return res.data;
};

/** Removes every piece of session data from the device. Safe to call when nobody is logged in. */
export const clearSession = async () => {
  const key = await SecureStore.getItemAsync("currentUserEmail");
  if (key) {
    await SecureStore.deleteItemAsync(`token_${key}`);
    await SecureStore.deleteItemAsync(`refreshToken_${key}`);
  }
  for (const k of ["currentUserEmail", "currentUserEmailReal", "userRole", "token_exp", "jwtToken", "mustChangePassword"]) {
    await SecureStore.deleteItemAsync(k);
  }
};

export const logoutUser = async () => {
  // Tell the server first (needs the token), but never let a network error block the logout.
  try {
    await API.get("Account/logout");
  } catch {}
  await clearSession();
};
