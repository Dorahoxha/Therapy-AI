import {
  StyleSheet,
  TouchableOpacity,
  Text,
  ViewStyle,
  TextStyle,
  Falsy,
  GestureResponderEvent,
  RecursiveArray,
  RegisteredStyle,
} from "react-native";
import { s, vs } from "react-native-size-matters";
import React from "react";
import AppText from "components/texts/AppText";
import { AppColors } from "styles/colors";
import { FC } from "react";

interface AppButtonProps {
  onPress?: (event: GestureResponderEvent) => void;
  title: string;
  backgroundColor?: string;
  textColor?: string;
  style?: ViewStyle | ViewStyle[];
  styleTitle?: TextStyle | TextStyle[];
  disabled?: boolean;
}

const AppButton: FC<AppButtonProps> = ({
  onPress,
  title,
  backgroundColor = AppColors.black,
  textColor = AppColors.white,
  style,
  styleTitle,
  disabled = false,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.button,
        { backgroundColor: disabled ? AppColors.grey : backgroundColor },
        style,
      ]}
      disabled={disabled}
    >
      <AppText
        style={[
          styles.textTitle,
          { color: textColor },
          ...(Array.isArray(styleTitle) ? styleTitle : [styleTitle || {}]),
        ]}
        variant="bold"
      >
        {title}
      </AppText>
    </TouchableOpacity>
  );
};

export default AppButton;

const styles = StyleSheet.create({
  button: {
    width: "80%",
    height: vs(50),
    justifyContent: "center",
    alignItems: "center",
    borderRadius: s(20),
    alignSelf: "center",
  },
  textTitle: {
    fontSize: s(18),
  },
});
