import API from "api/axios";
import * as SecureStore from "expo-secure-store";

export type ChatGroupDto = {
  id: number;
  name: string;
  chatCount: number;
  unreadCount: number;
};


export const getChatGroups = async ():  Promise<ChatGroupDto[]>=> {
  const email = await SecureStore.getItemAsync("currentUserEmail");
  if (!email) throw new Error("No user");
  console.log("🌐 Axios baseURL:", API.defaults.baseURL);
console.log("🌐 Full URL:", `${API.defaults.baseURL}/chat/groups`);


  const token = await SecureStore.getItemAsync(`token_${email}`);
  if (!token) throw new Error("No token");

  const res = await API.get("/chat/groups", {
    headers: { Authorization: `Bearer ${token}` },
  });

  return res.data;
};
