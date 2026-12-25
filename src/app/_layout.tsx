import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../state/AppProvider';
import { CallAlerts } from '../ui/CallAlerts';
import { DemoPanel } from '../ui/DemoPanel';
import { color } from '../ui/theme';

export default function RootLayout() {
  const [loaded, failed] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold });
  const blank = <View style={{ flex: 1, backgroundColor: color.page }} />;
  if (!loaded && !failed) return blank;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppProvider fallback={blank}>
        <Routes />
        <DemoPanel />
        <CallAlerts />
        <Message />
      </AppProvider>
    </SafeAreaProvider>
  );
}

/** Everything but the login screen and the kiosk needs someone signed in. The kiosk is a shared venue computer. */
function Routes() {
  const signedIn = !!useApp().me;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page } }}>
      <Stack.Protected guard={signedIn} redirectTo="login">
        <Stack.Screen name="index" />
        <Stack.Screen name="session/[id]" />
        <Stack.Screen name="tournament/[id]" />
        <Stack.Screen name="organizer" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Screen name="kiosk/[id]" />
    </Stack>
  );
}

function Message() {
  const { message } = useApp();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={[s.message, { pointerEvents: 'none' }]}>
      <Text style={{ color: color.white, fontSize: 16 }}>{message}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  message: { position: 'absolute', bottom: 76, alignSelf: 'center', maxWidth: '92%', backgroundColor: color.ink, borderRadius: 8, paddingHorizontal: 18, paddingVertical: 12 },
});
