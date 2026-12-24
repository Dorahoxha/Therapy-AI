import { createStackNavigator } from "@react-navigation/stack";
import { AppColors } from "styles/colors";

import ChatScreen from "screens/chat/ChatScreen";
import ChatTherapistScreen from "screens/chat/ChatTherapistScreen";
import type { ChatStackParams } from "navigation/types/navigation";

const Stack = createStackNavigator<ChatStackParams>();
export function ChatStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: AppColors.background2 },
      }}
    >
      <Stack.Screen name="ChatInbox" component={ChatScreen} />
      <Stack.Screen name="TherapistChat" component={ChatTherapistScreen} />
    </Stack.Navigator>
  );
}
