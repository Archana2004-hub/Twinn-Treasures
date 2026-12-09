import { NativeModules, Platform } from 'react-native';

function detectMetroHost(): string | null {
  try {
    const scriptURL: string | undefined =
      NativeModules?.SourceCode?.getConstants?.()?.scriptURL;
    if (scriptURL) {
      const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?\//i);
      const host = match?.[1];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return host;
      }
    }
  } catch {
    // Ignore host detection failures
  }
  return null;
}

function resolveDefaultBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

  // Always honor deployed HTTPS URLs (e.g. Render)
  if (envUrl && envUrl.startsWith('https://')) {
    return envUrl;
  }

  // In Expo Go / local dev, auto-match the Metro bundler host IP so hotspot/Wi-Fi IP changes just work
  const metroHost = detectMetroHost();
  if (metroHost && !metroHost.endsWith('.exp.direct') && !metroHost.endsWith('.ngrok.io')) {
    return `http://${metroHost}:5000`;
  }

  if (envUrl) {
    return envUrl;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000';
  }
  return 'http://localhost:5000';
}

export const API_BASE_URL = resolveDefaultBaseUrl();
export const API_URL = `${API_BASE_URL}/api`;
