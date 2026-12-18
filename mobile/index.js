// Startup guard first, so an error while the app loads shows a message instead of a stuck start screen.
import './src/startup/startupGuard';
import 'expo-router/entry';
