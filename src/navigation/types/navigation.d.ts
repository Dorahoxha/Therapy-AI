import { AppointmentsListScreen } from 'screens/psychologist/AppointmentListScreen';
import { SessionNotesScreen } from 'screens/psychologist/SessionNotesScreen';


export type AuthStackParamList = {
  SignInScreen: undefined;
  SignUpScreen: undefined;
  Splash: undefined;

};

export type AdminStackParamList = {
  AdminTabs: undefined;
  AddPsychologist: undefined;
  AdminRequests: undefined;
  AdminActivity: undefined;
  ChangePassword: undefined;

  // Mindfulness management (admin publishes exercises)
  MindfulnessManageExercises: { isAdmin?: boolean; waitingOnly?: boolean } | undefined;
  MindfulnessExerciseForm: { mode?: "create" | "edit"; exercise?: any } | undefined;
  MindfulnessExerciseUpload: { exerciseId: number; title?: string } | undefined;
};

export type ChatStackParams = {
  ChatInbox: undefined;
  TherapistChat: {
    chatSessionId: number;
    partnerId: number;
    partnerName: string;
  };
};

export type AdminTabsParams = {
  AdminHome: undefined;
  Chat: undefined;
  Profile: undefined;
};

// This is shared between patients and psychologists
export type SharedTherapistChatParams = {
  TherapistChat: { chatSessionId: number };
};



// Patients - Guardianet e burgjeve

export type PatientHomeStackParams = SharedCalendarRoutes & {
  Home: undefined;
  Calendar: undefined;
  Routine: undefined;
  PlanDay: undefined;
  Chat: undefined;
  // TherapistChat: undefined;
  TherapistChat: { chatSessionId: number , partnerId: number , partnerName: string  };
  Notifications : undefined;
  MoodTest:undefined;
  MoodTestResult: {resultId : number};
  MoodHistory:undefined;
  CrisisHelp: undefined;
  PatientAppointmentDetails: { appointmentId: number };
  Journal: undefined;
  FindPsychologist: undefined;
  ChangePassword: undefined;
  JournalEntry: { id?: number; prompt?: string };
  //Minfulness
  Exercises: undefined;
  MindfulnessExercises:undefined;
  MindfulnessExerciseDetails: { id: number };
  MindfulnessMySessions :undefined;
  MindfulnessProgress :undefined;
};

export type SharedCalendarRoutes = {
  AppointmentList: undefined;
  CreateAppointment: {
    date?: string;
    appointmentId?: number;
  };
  AppointmentDetails: {
    appointment: AppointmentItem;
  };

  MoodTemplateEditor: undefined;
};


export type PatientTabsParams = {
  HomeStack: NavigatorScreenParams<PatientHomeStackParams>;
  Chat: NavigatorScreenParams<ChatStackParams>;
  Profile: undefined;
};

// for appointment <> notes linkage
export type AppointmentItem = {
  id: number;
  patientId: number;
  patientName?: string;
  startTime: string;
  endTime?: string;
  // status: string;
  status:number
  cancellationReason?: string;
  type?: string;  
};



// Psychologist - Psikologet e burgjeve

export type PsychologistStackParams = SharedCalendarRoutes & {
  PsychHome: undefined;
  Profile: undefined;
  PatientList: undefined;
  // PatientDetails: { patientId: number };// Need to make this a object so patientList can transfer information to details 
  PatientDetails: {
    patientId: number;
    patient?: {
      patientId: number;
      patientUserId: number;
      patientName: string;
      avatarColor?: string;
      patientAvatarUrl?: string | null;
      chatSessionId?: number;
    };
  };
  SessionNotes: { patientId: number; patientName?: string };
  PatientDayPlans: { patientId: number; patientName?: string };
  PatientJournal: { patientId: number; patientName?: string };
  PsychologistProfile: undefined;
  ChangePassword: undefined;
  AddNote: {
    patientId: number;
    appointmentId?: number; // without it the note is a general note about the patient
    patientName?: string;
  };

  EditNote: {
    noteId: number;
    patientId: number;
    appointmentId?: number | null;
  };
  TherapistChat: { chatSessionId: number; partnerId: number; partnerName: string };
  // NotificationsDebug: undefined;
  Notifications: undefined;
  // AppointmentScreen: undefined;
  Calendar: undefined;
  MoodHistory: { patientId: number; patientName?: string };
  MoodTestResult: { resultId: number; patientId?: number; patientName?: string };

  // Mindfulness management
    MindfulnessManageExercises :undefined;
  MindfulnessExerciseForm :undefined;
  MindfulnessExerciseUpload :undefined;

};



export type PsychologistTabsParams = {
  PsychHomeStack: undefined;
  ChatStack :NavigatorScreenParams<ChatStackParams>
  Profile: undefined;
};


