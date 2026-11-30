import type { ConfigContext, ExpoConfig } from 'expo/config';

// Build-time values come from environment variables set by the GitHub Actions builds
// (.github/workflows/android-apk.yml and ios-testflight.yml). Nothing secret is committed.
// One Google Maps key per platform, so each can be restricted to its own app in Google Cloud.
const GOOGLE_MAPS_ANDROID_API_KEY = process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? '';
const GOOGLE_MAPS_IOS_API_KEY = process.env.GOOGLE_MAPS_IOS_API_KEY ?? '';
const BUNDLE_ID = process.env.APP_BUNDLE_ID ?? 'com.halacreative.heritage';
// Must increase with every build so phones/TestFlight accept it as an update (CI uses the run number).
const BUILD_NUMBER = process.env.APP_BUILD_NUMBER ?? '1';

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
    buildNumber: BUILD_NUMBER,
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: BUNDLE_ID,
    versionCode: Number(BUILD_NUMBER),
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
        // The game only uses location while open; this string is still required by iOS.
        locationAlwaysAndWhenInUsePermission:
          'Riyadh Heritage uses your location to show you on the map and find heritage spots near you.',
      },
    ],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: GOOGLE_MAPS_ANDROID_API_KEY,
        iosGoogleMapsApiKey: GOOGLE_MAPS_IOS_API_KEY,
      },
    ],
  ],
});
