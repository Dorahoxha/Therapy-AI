import {jwtDecode} from "jwt-decode";

export function getTokenExpiry(token: string): number | null {
  try {
    const decoded: any = jwtDecode(token);
    return decoded.exp * 1000; // convert to milliseconds
  } catch {
    return null;
  }
}
