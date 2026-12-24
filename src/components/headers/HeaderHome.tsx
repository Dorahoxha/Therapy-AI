import { StyleSheet, Text, View, Image } from "react-native";
import React from "react";
import { AppColors } from "styles/colors";
import { vs, s } from "react-native-size-matters";
import { IMAGES } from "constants/images-paths";

const HeaderHome = () => {
  return (
    <View style={styles.container}>
      <Image source={IMAGES.logo} style={styles.logo} />
      <Text>HeaderHome</Text>
    </View>
  );
};

export default HeaderHome;

const styles = StyleSheet.create({
  container: {
    backgroundColor: AppColors.black,
    paddingBottom: vs(10),
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    height: vs(40),
    width: s(40),
  },
});
