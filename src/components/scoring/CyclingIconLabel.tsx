import React, { useEffect } from 'react';
import { StyleSheet, Text, TextStyle, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** How long the icon rests alone before the label slides in. */
const ICON_IDLE_MS = 3500;
/** How long the label stays before the icon comes back. */
const LABEL_HOLD_MS = 1500;
/** Duration of each icon ⇄ label transition. */
const TRANSITION_MS = 400;

const SLIDE = 10;

/**
 * Drives the icon ⇄ label cycle shared by every button in one control bar:
 * 0 = idle (big icon only), 1 = label only. One driver per bar keeps the
 * buttons in step, including a button that mounts later (Next Period).
 *
 * With "reduce motion" on, the value stays at 1 so the label is always
 * readable and nothing animates.
 */
export function useIconLabelCycle(): SharedValue<number> {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      return;
    }
    const ease = { duration: TRANSITION_MS, easing: Easing.inOut(Easing.cubic) };
    progress.value = 0;
    progress.value = withRepeat(
      withSequence(
        withDelay(ICON_IDLE_MS, withTiming(1, ease)),
        withDelay(LABEL_HOLD_MS, withTiming(0, ease)),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [reduceMotion, progress]);

  return progress;
}

interface CyclingIconLabelProps {
  progress: SharedValue<number>;
  /** The enlarged idle icon. */
  icon: React.ReactNode;
  label: string;
  labelStyle: TextStyle;
  /** Fixed content height so the button doesn't resize while cycling. */
  height: number;
  /** Lines the label may wrap to (narrow landscape buttons need 2). */
  numberOfLines?: number;
}

/**
 * Button content that rests as a single large icon, then periodically slides
 * the icon out (up) and the label in (from below), holds, and reverses.
 * Both layers share the same box, so the button keeps a constant size.
 */
export function CyclingIconLabel({
  progress,
  icon,
  label,
  labelStyle,
  height,
  numberOfLines = 1,
}: CyclingIconLabelProps) {
  const iconStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateY: -SLIDE * progress.value },
      { scale: 1 - 0.25 * progress.value },
    ],
  }));

  const labelAnimStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: SLIDE * (1 - progress.value) }],
  }));

  return (
    <View style={[styles.box, { height }]}>
      <Animated.View style={[styles.layer, iconStyle]}>{icon}</Animated.View>
      <Animated.View style={[styles.layer, labelAnimStyle]}>
        <Text
          allowFontScaling={false}
          adjustsFontSizeToFit
          numberOfLines={numberOfLines}
          style={[labelStyle, styles.label]}
        >
          {label}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Both layers are absolutely positioned, so the box gets its size from here:
  // full button width (in row and column parents alike) and a fixed height.
  box: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  layer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  label: {
    textAlign: 'center',
  },
});

export default CyclingIconLabel;
