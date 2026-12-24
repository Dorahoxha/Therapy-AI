import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import API from "api/axios";
import { getToken } from "utils/auth";
import { notificationEvents,  } from "utils/notificationEvents";


export default function NotificationButton({ navigateTo = "Notifications", compact = false }) {
  const navigation = useNavigation<any>();
  const [unread, setUnread] = useState(0);

  const fetchUnread = async () => {
    const token = await getToken();
    if (!token) return;

    const res = await API.get("/notifications/unread-count", {
      headers: { Authorization: `Bearer ${token}` },
    });

    setUnread(res.data.unread ?? 0);
  };

  useEffect(() => {
    fetchUnread();

    const unsubscribe = notificationEvents.subscribe(fetchUnread);
    return unsubscribe;
  }, []);

  return (
    <TouchableOpacity
      onPress={() => navigation.navigate(navigateTo)}
      style={[styles.wrapper, compact && styles.wrapperCompact]}
      activeOpacity={0.7}
    >
      <Ionicons name="notifications-outline" size={compact ? 20 : 30} color="#111" />

      {unread > 0 && (
        <View
          style={{
            position: "absolute",
            right: -6,
            top: -4,
            backgroundColor: "red",
            borderRadius: 10,
            minWidth: 18,
            height: 18,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 4,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 11, fontWeight: "bold" }}>
            {unread}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#fff", // 👈 ONLY the icon background
    justifyContent: "center",
    alignItems: "center",
    elevation: 3, // Android shadow
    shadowColor: "#000", // iOS shadow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  wrapperCompact: { width: 34, height: 34, borderRadius: 17 },
  badge: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "red",
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "bold",
  },
});
