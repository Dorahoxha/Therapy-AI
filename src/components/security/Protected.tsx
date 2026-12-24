import React, { useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { View, Text, ActivityIndicator } from "react-native";

type Role = "Admin" | "Patient" | "Psychologist";

type ProtectedProps = {
  roleRequired: Role;
  children: React.ReactNode;
};

export default function Protected({ roleRequired, children }: ProtectedProps) {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    let mounted = true;

    SecureStore.getItemAsync("userRole")
      .then((r) => {
        if (!mounted) return;
        setRole((r as Role) ?? null);
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <ActivityIndicator size="large" />;

  if (!role) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ fontSize: 16, color: "red" }}>❌ Not logged in</Text>
      </View>
    );
  }

  if (role !== roleRequired) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ fontSize: 18, color: "red" }}>
          ❌ Access Denied — {roleRequired} only
        </Text>
      </View>
    );
  }

  return <>{children}</>;
}
