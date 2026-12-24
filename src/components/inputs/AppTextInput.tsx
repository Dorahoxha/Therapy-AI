import { StyleSheet, Text, View, TextInput, TextStyle } from "react-native";
import React from "react";
import { s, vs } from "react-native-size-matters";
import { AppColors } from "styles/colors";
import { FC } from "react";
import { useScrollIntoView } from "components/inputs/ScrollIntoView";

interface AppTextInputProps {
  //123
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  style?: TextStyle;

  //For keyboard
  returnKeyType?: "done" | "go" | "next" | "send"; // add this
  onSubmitEditing?: () => void; // add this
  blurOnSubmit?: boolean; // important for Done key

  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoCorrect?: boolean;

  multiline?: boolean;
  textAlignVertical?: "top" | "center" | "bottom";
}

const AppTextInput: FC<AppTextInputProps> = ({
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  style,
  returnKeyType,
  onSubmitEditing,
  blurOnSubmit,
  multiline,
  textAlignVertical,
  autoCapitalize,
  autoCorrect,
}) => {
  const scrollIntoView = useScrollIntoView(); // lifts the field above the keyboard inside scrollable forms
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType}
      style={[styles.input, style]}
      returnKeyType={returnKeyType}
      onSubmitEditing={onSubmitEditing}
      blurOnSubmit={blurOnSubmit ?? true}
      multiline={multiline}
      onFocus={() => scrollIntoView?.()}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      textAlignVertical={textAlignVertical}
    />
  );
};
export default AppTextInput;

const styles = StyleSheet.create({
  input: {
    minHeight: vs(50),
    borderRadius: s(25),
    borderWidth: 1,
    borderColor: AppColors.borderColor,
    paddingHorizontal: s(15),
    fontSize: s(16),
    backgroundColor: AppColors.white,
    width: "100%",
    marginBottom: vs(10),
  },
});
