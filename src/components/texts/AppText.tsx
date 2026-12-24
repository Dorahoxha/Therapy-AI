import { StyleSheet, Text, TextProps, View, TextStyle } from "react-native";
import React from "react";
import { s } from "react-native-size-matters";
import { FC } from "react";
interface AppTextProps extends TextProps {
  children: React.ReactNode;
  style?: TextStyle | TextStyle[];
  variant?: "bold" | "medium";
}

const AppText: FC<AppTextProps> = ({
  children,
  style,
  variant = "medium",
  ...rest
}) => {
  return (
    <Text {...rest} style={[styles[variant], style]}>
      {children}
    </Text>
  );
};

export default AppText;

const styles = StyleSheet.create({
  bold: {
    fontSize: s(16),
    color: "#333333",
  },

  medium: {
    fontSize: s(18),
    color: "#333333",
  },
});
