// App entry point.
// Push messages that arrive while the app is closed must be handled here, before React starts.
// Firebase and Notifee are native code: they do not exist in Expo Go, only in a development build (Session 3).
import { isExpoGo } from './src/utils/runtime';

if (!isExpoGo) {
  require('./src/services/backgroundMessages');
}

require('expo-router/entry');
