import { CardStyleInterpolators, createStackNavigator } from "@react-navigation/stack";
import { BRAND_GRADIENT } from "components/auth/BrandBackground";
import SignInScreen from "screens/auth/SignInScreen";
import SignUpScreen from "screens/auth/SignUpScreen";
import SplashScreen from "screens/patient/SplashScreen";

const Stack = createStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        // Fade between sign in / sign up instead of sliding a page over the other.
        cardStyleInterpolator: CardStyleInterpolators.forFadeFromCenter,
        // Brand colour behind the cards, so no white shows through while a screen fades in.
        cardStyle: { backgroundColor: BRAND_GRADIENT[0] },
      }}
    >
      {/* <Stack.Screen name="Splash" component={SplashScreen} /> */}
      <Stack.Screen
        name="SignInScreen"
        component={SignInScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="SignUpScreen"
        component={SignUpScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
