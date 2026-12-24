import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Dimensions,
  Alert,
  Pressable,
  TouchableOpacity,
  FlatList,
  Modal,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { CalendarList } from "react-native-calendars";
import * as SecureStore from "expo-secure-store";
import API from "api/axios";
import { AppColors } from "styles/colors";
import { s, vs } from "react-native-size-matters";
import Fontisto from "@expo/vector-icons/Fontisto";
import NavIconButton from "components/buttons/NavIconButton";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
// import { PsychologistStackParams } from "navigation/types/navigation";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ParamListBase } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
// interface Appointment {
//   id?: number;
//   date: string;
//   startTime?: string;
//   patientId?: number;
//   title?: string;
//   type: "therapy" | "exercise" | "video";
//   status: "Scheduled" | "Completed" | "Cancelled";
// }
type Appointment = {
  id: number;
  patientId: number;
  patientName : number
  startTime: string;
  endTime?: string;
  status: string;
  type?: string;
};

// type Props = NativeStackScreenProps<ParamListBase>;

export default function CalendarScreen() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [role, setRole] = useState<string | null>(null);
  // const navigation = useNavigation<Props["navigation"]>();
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();

  //Add state for the cancel modal
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelAppointmentId, setCancelAppointmentId] = useState<number | null>(
    null,
  );

  const today = new Date().toISOString().split("T")[0];
  const screenWidth = Dimensions.get("window").width;

  /* ---------------- LOAD ROLE ---------------- */
  useEffect(() => {
    SecureStore.getItemAsync("userRole").then(setRole);
  }, []);

  async function loadAppointments() {
    try {
      console.log("Role of the user:", role);

      const email = await SecureStore.getItemAsync("currentUserEmail");
      if (!email) throw new Error("No logged-in user");

      const token = await SecureStore.getItemAsync(`token_${email}`);
      if (!token) throw new Error("No token found");

      const endpoint =
        role === "Psychologist" || role === "Admin"
          ? "/appointment/GetPsychologistAppointments"
          : "/appointment/GetAppointments";

      const res = await API.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // ✅ DEFENSIVE NORMALIZATION
      if (!Array.isArray(res.data)) {
        console.warn("⚠ Unexpected appointments response:", res.data);
        setAppointments([]);
        return;
      }

      console.log("📅 Appointments received:", res.data);
      setAppointments(res.data);
    } catch (err: any) {
      console.log("❌ Load appointments failed", err);

      // UI-safe fallback
      setAppointments([]);

      Alert.alert("Error", "Unable to load appointments. Please try again.");
    }
  }

  useEffect(() => {
    if (role) loadAppointments();
  }, [role]);
  useFocusEffect(
    React.useCallback(() => {
      if (role) {
        console.log("🔄 Calendar focused → reloading appointments");
        loadAppointments();
      }
    }, [role]),
  );

  const getAppointmentDateString = (a: any) =>
    a.startTime ? a.startTime.split("T")[0] : a.date;
  const parseCalendarDate = (dateStr: string) => {
    // dateStr is "YYYY-MM-DD"
    const [year, month, day] = dateStr.split("-").map(Number);

    return new Date(year, month - 1, day);
  };

  /* ---------------- CALENDAR MARKING ---------------- */
  const markedDates: any = {};
  appointments.forEach((a) => {

    const dateString = getAppointmentDateString(a);
    if (!dateString) {
      console.warn("Skipping appointment with no date:", a);
      return;
    }

    if (!markedDates[dateString]) {
      markedDates[dateString] = { dots: [] };
    }

    const dots = markedDates[dateString].dots;
    // ✅ only one dot per type per day
    if (!dots.some((d: any) => d.key === a.type)) {
      dots.push({
        key: a.type ?? "default",
        color:
          a.type === "therapy"
            ? "orange"
            : a.type === "exercise"
              ? "green"
              : "blue",
      });
    }
  });

  markedDates[selectedDate || today] = {
    ...(markedDates[selectedDate || today] || {}),
    selected: true,
    selectedColor: "#0265c1",
  };

  /*--- Load Patient for the modal */

  /* ---------------- HELPERS ---------------- */
  const dayAppointments = appointments.filter((a) => {

    const dateString = getAppointmentDateString(a);
    return dateString === (selectedDate || today);
  });

  const getAuthHeaders = async () => {
    const email = await SecureStore.getItemAsync("currentUserEmail");
    if (!email) throw new Error("No user email");

    const token = await SecureStore.getItemAsync(`token_${email}`);
    if (!token) throw new Error("No token");

    return { Authorization: `Bearer ${token}` };
  };

  const toLocalISOString = (date: Date) => {
    const tzOffset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - tzOffset).toISOString().slice(0, 19); // remove Z + milliseconds
  };

  const isAdminView = role === "Psychologist" || role === "Admin";

  // help so if an appointment is completed or no-show then edit screen doesn't open
  const statusMap: Record<number, string> = {
  0: "Scheduled",
  1: "Completed",
  2: "Cancelled",
  3: "NoShow",
  4: "InProgress",
};

