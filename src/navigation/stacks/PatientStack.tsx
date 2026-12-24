import { createStackNavigator } from "@react-navigation/stack";
import AppSaveView from "components/views/AppSaveView";

import HomeScreen from "screens/patient/HomeScreen";
import RoutineScreen from "screens/patient/RoutineScreen";
import ExercisesScreen from "screens/patient/ExercisesScreen";
import ChatScreen from "screens/chat/ChatScreen";
import PlanDayScreen from "screens/patient/PlanDayScreen";
import ChatTherapistScreen from "screens/chat/ChatTherapistScreen";
import PatientCalendarScreen from "screens/patient/PatientCalendarScreen";
import MoodTestScreen from "screens/moodFeature/MoodTestScreen";
import MoodTestResultScreen from "screens/moodFeature/MoodTestResultScreen";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { PatientHomeStackParams } from "navigation/types/navigation";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import NotificationsScreen from "screens/psychologist/NotificationsScreen";
import SessionNotesScreen from "screens/psychologist/SessionNotesScreen";
import AppointmentsListScreen from "screens/psychologist/AppointmentListScreen";
import CreateAppointmentScreen from "screens/psychologist/CreateAppointmentScreen";
import { AppColors } from "styles/colors";

import  MindfulnessExerciseDetailsScreen from "screens/mindfulness/MindfulnessExerciseDetailsScreen";
import MindfulnessExercisesScreen from "screens/mindfulness/MindfulnessExercisesScreen";
import MindfulnessMySessionScreen from "screens/mindfulness/MindfulnessMySessionScreen";
import MindfulnessProgressScreen from "screens/mindfulness/MindfulnessProgressScreen";



const Stack = createStackNavigator<PatientHomeStackParams>();

export default function PatientStack() {
  return (
    <Stack.Navigator
    screenOptions={{ headerShown: false ,
      cardStyle : {backgroundColor : AppColors.background}
    }}>


      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />

      <Stack.Screen name="Routine" component = {RoutineScreen} />
      <Stack.Screen name="Exercises" component = {ExercisesScreen}/>
      <Stack.Screen name="MindfulnessExercises" component={MindfulnessExercisesScreen} />
      <Stack.Screen name="MindfulnessExerciseDetails" component={MindfulnessExerciseDetailsScreen} />
      <Stack.Screen name="MindfulnessMySessions" component={MindfulnessMySessionScreen} />
      <Stack.Screen name="MindfulnessProgress" component={MindfulnessProgressScreen} />
      <Stack.Screen name="Chat" component = {ChatScreen} />


      <Stack.Screen name="TherapistChat" component={ChatTherapistScreen} />
      <Stack.Screen name="Calendar" component={PatientCalendarScreen} />


      <Stack.Screen name="PlanDay" component = {PlanDayScreen} />
      <Stack.Screen name="MoodTest" component = {MoodTestScreen} />
      <Stack.Screen name="MoodTestResult" component = {MoodTestResultScreen} />


      <Stack.Screen name="AppointmentList" component={AppointmentsListScreen} />
      <Stack.Screen
        name="CreateAppointment"
        component={CreateAppointmentScreen}
        options={{ title: "Create Appointment" }}
      />
    </Stack.Navigator>
  );
}
