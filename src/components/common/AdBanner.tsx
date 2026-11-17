import React, { useState } from 'react';
import { View } from 'react-native';
import { BannerAd, BannerAdSize, adUnitIds } from '@/services/ads';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';

/**
 * Renders a banner ad. Hidden when the user is premium, when this platform has
 * no production ad unit, or when AdMob returns no ad — in that case the slot
 * collapses instead of leaving an empty gap (and never shows a test ad).
 * Used on Home, Setup, and the post-match screen — never on the live scoring screen.
 */
export function AdBanner() {
  const isPremium = useAuthStore((s) => s.isPremium);
  const trackingGranted = useSettingsStore((s) => s.hasGrantedTrackingTransparency);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const unitId = adUnitIds.banner;
  if (isPremium || !unitId || failed) return null;

  return (
    <View style={{ alignItems: 'center', paddingVertical: loaded ? 4 : 0 }}>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: !trackingGranted,
        }}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}

export default AdBanner;