function getStatusLabel(a: any) {
  // if a.status is number
  if (typeof a.status === "number") return statusMap[a.status] ?? "Unknown";
  // if already string
  if (typeof a.status === "string") return a.status;
  return "Unknown";
}

// Since now we retrieve from the backend also the the cancelled one we need to filter them out of this 
const isTerminalStatus = (appointmentStatus: string) =>
  appointmentStatus === "Completed" || appointmentStatus === "NoShow" || appointmentStatus === "Cancelled";

const canEdit = (status: string) => status === "Scheduled";
const canCancel = (status: string) =>
  status === "Scheduled" || status === "InProgress"; 


function handleEdit(a: any) {
  const appointmentStatus = getStatusLabel(a);

  if (appointmentStatus !== "Scheduled") {
    // message per status
    const msg =
      appointmentStatus === "Completed"
        ? "This appointment is already completed and can’t be edited."
        : appointmentStatus === "NoShow"
        ? "This appointment was marked as no-show and can’t be edited."
        : appointmentStatus === "Cancelled"
        ? "This appointment was cancelled and can’t be edited."
        : appointmentStatus === "InProgress"
        ? "This appointment is in progress and can’t be edited."
        : "This appointment can’t be edited.";

    Alert.alert("Edit not available", msg);
    return;
  }

  navigation.navigate("CreateAppointment", {
    appointmentId: a.id,
    date: getAppointmentDateString(a),
  });
}

