import React, { useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { vs } from "react-native-size-matters";
import AuthLayout from "components/auth/AuthLayout";
import AppTextInput from "components/inputs/AppTextInput";
import AppButton from "components/buttons/AppButton";
import { AuthStackParamList } from "navigation/types/navigation";
import { loginUser } from "api/auth";
import { colors } from "styles/theme";

type SignInNav = StackNavigationProp<AuthStackParamList, "SignInScreen">;

const SignInScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigation = useNavigation<SignInNav>();

  const handleLogin = async () => {
    if (submitting) return;
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      // loginUser stores the session; the app router switches to the right stack by role.
      const response = await loginUser({ Email: email.trim(), Password: password });
      if (!response.token || !response.refreshToken) {
        Alert.alert("Error", "Invalid login response from server");
      }
    } catch (err: any) {
      let message = "Login failed. Try again.";
      if (err.response?.data?.title) message = err.response.data.title; // backend ProblemDetails
      else if (!err.response) message = "Can't reach the server. Check your connection.";
      Alert.alert("Couldn't sign in", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue your care"
    >
      <AppTextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
      />
      <AppTextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        autoCapitalize="none"
        returnKeyType="go"
        onSubmitEditing={handleLogin}
      />
      <AppButton
        title={submitting ? "Signing in…" : "Login"}
        onPress={handleLogin}
        disabled={submitting}
        backgroundColor={colors.brand}
        style={styles.primaryBtn}
      />
      <AppButton
        title="Sign Up"
        backgroundColor={colors.surface}
        textColor={colors.brand}
        style={styles.secondaryBtn}
        onPress={() => navigation.navigate("SignUpScreen" as never)}
      />
    </AuthLayout>
  );
};

export default SignInScreen;

const styles = StyleSheet.create({
  primaryBtn: { width: "100%", marginTop: vs(6) },
  secondaryBtn: { width: "100%", marginTop: vs(10), borderWidth: 1, borderColor: colors.brand },
});
