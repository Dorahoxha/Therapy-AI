import React, { useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { vs } from "react-native-size-matters";
import AuthLayout from "components/auth/AuthLayout";
import AppTextInput from "components/inputs/AppTextInput";
import AppButton from "components/buttons/AppButton";
import { loginUser, registerUser } from "api/auth";
import { RegisterDto } from "api/dto/RegisterDto";
import { colors } from "styles/theme";

const SignUpScreen: React.FC = () => {
  const navigation = useNavigation();
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    if (submitting) return;

    if (!username.trim() || !phoneNumber.trim() || !email.trim() || !password || !confirmPassword) {
      Alert.alert("Missing details", "All fields are required.");
      return;
    }
    if (!/^[0-9]+$/.test(phoneNumber.trim())) {
      Alert.alert("Check your phone number", "Phone number must contain only digits.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords don't match", "Please type the same password twice.");
      return;
    }

    const dto: RegisterDto = {
      PersonName: username.trim(),
      PhoneNumber: phoneNumber.trim(),
      Email: email.trim(),
      Password: password,
      ConfirmPassword: confirmPassword,
    };

    setSubmitting(true);
    try {
      await registerUser(dto);
      // Sign the new user straight in; the app router then switches to their home by role.
      await loginUser({ Email: email.trim(), Password: password });
    } catch (err: any) {
      let message = "Registration failed. Try again.";
      const data = err.response?.data;
      if (data?.errors) message = Object.values(data.errors).flat().join("\n"); // ModelState errors
      else if (data?.title) message = data.title; // ProblemDetails
      else if (!err.response) message = "Can't reach the server. Check your connection.";
      Alert.alert("Couldn't create account", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      compact
      title="Create your account"
      subtitle="It only takes a minute"
    >
      <AppTextInput placeholder="Full name" value={username} onChangeText={setUsername} returnKeyType="next" />
      <AppTextInput
        placeholder="Phone number"
        keyboardType="phone-pad"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
      />
      <AppTextInput
        placeholder="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
      />
      <AppTextInput
        placeholder="Password"
        secureTextEntry
        autoCapitalize="none"
        value={password}
        onChangeText={setPassword}
      />
      <AppTextInput
        placeholder="Confirm password"
        secureTextEntry
        autoCapitalize="none"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        returnKeyType="go"
        onSubmitEditing={handleRegister}
      />
      <AppButton
        title={submitting ? "Creating account…" : "Create account"}
        onPress={handleRegister}
        disabled={submitting}
        backgroundColor={colors.brand}
        style={styles.primaryBtn}
      />
      <AppButton
        title="Go to Sign In"
        backgroundColor={colors.surface}
        textColor={colors.brand}
        style={styles.secondaryBtn}
        onPress={() => navigation.navigate("SignInScreen" as never)}
      />
    </AuthLayout>
  );
};

export default SignUpScreen;

const styles = StyleSheet.create({
  primaryBtn: { width: "100%", marginTop: vs(6) },
  secondaryBtn: { width: "100%", marginTop: vs(10), borderWidth: 1, borderColor: colors.brand },
});
