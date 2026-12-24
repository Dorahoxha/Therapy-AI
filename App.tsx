import { View, Image, TouchableOpacity, StyleSheet } from "react-native";
import { LogBox } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
// import AppText from "./src/components/texts/AppText";
// import { AppColors } from "./src/styles/colors";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";

// import SplashScreen from "./src/screens/home/SplashScreen";
// import SignInScreen from "./src/screens/auth/SignInScreen";
// import SignUpScreen from "./src/screens/auth/SignUpScreen";
import { createStackNavigator } from "@react-navigation/stack";
import { PresenceProvider } from "context/PresenceContext";
// import AppSaveView from "./src/components/views/AppSaveView";
// import AppTextInput from "./src/components/inputs/AppTextInput";
// import AppButton from "./src/components/buttons/AppButton";
// import AuthStack from "./src/navigation/AuthStack";
// import MainAppStack from "./src/navigation/MainAppStack";
// import  { showMessage } from "react-native-flash-message";

import AppRouter from "./src/navigation/AppRouter";

// import { useSilentRefresh } from "./src/hooks/useSilentRefresh";

//Removed AppSaveView , now all will be on the MainAppStack , which will decide which screen have AppSaveView or not
// export default function App() {
//   useSilentRefresh(); // 🔥 Always watching for expiration
//   return (
//     <PresenceProvider>
//       <NavigationContainer>
//         {/* <AppSaveView style={styles.container}> */}
//         {/* <AuthStack />  , know done to a global stack navigator in place of the auth because we need the bottom tabs*/}

//         {/*Test in place of MainStack should be AppRouter*/}
//         {/* <MainAppStack></MainAppStack> */}
//         <AppRouter></AppRouter>
//         {/* </AppSaveView> */}
//       </NavigationContainer>
//     </PresenceProvider>
//   );
// }

// this is for demo
// const DEMO_MODE = true;
// if (__DEV__ && DEMO_MODE) {
//   LogBox.ignoreAllLogs(true); // hides ALL yellow boxes
// }

export default function App() {
  return (
    <PresenceProvider>
      <Root />
    </PresenceProvider>
  );
}

function Root() {
  // useSilentRefresh(); // 🔥 now lives INSIDE but doesn't recreate PresenceProvider

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <AppRouter />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  logoContainer: {
    width: 120,
    height: 120,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white", // <- Add this
    borderRadius: 10, // <- optional, makes rounded corners
    padding: 5, // <- optional, space around the image
    shadowColor: "#000", // <- optional, adds shadow on iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5, // <- adds shadow on Android
  },
  logo: {
    width: 80,
    height: 80,
  },

  bubble: {
    position: "absolute",
    borderRadius: 100, // Make it a circle
    opacity: 0.2, // Subtle effect
  },
  oval: {
    position: "absolute",
    width: 200, // width of the oval
    height: 100, // height makes it an ellipse
    borderRadius: 100, // make sure radius is half of height or more
    opacity: 0.3, // subtle pastel effect
  },
  chatIcon: {
    position: "absolute",
    top: 40,
    right: 20,
    width: 50,
    height: 50,
  },
  chatImage: {
    width: "100%",
    height: "100%",
  },

  // container: {
  //   flex: 1,
  // },
  // container for after the apptextinput example
});
