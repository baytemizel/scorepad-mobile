import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'ScorePad',
  slug: 'scorepad',
  version: '1.1.0',
  // Keep the native config permissive so iOS Info.plist
  // (UISupportedInterfaceOrientations) includes landscape — required for the
  // score screen to rotate. Portrait everywhere else is enforced at runtime via
  // a root-level lock (app/_layout.tsx), overridden only on the score screen.
  orientation: 'default',
  icon: './assets/icons/icon.png',
  scheme: 'scorepad',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.oditteknoloji.scorepad',
    buildNumber: '7',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSUserTrackingUsageDescription:
        'This identifier will be used to deliver personalized ads to you.',
      UIBackgroundModes: [],
      CFBundleAllowMixedLocalizations: true,
      CFBundleLocalizations: [
        'en', 'tr', 'de', 'fr', 'es', 'it', 'pt', 'sr', 'el', 'ru', 'et', 'sv', 'fi', 'ar', 'he',
      ],
    },
    googleServicesFile: process.env.GOOGLE_SERVICES_PLIST ?? './firebase/GoogleService-Info.plist',
    config: {
      usesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      // The foreground is full-bleed (the blue/orange plate is part of the
      // artwork), so this only shows if a launcher insets the layer. Match the
      // logo's blue rather than the splash navy so any bleed is invisible.
      foregroundImage: './assets/icons/adaptive-icon.png',
      backgroundColor: '#4C9EC4',
    },
    package: 'com.oditteknoloji.scorepad',
    versionCode: 7,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './firebase/google-services.json',
    permissions: [
      'com.google.android.gms.permission.AD_ID',
      'INTERNET',
      'VIBRATE',
    ],
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
    ],
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    // Allow @react-native-firebase pods to include React-Core headers under
    // static frameworks + Xcode 26. See plugins/withNonModularHeaders.js.
    './plugins/withNonModularHeaders',
    'expo-router',
    'expo-localization',
    'expo-screen-orientation',
    'expo-font',
    [
      'expo-splash-screen',
      {
        // `splash.png` is the bare app mark on a transparent canvas — no baked-in
        // background. The navy below is the whole splash, on both platforms.
        // (It used to be a full-bleed 1242x2436 artwork with its own blue
        // gradient; Android squeezes the splash image into a 288dp icon slot, so
        // that artwork landed there as a cropped blue rectangle with a tiny mark
        // inside it.)
        image: './assets/images/splash.png',
        resizeMode: 'contain',
        backgroundColor: '#0B1220',
        imageWidth: 300,
        android: {
          // Android composites the mark onto a fixed 288dp canvas, so anything
          // wider than that is cropped. 200dp leaves the mark a normal margin.
          imageWidth: 200,
        },
      },
    ],
    [
      'expo-build-properties',
      {
        ios: {
          useFrameworks: 'static',
          deploymentTarget: '15.1',
          // SDK 54 ships precompiled React Native by default, whose headers
          // aren't visible to pods built as static frameworks (Firebase needs
          // useFrameworks "static"). react-native-firebase then fails to find
          // React-Core types (RCTPromiseRejectBlock, RCT_EXPORT_METHOD). Build
          // RN from source to restore header visibility. See expo/expo#39233.
          buildReactNativeFromSource: true,
        },
        android: {
          // Google Play requires new releases to target Android 16 (API 36)
          // from 2026-08-31.
          compileSdkVersion: 36,
          targetSdkVersion: 36,
          buildToolsVersion: '36.0.0',
          minSdkVersion: 24,
          // React Native 0.81 ships its Android artifacts compiled with Kotlin
          // 2.1.20. Building against an older compiler fails to read them
          // ("compiled with an incompatible version of Kotlin"), so this has to
          // track the version React Native itself was built with.
          kotlinVersion: '2.1.20',
        },
      },
    ],
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: process.env.ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-6243163976423366~2881851180',
        iosAppId: process.env.ADMOB_IOS_APP_ID || 'ca-app-pub-6243163976423366~8785106446',
        userTrackingUsageDescription:
          'This identifier will be used to deliver personalized ads to you.',
        skAdNetworkItems: [
          'cstr6suwn9.skadnetwork',
          '4fzdc2evr5.skadnetwork',
          '2fnua5tdw4.skadnetwork',
          'ydx93a7ass.skadnetwork',
          'p78axxw29g.skadnetwork',
          'v72qych5uu.skadnetwork',
        ],
      },
    ],
    [
      'expo-tracking-transparency',
      {
        userTrackingPermission:
          'This identifier will be used to deliver personalized ads to you.',
      },
    ],
    [
      'expo-apple-authentication',
    ],
    '@react-native-firebase/app',
    '@react-native-firebase/auth',
    // Only register the Facebook SDK plugin when credentials are present;
    // the plugin throws if appID/scheme are empty.
    ...(process.env.FACEBOOK_APP_ID
      ? ([
          [
            'react-native-fbsdk-next',
            {
              appID: process.env.FACEBOOK_APP_ID,
              clientToken: process.env.FACEBOOK_CLIENT_TOKEN ?? '',
              displayName: 'ScorePad',
              scheme: `fb${process.env.FACEBOOK_APP_ID}`,
              advertiserIDCollectionEnabled: false,
              autoLogAppEventsEnabled: false,
              isAutoInitEnabled: true,
            },
          ],
        ] as NonNullable<ExpoConfig['plugins']>)
      : []),
  ],
  extra: {
    eas: {
      projectId: 'f32f68f7-1bf7-4656-9fba-9356293318b1',
    },
    facebookEnabled: !!process.env.FACEBOOK_APP_ID,
    firebaseGoogleWebClientId: process.env.FIREBASE_GOOGLE_WEB_CLIENT_ID ?? '',
    revenueCatIosKey: process.env.REVENUECAT_IOS_API_KEY ?? '',
    revenueCatAndroidKey: process.env.REVENUECAT_ANDROID_API_KEY ?? '',
    // AdMob ad unit IDs. App code can't read non-EXPO_PUBLIC_ env vars at
    // runtime, so they travel through `extra`. Production builds only ever use
    // these real units — an empty value means "no ads on that platform", never
    // a test-ad fallback (see src/services/ads.ts).
    admob: {
      bannerAndroid:
        process.env.ADMOB_BANNER_ANDROID ?? 'ca-app-pub-6243163976423366/7621633435',
      interstitialAndroid:
        process.env.ADMOB_INTERSTITIAL_ANDROID ?? 'ca-app-pub-6243163976423366/2457475668',
      bannerIos: process.env.ADMOB_BANNER_IOS || 'ca-app-pub-6243163976423366/6004258760',
      interstitialIos:
        process.env.ADMOB_INTERSTITIAL_IOS || 'ca-app-pub-6243163976423366/7931196918',
    },
  },
  experiments: {
    typedRoutes: true,
  },
  updates: {
    url: process.env.EXPO_UPDATES_URL,
    fallbackToCacheTimeout: 0,
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
});
