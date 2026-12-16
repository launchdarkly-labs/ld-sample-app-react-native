// ToggleWear Mini: starting the app.
//
// What to look for in this file:
//   1. Reading the mobile key              -> mobileKey
//   2. Starting the SDK with a context     -> new ReactNativeLDClient(), identify()
//   3. Asking for evaluation reasons       -> withReasons
//   4. Giving every component the client   -> <LDProvider>
//
// The store itself is in src/StoreScreen.js. buildContext() is in src/data.js.

import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AutoEnvAttributes, LDProvider, ReactNativeLDClient } from '@launchdarkly/react-native-client-sdk';
import StoreScreen from './src/StoreScreen';
import { SHOPPERS, buildContext } from './src/data';

// The mobile key comes from the .env file. Expo only gives the app the
// values whose names start with EXPO_PUBLIC_.
const mobileKey = process.env.EXPO_PUBLIC_LD_MOBILE_KEY;

let ldClient;

if (!mobileKey) {
  console.warn('EXPO_PUBLIC_LD_MOBILE_KEY is not set. Add it to the .env file, then start the app again.');
} else {
  // Create one client for the life of the app.
  //
  // AutoEnvAttributes can add details about the app and the device to
  // every context. It is off here so that LaunchDarkly sees exactly the
  // context built in buildContext().
  //
  // withReasons asks LaunchDarkly to also send the reason for each flag
  // value. The SDK leaves reasons out unless you ask.
  ldClient = new ReactNativeLDClient(mobileKey, AutoEnvAttributes.Disabled, {
    withReasons: true,
  });

  // Start the SDK by giving it its first context: the first shopper
  // (Guest). It opens a streaming connection to LaunchDarkly, and waits up
  // to 5 seconds for the first set of flag values.
  ldClient.identify(buildContext(SHOPPERS[0]), { timeout: 5 }).then(
    () => console.log('LaunchDarkly SDK successfully initialized!'),
    () => console.warn('LaunchDarkly SDK failed to initialize. Flags will use fallback values.'),
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#191919' }}>
        <StatusBar style="light" />
        {ldClient ? (
          // Every component inside <LDProvider> can use the LaunchDarkly hooks.
          <LDProvider client={ldClient}>
            <StoreScreen />
          </LDProvider>
        ) : (
          <Text style={{ padding: 24, color: '#FFFFFF' }}>
            EXPO_PUBLIC_LD_MOBILE_KEY is not set. Add it to the .env file, then start the app again.
          </Text>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
