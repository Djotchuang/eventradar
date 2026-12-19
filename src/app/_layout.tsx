// Root of the app: providers (Context API) + the navigation stack.
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { SavedProvider } from "@/context/SavedContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { useNotifications } from "@/hooks/useNotifications";
import "@/i18n";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { user, ready } = useAuth();
  const { colors, isDark } = useTheme();
  useNotifications();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        {/* Signed in: the app */}
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="event/[id]" options={{ title: "Event" }} />
          <Stack.Screen
            name="event/new"
            options={{ title: "New event", presentation: "modal" }}
          />
        </Stack.Protected>

        {/* Signed out: only the sign-in / sign-up screens */}
        <Stack.Protected guard={!user}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <SavedProvider>
            <RootStack />
          </SavedProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
