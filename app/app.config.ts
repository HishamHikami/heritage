import type { ConfigContext, ExpoConfig } from 'expo/config';

// Build-time values come from environment variables set by the GitHub Actions build
// (.github/workflows/android-apk.yml). Nothing secret is committed.
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY ?? '';
const BUNDLE_ID = process.env.APP_BUNDLE_ID ?? 'com.riyadhheritage.app';
// Must increase with every APK so Android installs it as an update (CI uses the run number).
const VERSION_CODE = Number(process.env.APP_VERSION_CODE ?? '1');

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Riyadh Heritage',
  slug: 'riyadh-heritage',
  scheme: 'riyadhheritage',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: '#F3E6D0',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: BUNDLE_ID,
    versionCode: VERSION_CODE,
    adaptiveIcon: {
      backgroundColor: '#F3E6D0',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'],
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Riyadh Heritage uses your location to show you on the map and find heritage spots near you.',
      },
    ],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: GOOGLE_MAPS_API_KEY,
        iosGoogleMapsApiKey: GOOGLE_MAPS_API_KEY,
      },
    ],
  ],
});
