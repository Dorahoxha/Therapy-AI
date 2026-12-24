import { Platform } from "react-native";

// For a physical device, set EXPO_PUBLIC_API_BASE_URL to the PC's LAN address.
const defaultHost = Platform.OS === "android" ? "10.0.2.2" : "localhost";

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || `http://${defaultHost}:5000/api`
).replace(/\/+$/, "");
