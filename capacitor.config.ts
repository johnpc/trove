import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.johncorser.trove',
  appName: 'Trove',
  webDir: 'dist',
  plugins: {
    // With Trove open, a new message is already on screen (the list refreshes):
    // no banner over it, only the icon's number.
    PushNotifications: { presentationOptions: ['badge'] },
  },
};

export default config;
