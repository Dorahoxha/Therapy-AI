import React, { useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import AuthStack from "navigation/AuthStack";
import AdminStack from "navigation/stacks/AdminStack";
import PatientTabs from "navigation/tabs/PatientTabs";
import PsychologistTabs from "navigation/tabs/PsychologistTabs";
import SplashScreen from "screens/patient/SplashScreen";
import ChangePasswordScreen from "screens/profile/ChangePasswordScreen";

const TempStack = createNativeStackNavigator();

export default function AppRouter() {
  const [role, setRole] = useState<string | null>(null);
  // signed in with a temporary password: only "choose a new password" is shown
  const [mustChange, setMustChange] = useState(false);
  const [loadingRole, setLoadingRole] = useState(true);
  const [showSplash, setShowSplash] = useState(true);

  // -----------------------------
  // LOAD USER ROLE
  // -----------------------------
  async function loadRole() {
    const r = await SecureStore.getItemAsync("userRole");
    setRole(r);
    setMustChange((await SecureStore.getItemAsync("mustChangePassword")) === "1");
    setLoadingRole(false);
  }

  useEffect(() => {
    loadRole();
    const interval = setInterval(loadRole, 500);
    return () => clearInterval(interval);
  }, []);

  // -----------------------------
  // AUTO-HIDE SPLASH
  // -----------------------------
  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 10000);
    return () => clearTimeout(t);
  }, []);

  // -----------------------------
  // ROOT RENDER
  // -----------------------------
  return (
    <SafeAreaProvider>
      {showSplash ? (
        <TempStack.Navigator screenOptions={{ headerShown: false }}>
          <TempStack.Screen
            name="Splash"
            children={() => (
              <SplashScreen endSplash={() => setShowSplash(false)} />
            )}
          />
        </TempStack.Navigator>
      ) : loadingRole ? (
        <SplashScreen endSplash={() => setShowSplash(false)} />
      ) : !role ? (
        <AuthStack />
      ) : mustChange ? (
        <ChangePasswordScreen forced />
      ) : role === "Admin" ? (
        <AdminStack />
      ) : role === "Patient" ? (
        <PatientTabs />
      ) : role === "Psychologist" ? (
        <PsychologistTabs />
      ) : (
        <AuthStack />
      )}
    </SafeAreaProvider>
  );
}
