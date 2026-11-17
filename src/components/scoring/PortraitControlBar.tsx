import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { shade } from '@/theme/tokens';
import { useTranslation } from 'react-i18next';
import { MatchState } from '@/types';
import { getEngine, statsFitCenter } from '@/sports';
import { haptic } from '@/services/feedback';
import { useBottomButtonGap } from '@/hooks/useBottomButtonGap';
import { CyclingIconLabel, useIconLabelCycle } from './CyclingIconLabel';

/** Idle icon size and the fixed content height that keeps buttons steady. */
const ICON_SIZE = 28;
const CONTENT_HEIGHT = 28;

interface PortraitControlBarProps {
  state: MatchState;
  onUndo: () => void;
  onFinish: () => void;
  onNextPeriod: () => void;
}

/**
 * Horizontal control row for the PORTRAIT score screen — the portrait
 * counterpart of the landscape ScoreCenterBar. Exposes the optional single
 * "home – away" center stat plus Undo / Next / Finish. No white buttons:
 * Undo uses a neutral surface tone, Next a light primary tint, Finish its
 * semantic danger gradient.
 *
 * Each button idles as a single large icon and periodically swaps it for its
 * label (see CyclingIconLabel); all buttons cycle in step.
 *
 * Owns the bottom safe-area inset (the score screen leaves that edge to us in
 * portrait), so the row clears an Android navigation bar or an iOS home
 * indicator instead of sitting underneath it.
 */
export function PortraitControlBar({
  state,
  onUndo,
  onFinish,
  onNextPeriod,
}: PortraitControlBarProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const bottomGap = useBottomButtonGap();
  const engine = getEngine(state.config.sport);
  const cycle = useIconLabelCycle();

  const canUndo = state.events.length > 0 && !state.finished;
  const totalPeriods = engine.periodCount?.(state) ?? state.config.periodCount ?? 1;
  const showNextPeriod = !state.finished && state.currentPeriod + 1 < totalPeriods;

  const showCenterStat = statsFitCenter(engine, state);
  const homeStat = showCenterStat ? (engine.getStatLines?.(state, 'home') ?? [])[0] ?? null : null;
  const awayStat = showCenterStat ? (engine.getStatLines?.(state, 'away') ?? [])[0] ?? null : null;

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + bottomGap }]}>
      {homeStat && awayStat && (
        <View style={styles.stat}>
          <Text
            numberOfLines={1}
            allowFontScaling={false}
            style={{ color: theme.colors.textMuted, fontSize: 9, fontWeight: '700', letterSpacing: 1 }}
          >
            {t(homeStat.labelKey).toUpperCase()}
          </Text>
          <Text
            numberOfLines={1}
            allowFontScaling={false}
            style={{ color: theme.colors.text, fontSize: 16, fontWeight: '800' }}
          >
            {homeStat.value} - {awayStat.value}
          </Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('score.undo')}
        disabled={!canUndo}
        onPress={() => {
          haptic('light');
          onUndo();
        }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: theme.colors.surfaceAlt,
            borderColor: theme.colors.border,
            opacity: !canUndo ? 0.3 : pressed ? 0.7 : 1,
          },
        ]}
      >
        <CyclingIconLabel
          progress={cycle}
          height={CONTENT_HEIGHT}
          icon={
            <Text allowFontScaling={false} style={{ fontSize: 26, lineHeight: 30, color: theme.colors.text }}>
              ↶
            </Text>
          }
          label={t('score.undo').toUpperCase()}
          labelStyle={{ color: theme.colors.text, fontSize: 11, fontWeight: '700' }}
        />
      </Pressable>

      {showNextPeriod && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('score.nextPeriod')}
          onPress={() => {
            haptic('light');
            onNextPeriod();
          }}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: theme.colors.primary,
              borderColor: theme.colors.primary,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <CyclingIconLabel
            progress={cycle}
            height={CONTENT_HEIGHT}
            icon={
              <MaterialCommunityIcons
                name="skip-next"
                size={ICON_SIZE}
                color={theme.colors.textInverse}
              />
            }
            label={t('score.nextPeriod').toUpperCase()}
            labelStyle={{ color: theme.colors.textInverse, fontSize: 11, fontWeight: '800' }}
          />
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('score.finish')}
        onPress={() => {
          haptic('warning');
          onFinish();
        }}
        style={({ pressed }) => [styles.finishButton, { opacity: pressed ? 0.85 : 1 }]}
      >
        <LinearGradient
          colors={[theme.colors.danger, shade(theme.colors.danger, 0.25)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.finishGradient}
        >
          <CyclingIconLabel
            progress={cycle}
            height={CONTENT_HEIGHT}
            icon={
              <MaterialCommunityIcons
                name="whistle"
                size={ICON_SIZE}
                color={theme.colors.textInverse}
              />
            }
            label={t('score.finish').toUpperCase()}
            labelStyle={{ color: theme.colors.textInverse, fontSize: 11, fontWeight: '800' }}
          />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  stat: {
    alignItems: 'center',
    paddingRight: 4,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  finishButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  finishGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
});

export default PortraitControlBar;
