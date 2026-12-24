import React, { FC, ReactNode } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
  ImageStyle,
} from "react-native";
import { AppColors } from "styles/colors";
import { s, vs } from "react-native-size-matters";

interface CardProps {
  children: ReactNode;
  style?: ViewStyle;
  width?: number;
  height?: number;
  imageStyle?: ImageStyle;
  onPress?: () => void;
}

const MainPageCard: FC<CardProps> = ({
  children,
  style,
  width = s(170),
  height = vs(170),
  onPress,
}) => {
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
      <View style={[styles.card, { width, height }, style]}>{children}</View>
    </TouchableOpacity>
  );
};

export default MainPageCard;

const styles = StyleSheet.create({
  card: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 20, // <-- match image radius
    overflow: "hidden",
    padding: 5,
    borderWidth: 2,
    borderColor: AppColors.borderColor,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    marginBottom: vs(7),
  },
});
