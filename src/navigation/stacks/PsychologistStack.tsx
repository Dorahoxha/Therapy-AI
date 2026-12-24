import { createNativeStackNavigator } from "@react-navigation/native-stack";

import PsychHomeScreen from "screens/psychologist/PsychHomeScreen";
import PatientListScreen from "screens/psychologist/PatientListScreen";
import PatientDetailsScreen from "screens/psychologist/PatientDetailsScreen";
import SessionNotesScreen from "screens/psychologist/SessionNotesScreen";
import PatientDayPlansScreen from "screens/psychologist/PatientDayPlansScreen";
import PatientJournalScreen from "screens/psychologist/PatientJournalScreen";
import PsychologistProfileScreen from "screens/psychologist/PsychologistProfileScreen";
import ChangePasswordScreen from "screens/profile/ChangePasswordScreen";
import ChatTherapistScreen from "screens/chat/ChatTherapistScreen";
import { PsychologistStackParams } from "navigation/types/navigation";
// import NotificationsDebugScreen from "screens/psychologist/NotificationDebugScreen";
import { TouchableOpacity, View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import NotificationsScreen from "screens/psychologist/NotificationsScreen";
import AddNoteScreen from "screens/psychologist/AddNoteScreen";
import EditNoteScreen from "screens/psychologist/EditNoteScreen";
// import PsychologistAppointmentsScreen from "screens/psychologist/PsychologistAppointmentScreen";
import PsychCalendarScreen from "screens/psychologist/PsychCalendarScreen";
import AppointmentsListScreen from "screens/psychologist/AppointmentListScreen";
import AppointmentDetailsScreen from "screens/psychologist/AppointmentDetailsScreen";
import CreateAppointmentScreen from "screens/psychologist/CreateAppointmentScreen";
import ProfileScreen from "screens/profile/ProfileScreen";
import MoodTestTemplateEditorScreen from "screens/moodFeature/MoodTestTemplateEditorScreen";
import MoodHistoryScreen from "screens/moodFeature/MoodHistoryScreen";
import MoodTestResultScreen from "screens/moodFeature/MoodTestResultScreen";

// Mindfulness
import MindfulnessManageExercisesScreen from "screens/mindfulness/MindfulnessManageExercisesScreen";
import MindfulnessExerciseFormScreen from "screens/mindfulness/MindfulnessExerciseFormScreen";
import MindfulnessExerciseUploadScreen from "screens/mindfulness/MindfulnessExerciseUploadScreen";

const Stack = createNativeStackNavigator<PsychologistStackParams>();

/**
 * All psychologist screens. Used twice: in the Home tab (starts on the dashboard)
 * and in the Chat tab (starts on the patient conversations), so every screen is reachable from both.
 */
export default function PsychologistStack({ initialRouteName = "PsychHome" }: { initialRouteName?: keyof PsychologistStackParams }) {
  return (
    <Stack.Navigator initialRouteName={initialRouteName} screenOptions={{ headerShown: false }}>
      {/* <Stack.Screen name="PsychHome" component={PsychHomeScreen} /> */}
      <Stack.Screen
        name="PsychHome"
        component={PsychHomeScreen}
        options={{
          title: "Dashboard",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: "Notifications" }}
      />

      <Stack.Screen name="PatientList" component={PatientListScreen} />
      <Stack.Screen name="PatientDetails" component={PatientDetailsScreen} />
      <Stack.Screen name="SessionNotes" component={SessionNotesScreen} />
      <Stack.Screen name="PatientDayPlans" component={PatientDayPlansScreen} />
      <Stack.Screen name="PatientJournal" component={PatientJournalScreen} />
      <Stack.Screen name="PsychologistProfile" component={PsychologistProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen
        name="AddNote"
        component={AddNoteScreen}
        options={{ title: "Add Note" }}
      />
      <Stack.Screen
        name="AppointmentDetails"
        component={AppointmentDetailsScreen}
        options={{ title: "Appointment Details" }}
      />
      <Stack.Screen
        name="EditNote"
        component={EditNoteScreen}
        options={{ title: "Edit Note" }}
      />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "Profile" }}
      />

      <Stack.Screen name="AppointmentList" component={AppointmentsListScreen} />
      <Stack.Screen
        name="CreateAppointment"
        component={CreateAppointmentScreen}
        options={{ title: "Create Appointment" }}
      />

      <Stack.Screen name="TherapistChat" component={ChatTherapistScreen} />
      {/* <Stack.Screen
        name="NotificationsDebug"
        component={NotificationsDebugScreen}
      /> */}

      {/* <Stack.Screen
        name="AppointmentScreen"
        component={PsychologistAppointmentsScreen}
        options={{ title: "Notifications" }}
      /> */}
      <Stack.Screen
        name="Calendar"
        component={PsychCalendarScreen}
        options={{ title: "Calendar" }}
      />

        <Stack.Screen
        name="MoodTemplateEditor"
        component={MoodTestTemplateEditorScreen}
        options={{ title: "MoodTemplateEditor" }}
      />

         <Stack.Screen
        name="MoodTestResult"
        component={MoodTestResultScreen}
        options={{ title: "MoodTestResult" }}
      />

       <Stack.Screen
        name="MoodHistory"
        component={MoodHistoryScreen}
        options={{ title: "MoodHistory" }}
      />

         <Stack.Screen name="MindfulnessManageExercises" component={MindfulnessManageExercisesScreen} />
      <Stack.Screen name="MindfulnessExerciseForm" component={MindfulnessExerciseFormScreen} />
      <Stack.Screen name="MindfulnessExerciseUpload" component={MindfulnessExerciseUploadScreen} />
    </Stack.Navigator>
  );
}
