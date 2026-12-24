import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import PsychologistStack from "navigation/stacks/PsychologistStack";
import ProfileScreen from "screens/profile/ProfileScreen";
import { tabIcon, useTabScreenOptions } from "navigation/tabs/tabBar";

const Tab = createBottomTabNavigator();

// The Chat tab is the same stack, opened on the patient conversations
const PsychologistChatStack = () => <PsychologistStack initialRouteName="PatientList" />;

/** Same three tabs as the patient app: Home · Chat · Profile. */
export default function PsychologistTabs() {
  const tabOptions = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={tabOptions}>
      <Tab.Screen
        name="PsychHomeStack"
        component={PsychologistStack}
        options={{ title: "Home", tabBarIcon: tabIcon("home", "home-outline") }}
      />

      <Tab.Screen
        name="PsychChat"
        component={PsychologistChatStack}
        options={{ title: "Chat", tabBarIcon: tabIcon("chatbubbles", "chatbubbles-outline") }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "Profile", tabBarIcon: tabIcon("person", "person-outline") }}
      />
    </Tab.Navigator>
  );
}
