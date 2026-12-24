import React, { ReactNode } from "react";
import { Image, ImageSourcePropType, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { vs } from "react-native-size-matters";
import { colors, radius } from "styles/theme";

type Props = {
  /** Photo tile. Leave out and pass children for a custom tile (e.g. an SVG logo). */
  source?: ImageSourcePropType;
  children?: ReactNode;
  height?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Big tappable navigation tile used on the home screens. Fills the width its parent gives it. */
export default function ImageTile({ source, children, height = vs(150), onPress, style }: Props) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={[styles.tile, { height }, style]}>
      {source ? <Image source={source} style={styles.image} resizeMode="cover" /> : <View style={styles.custom}>{children}</View>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.lg + 4,
    overflow: "hidden",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
  image: { width: "100%", height: "100%" },
  custom: { flex: 1, justifyContent: "center", alignItems: "center", padding: 10 },
});
