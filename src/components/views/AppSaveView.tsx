import React, { ReactNode, FC } from "react";
import {
  Platform,
  StyleSheet,
  View,
  StatusBar,
  ViewStyle,
  Pressable,
  Text,
} from "react-native";
import { SafeAreaView,Edge } from "react-native-safe-area-context";
import { AppColors } from "styles/colors";
import { IS_Android } from "constants/constants";

interface AppSaveViewProps {
  children: ReactNode;
  title?: string;
  style?: ViewStyle;
  noPadding?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
  edges?: Edge[]; 
  safeAreaStyle?: ViewStyle;
}

const AppSaveView: FC<AppSaveViewProps> = ({
  children,
  title,
  style,
  noPadding,
  onSave,
  onCancel,
  edges = ["top", "left", "right"], 
  safeAreaStyle
  
}) => {
  return (
    <SafeAreaView  edges={edges} style={[styles.safeArea , safeAreaStyle]}  >
      {/* HEADER */}
      {(title || onSave || onCancel) && (
        <View style={styles.header}>
          {onCancel && (
            <Pressable onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          )}

          {title && <Text style={styles.title}>{title}</Text>}

          {onSave && (
            <Pressable onPress={onSave}>
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* CONTENT */}
      <View style={[styles.container,!noPadding && {padding:16}, style]}>{children}</View>
    </SafeAreaView>
  );
};

export default AppSaveView;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    // backgroundColor: "transparent",
    backgroundColor: AppColors.background2,
    // backgroundColor: "transparent",
    //   return (
    // <View style={{ flex: 1, backgroundColor: AppColors.background2 }}>
    // paddingTop: IS_Android ? StatusBar.currentHeight || 0 : 0,
  },

  container: {
    flex: 1,
    // padding is added in the component (16 unless noPadding); a padding here would make noPadding do nothing
    // backgroundColor: AppColors.white,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    // paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    marginRight: 10,
    // borderBottomColor: "#ddd",
  },

  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000", // black
  },

  saveText: {
    // color: "#0265c1",
    color: "#000", // black
    fontSize: 16,
    fontWeight: "600",
  },

  cancelText: {
    // color: "#888",
    color: "#000", // black
    fontSize: 18,
  },
});
