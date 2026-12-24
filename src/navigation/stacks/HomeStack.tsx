import { createNativeStackNavigator } from "@react-navigation/native-stack";

import HomeScreen from "screens/patient/HomeScreen";
import PatientCalendarScreen from "screens/patient/PatientCalendarScreen";
import RoutineScreen from "screens/patient/RoutineScreen";
import PlanDayScreen from "screens/patient/PlanDayScreen";
import ChatScreen from "screens/chat/ChatScreen";
import ChatTherapistScreen from "screens/chat/ChatTherapistScreen";
import NotificationsScreen from "screens/psychologist/NotificationsScreen";

//Maybe even remove them , depending
import PatientAppointmentsScreen from "screens/patient/PatientAppointmentsScreen";
import PatientAppointmentDetailsScreen from "screens/patient/PatientAppointmentDetailsScreen";
import JournalScreen from "screens/journal/JournalScreen";
import JournalEntryScreen from "screens/journal/JournalEntryScreen";
import FindPsychologistScreen from "screens/patient/FindPsychologistScreen";
import ChangePasswordScreen from "screens/profile/ChangePasswordScreen";
import { PatientHomeStackParams } from "navigation/types/navigation";
import MoodTestScreen from "screens/moodFeature/MoodTestScreen";
import MoodTestResultScreen from "screens/moodFeature/MoodTestResultScreen"
import MoodHistoryScreen from "screens/moodFeature/MoodHistoryScreen";
import CrisisHelpScreen from "screens/patient/CrisisHelpScreen";
import MindfulnessExercisesScreen from "screens/mindfulness/MindfulnessExercisesScreen";
import MindfulnessExerciseDetailsScreen from "screens/mindfulness/MindfulnessExerciseDetailsScreen";
import MindfulnessMySessionScreen from "screens/mindfulness/MindfulnessMySessionScreen";
import MindfulnessProgressScreen from "screens/mindfulness/MindfulnessProgressScreen";



const Stack = createNativeStackNavigator<PatientHomeStackParams>();
export function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />

      <Stack.Screen name="Calendar" component={PatientCalendarScreen} />
      <Stack.Screen name="Routine" component={RoutineScreen} />
      <Stack.Screen name="Exercises" component={MindfulnessExercisesScreen} />
      <Stack.Screen name="MindfulnessExercises" component={MindfulnessExercisesScreen} />
      <Stack.Screen name="MindfulnessExerciseDetails" component={MindfulnessExerciseDetailsScreen} />
      <Stack.Screen name="MindfulnessMySessions" component={MindfulnessMySessionScreen} />
      <Stack.Screen name="MindfulnessProgress" component={MindfulnessProgressScreen} />
      <Stack.Screen name="PlanDay" component={PlanDayScreen} />
      <Stack.Screen name="MoodTest" component={MoodTestScreen} />
      <Stack.Screen name="MoodTestResult" component={MoodTestResultScreen} />
      <Stack.Screen name="MoodHistory" component={MoodHistoryScreen} />
      <Stack.Screen name="CrisisHelp" component={CrisisHelpScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="TherapistChat" component={ChatTherapistScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      {/* Patients only see their own sessions. Creating and editing appointments is the psychologist's job. */}
      <Stack.Screen name="AppointmentList" component={PatientAppointmentsScreen} />
      <Stack.Screen name="PatientAppointmentDetails" component={PatientAppointmentDetailsScreen} />
      <Stack.Screen name="Journal" component={JournalScreen} />
      <Stack.Screen name="JournalEntry" component={JournalEntryScreen} />
      <Stack.Screen name="FindPsychologist" component={FindPsychologistScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  );
}
