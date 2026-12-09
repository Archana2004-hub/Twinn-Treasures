import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AnimatedSplashScreen } from './src/components/AnimatedSplashScreen';
import { configureNotifications } from './src/services/notifications';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    configureNotifications().catch(() => {});
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <StatusBar style="dark" />
          {showSplash ? (
            <AnimatedSplashScreen onFinish={() => setShowSplash(false)} />
          ) : (
            <RootNavigator />
          )}
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