//cancel protection 
function handleCancel(a: any) {
  const status = getStatusLabel(a);

  if (status === "Completed" || status === "NoShow") {
    Alert.alert("Cancel not available", "This appointment can no longer be cancelled , because is either completed or marked as no show .");
    return;
  }

  openCancelModal(a.id);
}

  /* ---------------- ACTIONS , placed into the createappointment screen ---------------- */

  // Open cancel modal
  function openCancelModal(appointmentId: number) {
    setCancelAppointmentId(appointmentId);
    setCancelReason("");
    setShowCancelModal(true);
  }

  const confirmCancelAppointment = async () => {
    if (!cancelAppointmentId) return;

    if (!cancelReason.trim()) {
      Alert.alert("Reason required", "Please provide a cancellation reason.");
      return;
    }

    try {
      const headers = await getAuthHeaders();

      await API.delete(
        `/appointment/CancelAppointment/${cancelAppointmentId}`,
        {
          headers,
          data: { reason: cancelReason },
        },
      );

      Alert.alert("Cancelled", "Appointment cancelled successfully.");

      setShowCancelModal(false);
      setCancelAppointmentId(null);
      setCancelReason("");

      loadAppointments();
    } catch (err) {
      console.log("❌ Cancel failed", err);
      Alert.alert("Error", "Failed to cancel appointment.");
    }
  };

  /* ---------------- RENDER BELOW CONTAINER ---------------- */
  const renderBelowContainer = () => {
    /* ---------- PATIENT ---------- */
    if (!isAdminView) {
      return (
        <View>
          <Text style={styles.cardTitle}>
            {dayAppointments.length
              ? `Session (${dayAppointments[0].type ?? "therapy"})`
              : "Grafiku i Emocioneve"}
          </Text>

          {/* Container Below - card wrapper */}
          {/* <View
          style={[
            styles.containerBelow,
            { backgroundColor: isAppointmentDay ? "#dfb39e" : "#0265c1" },
          ]} */}

          <View style={styles.separator} />

          <Text style={styles.cardDate}>{selectedDate || today}</Text>

          <View style={styles.separator} />

          <Text style={styles.cardAdvice}>
            {dayAppointments.length
              ? "Keni një takim sot. Mos harroni ta përgatitni!"
              : "Ndiq ndjenjat e tua për të ndërtuar versionin më të mirë të vetes."}
          </Text>
        </View>
      );
    }

    /* ---------- PSYCHOLOGIST / ADMIN ---------- */
    return (
      <View>
        <Text style={styles.adminTitle}>
          Appointments for {selectedDate || today}
        </Text>

        {dayAppointments.length === 0 && (
          <Text style={styles.emptyText}>No appointments for this day</Text>
        )}

        {/* {dayAppointments.map((a) => (
          <View key={a.id} style={styles.appointmentRow}>
            <View style={styles.appointmentRow}>
              <View>
                <Text style={styles.timeText}>
                  {a.startTime
                    ? new Date(a.startTime).toLocaleTimeString()
                    : "—"}
                </Text>
                <Text style={styles.patientText}>Patient #{a.patientId}</Text>
              </View> */}

        {/* RIGHT SIDE ACTIONS
              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => {
                    navigation.navigate("CreateAppointment", {
                      appointmentId: a.id!, // 👈 THIS is the key
                      date: a.date, // optional, for display
                    });
                  }}
                >
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>

                <Pressable onPress={() => cancelAppointment(a.id!)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ))} */}

        {dayAppointments.map((a) => {
      const status = getStatusLabel(a);

      return (
        <Pressable
          key={a.id}
          style={styles.appointmentRow}
          onPress={() => {
            //  block opening details when terminal
            if (isTerminalStatus(status)) {
              Alert.alert(
                "Not available",
                status === "Cancelled"
                  ? "This appointment was cancelled."
                  : status === "Completed"
                  ? "This appointment is completed."
                  : "This appointment was marked as no-show."
              );
              return;
            }

            navigation.navigate("AppointmentDetails", { appointment: a });
          }}
        >
          {/* LEFT SIDE */}
          <View>
            <Text style={styles.timeText}>
              {a.startTime
                ? new Date(a.startTime).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "—"}
            </Text>

            <Text style={styles.patientText}>Patient Name: {a.patientName}</Text>

           
          </View>

          {/* RIGHT SIDE */}
          <View style={styles.actionsRow}>
            {status === "Cancelled" ? (
              <Text style={styles.cancelledLabel}>Cancelled</Text>
            ) : status === "Completed" ? (
              <Text style={styles.completedLabel}>Completed</Text>
            ) : status === "NoShow" ? (
              <Text style={styles.noShowLabel}>No-show</Text>
            ) : (
              <>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation(); //  important (don’t open details)
                    handleEdit(a);
                  }}
                >
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>

                <Pressable
                  onPress={(e) => {
                    e.stopPropagation(); // ✅ important
                    handleCancel(a);
                  }}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </>
            )}
          </View>
        </Pressable>
      );
    })}


        <Pressable
          style={styles.createButton}
          onPress={() => {
            navigation.navigate("CreateAppointment", {
              date: selectedDate || today,
            });
          }}
        >
          <Text style={styles.createButtonText}>➕ Create Appointment</Text>
        </Pressable>
      </View>
    );
  };

  /* ---------------- UI ---------------- */
  return (
    
    <View style={{ flex: 1, backgroundColor: AppColors.white }}>
      {/* HEADER */}
      <View style={styles.header}>
        <NavIconButton
          icon={Fontisto}
          name="close-a"
          size={22}
          color="#529baa"
        />
        <Text style={styles.headerTitle}>Kalendar</Text>
        <Pressable
          onPress={() => navigation.navigate("AppointmentList")}
          hitSlop={10}
        >
          <Text style={styles.listButton}>List</Text>
        </Pressable>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView>
        <CalendarList
          horizontal
          pagingEnabled
          calendarWidth={screenWidth}
          current={today}
          onDayPress={(day) => setSelectedDate(day.dateString)}
          markedDates={markedDates}
          markingType="multi-dot"
          pastScrollRange={3}
          futureScrollRange={3}
        />

        <View style={styles.containerBelow}>{renderBelowContainer()}</View>
      </ScrollView>
      {/* Modals */}
      <Modal
        visible={showCancelModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCancelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Cancel Appointment</Text>

            <TextInput
              placeholder="Enter cancellation reason..."
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              style={{
                borderWidth: 1,
                borderColor: "#ccc",
                borderRadius: 8,
                padding: 10,
                minHeight: 80,
                textAlignVertical: "top",
              }}
            />

            <Pressable onPress={confirmCancelAppointment}>
              <Text style={styles.confirmText}>Confirm Cancellation</Text>
            </Pressable>

            <Pressable onPress={() => setShowCancelModal(false)}>
              <Text style={styles.cancelModalText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: vs(60),
    paddingHorizontal: s(15),
  },
  headerTitle: {
    flex: 1, // ✅ THIS centers the title
    textAlign: "center",
    fontSize: s(20),
    fontFamily: "Poppins-Bold",
    color: "#529baa",
  },
  containerBelow: {
    marginTop: vs(30),
    marginBottom: vs(50),
    padding: s(20),
    backgroundColor: "#dfb39e",
    borderRadius: s(15),
    marginHorizontal: s(14),
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  separator: {
    height: 1,
    backgroundColor: "#8f8d8d",
    marginVertical: 6,
  },
  cardDate: {
    textAlign: "center",
    fontWeight: "bold",
  },
  cardAdvice: {
    textAlign: "center",
    fontStyle: "italic",
  },

  /* ADMIN */
  adminTitle: {
    fontWeight: "bold",
    marginBottom: 10,
  },
  appointmentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  // Actions row
  actionsRow: { flexDirection: "row", alignItems: "center", gap: 12 },

  editText: {
    color: "#0265c1",
    fontWeight: "bold",
  },
  timeText: { fontWeight: "bold" },
  patientText: { color: "grey" },
  cancelText: { color: "red", fontWeight: "bold" },
  emptyText: {
    textAlign: "center",
    color: "grey",
    fontStyle: "italic",
  },
  createButton: {
    marginTop: 15,
    alignItems: "center",
  },
  createButtonText: {
    fontWeight: "bold",
    color: "#0265c1",
  },

  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalBox: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    width: "80%",
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },

  confirmText: {
    color: "#0265c1",
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 15,
  },

  cancelModalText: {
    color: "red",
    textAlign: "center",
    marginTop: 10,
  },

  patientRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  patientName: {
    fontSize: 15,
    color: "#111827",
  },

  listButton: {
    fontSize: s(15), // ✅ header-appropriate size
    fontWeight: "600",
    color: "#0265c1",
  },
  statusText: {
  marginTop: 4,
  fontSize: 12,
  fontWeight: "600",
  color: "#6B7280", // neutral gray
},
cancelledLabel: {
  fontSize: 13,
  fontWeight: "600",
  color: "#DC2626", // red-600
},
completedLabel: {
  fontSize: 13,
  fontWeight: "600",
  color: "#16A34A", // green-600
},
noShowLabel: {
  fontSize: 13,
  fontWeight: "600",
  color: "#D97706", // amber-600
},

});
