// navigation/stacks/AdminStack.tsx
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AdminTabs from "navigation/tabs/AdminTabs";
import AddPsychologistScreen from "screens/admin/AddPsychologistScreen";
import AdminRequestsScreen from "screens/admin/AdminRequestsScreen";
import AdminActivityScreen from "screens/admin/AdminActivityScreen";
import ChangePasswordScreen from "screens/profile/ChangePasswordScreen";
import { AdminStackParamList } from "navigation/types/navigation";
import Protected from "components/security/Protected";
import MindfulnessManageExercisesScreen from "screens/mindfulness/MindfulnessManageExercisesScreen";
import MindfulnessExerciseFormScreen from "screens/mindfulness/MindfulnessExerciseFormScreen";
import MindfulnessExerciseUploadScreen from "screens/mindfulness/MindfulnessExerciseUploadScreen";

const Stack = createNativeStackNavigator<AdminStackParamList>();

/** Admin app: the tabs (Home · Users · Profile) plus the screens they open. Every screen checks the Admin role. */
export default function AdminStack() {
  return (
    <Stack.Navigator initialRouteName="AdminTabs" screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="AdminTabs"
        children={() => (
          <Protected roleRequired="Admin">
            <AdminTabs />
          </Protected>
        )}
      />

      <Stack.Screen
        name="AddPsychologist"
        children={(props) => (
          <Protected roleRequired="Admin">
            <AddPsychologistScreen {...props} />
          </Protected>
        )}
      />

      <Stack.Screen
        name="AdminRequests"
        children={(props) => (
          <Protected roleRequired="Admin">
            <AdminRequestsScreen {...props} />
          </Protected>
        )}
      />
      <Stack.Screen
        name="AdminActivity"
        children={(props) => (
          <Protected roleRequired="Admin">
            <AdminActivityScreen {...props} />
          </Protected>
        )}
      />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />

      {/* Mindfulness management: these screens read route params, so the props are passed through */}
      <Stack.Screen
        name="MindfulnessManageExercises"
        children={(props) => (
          <Protected roleRequired="Admin">
            <MindfulnessManageExercisesScreen {...props} />
          </Protected>
        )}
      />
      <Stack.Screen
        name="MindfulnessExerciseForm"
        children={(props) => (
          <Protected roleRequired="Admin">
            <MindfulnessExerciseFormScreen {...props} />
          </Protected>
        )}
      />
      <Stack.Screen
        name="MindfulnessExerciseUpload"
        children={(props) => (
          <Protected roleRequired="Admin">
            <MindfulnessExerciseUploadScreen {...props} />
          </Protected>
        )}
      />
    </Stack.Navigator>
  );
}
