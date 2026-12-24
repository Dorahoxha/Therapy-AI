import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React from "react";
import { s, vs } from "react-native-size-matters";
import Entypo from "@expo/vector-icons/Entypo";
import { AppColors } from "styles/colors";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "constants/types";
import HomeScreen from "screens/patient/HomeScreen";

type RoutineScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  "MainAppBottomApps"
>;

const BackButton = () => {
  const navigation = useNavigation<RoutineScreenNavigationProp>();
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => navigation.navigate("HomeScreen")}
    >
      <Entypo name="arrow-long-left" size={29} color={AppColors.white} />
    </TouchableOpacity>
  );
};

export default BackButton;

const styles = StyleSheet.create({
  container: {
    height: vs(30),
    width: s(35),
    backgroundColor: AppColors.background2,
    borderColor: AppColors.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    marginLeft: s(10),
  },
});
