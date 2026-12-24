import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { HomeStack } from "navigation/stacks/HomeStack";
import { ChatStack } from "navigation/stacks/ChatStack";
import ProfileScreen from "screens/profile/ProfileScreen";
import { tabIcon, useTabScreenOptions } from "navigation/tabs/tabBar";

const Tab = createBottomTabNavigator();

export default function PatientTabs() {
  const tabOptions = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={tabOptions}>
      {/* HOME + its stack of screens */}
      <Tab.Screen
        name="HomeStack"
        component={HomeStack}
        options={{ title: "Home", tabBarIcon: tabIcon("home", "home-outline") }}
      />

      {/* AI chat */}
      <Tab.Screen
        name="Chat"
        component={ChatStack}
        options={{ title: "Chat AI", tabBarIcon: tabIcon("chatbubbles", "chatbubbles-outline") }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "Profile", tabBarIcon: tabIcon("person", "person-outline") }}
      />
    </Tab.Navigator>
  );
}
