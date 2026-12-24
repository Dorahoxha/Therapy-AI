import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import API from "api/axios";
import { PatientHomeStackParams } from "navigation/types/navigation";

/**
 * Opens the chat with the patient's psychologist (a patient normally has one).
 * `fromOtherTab`: the caller is outside the Home stack (e.g. the Profile tab), so go through the Home tab.
 */
export function useOpenTherapistChat({ fromOtherTab = false } = {}) {
  const navigation = useNavigation<NativeStackNavigationProp<PatientHomeStackParams>>();
  const [opening, setOpening] = useState(false);

  const open = useCallback(async () => {
    if (opening) return;
    setOpening(true);
    try {
      const res = await API.get("/Chat/GetUserChatSessions");
      const session = Array.isArray(res.data) ? res.data[0] : null;
      if (!session) {
        Alert.alert("No psychologist yet", "Ask the clinic for a psychologist. Once one is assigned, you can chat here.", [
          { text: "Not now", style: "cancel" },
          {
            text: "Find a psychologist",
            onPress: () => (fromOtherTab ? (navigation as any).navigate("HomeStack", { screen: "FindPsychologist" }) : navigation.navigate("FindPsychologist" as any)),
          },
        ]);
        return;
      }
      const params = {
        chatSessionId: session.chatSessionId,
        partnerId: session.partnerId,
        partnerName: session.partnerName,
      };
      if (fromOtherTab) (navigation as any).navigate("HomeStack", { screen: "TherapistChat", params });
      else navigation.navigate("TherapistChat", params);
    } catch {
      Alert.alert("Couldn't open the chat", "Please check your connection and try again.");
    } finally {
      setOpening(false);
    }
  }, [navigation, opening, fromOtherTab]);

  return { open, opening };
}
