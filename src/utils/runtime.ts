import Constants, { ExecutionEnvironment } from 'expo-constants';

/** true when the app runs inside the Expo Go app (no Firebase, Notifee or ML Kit there). */
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
