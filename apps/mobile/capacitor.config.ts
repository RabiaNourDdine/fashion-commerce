import type { CapacitorConfig } from '@capacitor/cli';

/**
 * appId is TEMPORARY. It becomes permanent once the app is uploaded to Google Play,
 * so it must be replaced with the final brand's ID before the first Play upload (Q28).
 */
const config: CapacitorConfig = {
  appId: 'com.fashioncommerce.placeholder',
  appName: 'Maison Placeholder',
  webDir: 'dist',
  // No `server.url`: the app ships its own bundled UI (ADR-03).
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: { launchShowDuration: 800, launchAutoHide: true },
  },
};

export default config;
