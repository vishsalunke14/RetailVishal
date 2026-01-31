import { Stack } from 'expo-router';

export default function AuthenticationLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="LogIn" />
            <Stack.Screen name="SignUp" />
            <Stack.Screen name="otp-verification" />
            <Stack.Screen name="ForgetPass" />
            <Stack.Screen name="ConfirmPassword" />
            <Stack.Screen name="ResetPasswordScreen" />
            <Stack.Screen name="reset-expired" />
        </Stack>
    );
}
