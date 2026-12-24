// navigation/tabs/AdminTabs.tsx
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import AdminHomeScreen from "screens/admin/AdminHomeScreen";
import AdminUsersScreen from "screens/admin/AdminUsersScreen";
import ProfileScreen from "screens/profile/ProfileScreen";
import { tabIcon, useTabScreenOptions } from "navigation/tabs/tabBar";

const Tab = createBottomTabNavigator();

/** Three tabs like the other roles: Home · Users · Profile (the patient AI chat is not an admin tool). */
export default function AdminTabs() {
  const tabOptions = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={tabOptions}>
      <Tab.Screen name="AdminHome" component={AdminHomeScreen} options={{ title: "Home", tabBarIcon: tabIcon("home", "home-outline") }} />
      <Tab.Screen name="AdminUsers" component={AdminUsersScreen} options={{ title: "Users", tabBarIcon: tabIcon("people", "people-outline") }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: "Profile", tabBarIcon: tabIcon("person", "person-outline") }} />
    </Tab.Navigator>
  );
}
