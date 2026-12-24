import React from "react";
import { TouchableOpacity, StyleSheet, ViewStyle } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  PatientHomeStackParams,
  PsychologistStackParams,
} from "navigation/types/navigation";

type AppStackParams = PsychologistStackParams | PatientHomeStackParams;
type AppRouteName = keyof AppStackParams;

type Props = {
  icon: React.ComponentType<any>;
  name: string;
  size?: number;
  color?: string;
  onPress?: () => void;
  navigateTo?: AppRouteName;
  style?: ViewStyle;
  borderColor?: string;
};

export default function NavIconButton({
  icon: Icon,
  name,
  size = 26,
  color = "white",
  onPress,
  borderColor,
  navigateTo,
  style,
}: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParams>>();

  const handlePress = () => {
    if (onPress) return onPress();
    if (navigateTo) navigation.navigate(navigateTo as never);
    else navigation.goBack();
  };

  return (
    <TouchableOpacity
      style={[styles.container, { borderColor: borderColor || "#fff" }, style]}
      onPress={handlePress}
    >
      <Icon name={name} size={size} color={color} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 8,
    borderRadius: 50,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
