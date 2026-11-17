import { Platform } from 'react-native';
import mobileAds, {
  BannerAd,
  BannerAdSize,
  InterstitialAd,
  AdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import * as TrackingTransparency from 'expo-tracking-transparency';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import Constants from 'expo-constants';

type AdmobExtra = {
  bannerAndroid?: string;
  interstitialAndroid?: string;
  bannerIos?: string;
  interstitialIos?: string;
};

const admob: AdmobExtra = Constants.expoConfig?.extra?.admob ?? {};

// Google's public sample publisher. Its units always serve "Test Ad" creatives.
const GOOGLE_TEST_PUBLISHER = 'ca-app-pub-3940256099942544';

/**
 * Production: only a real ad unit ID is accepted. A missing ID or one of
 * Google's sample IDs resolves to null, which disables that ad format — a
 * release build never falls back to test ads.
 * Development: always Google's test units, so we never request real ads while
 * developing (AdMob policy).
 */
function resolveUnitId(ios: string | undefined, android: string | undefined, testId: string): string | null {
  if (__DEV__) return testId;
  const id = Platform.select({ ios, android, default: undefined });
  if (!id || id.startsWith(GOOGLE_TEST_PUBLISHER)) return null;
  return id;
}

export const adUnitIds: { banner: string | null; interstitial: string | null } = {
  banner: resolveUnitId(admob.bannerIos, admob.bannerAndroid, TestIds.BANNER),
  interstitial: resolveUnitId(admob.interstitialIos, admob.interstitialAndroid, TestIds.INTERSTITIAL),
};

let initialized = false;

export async function initializeAds(): Promise<void> {
  if (initialized) return;

  // Request ATT before initializing on iOS for proper personalization opt-in.
  if (Platform.OS === 'ios') {
    try {
      const { granted } = await TrackingTransparency.getTrackingPermissionsAsync();
      if (!granted) {
        const result = await TrackingTransparency.requestTrackingPermissionsAsync();
        useSettingsStore.getState().setTrackingTransparencyGranted(result.granted);
      } else {
        useSettingsStore.getState().setTrackingTransparencyGranted(true);
      }
    } catch {
      // ATT not available (simulator etc.) - continue.
    }
  }

  await mobileAds().initialize();
  initialized = true;
}

export function shouldShowAds(): boolean {
  return !useAuthStore.getState().isPremium;
}

class InterstitialController {
  private ad: InterstitialAd | null = null;
  private loading = false;

  load(): void {
    const unitId = adUnitIds.interstitial;
    if (!unitId || !shouldShowAds()) return;
    if (this.loading || this.ad?.loaded) return;
    this.loading = true;
    this.ad = InterstitialAd.createForAdRequest(unitId, {
      requestNonPersonalizedAdsOnly:
        !useSettingsStore.getState().hasGrantedTrackingTransparency,
    });
    const unsubLoaded = this.ad.addAdEventListener(AdEventType.LOADED, () => {
      this.loading = false;
    });
    const unsubError = this.ad.addAdEventListener(AdEventType.ERROR, () => {
      this.loading = false;
      unsubLoaded();
      unsubError();
    });
    const unsubClosed = this.ad.addAdEventListener(AdEventType.CLOSED, () => {
      // Auto-load the next one for snappy follow-ups.
      unsubClosed();
      this.ad = null;
      this.load();
    });
    this.ad.load();
  }

  show(): boolean {
    if (!shouldShowAds()) return false;
    if (this.ad?.loaded) {
      this.ad.show();
      return true;
    }
    this.load();
    return false;
  }
}

export const interstitial = new InterstitialController();

export { BannerAd, BannerAdSize };
