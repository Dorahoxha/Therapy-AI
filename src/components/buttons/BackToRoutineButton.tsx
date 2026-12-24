import React from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Fontisto from "@expo/vector-icons/Fontisto";
import { AppColors } from "styles/colors";
import {
  PatientHomeStackParams,
  PsychologistStackParams,
} from "navigation/types/navigation";

const BackToRoutineButton = () => {
  const navigation =
    useNavigation<
      NativeStackNavigationProp<
        PsychologistStackParams & PatientHomeStackParams
      >
    >();

  return (
    <TouchableOpacity
      onPress={() => navigation.goBack()}
      style={styles.container}
    >
      <Fontisto name="close-a" size={24} color="white" />
    </TouchableOpacity>
  );
};

export default BackToRoutineButton;

const styles = StyleSheet.create({
  container: {
    padding: 8,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: AppColors.background2,
  },
});
