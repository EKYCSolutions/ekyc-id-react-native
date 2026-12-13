import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { easeInOutExpo, interval, lerp, lerpColor, useAnimatedValue, withOpacity } from './animation';
import { useMinimalOverlayTheme } from './theme';
import { FrameStatus, type Language } from '../../../core/models';
import type { DocumentSide } from '../../../document_scanner/values';
import { documentStatusMessageKey, faceStatusMessageKey, translate } from '../../language';

// Ports of the widgets in ekyc-id-flutter/lib/src/ui/overlays/minimal/.

/** ScannerMessage: face/liveness status text. */
export function ScannerMessage({ language, frameStatus }: { language: Language; frameStatus: FrameStatus }) {
  const theme = useMinimalOverlayTheme();
  const key = faceStatusMessageKey[frameStatus];
  if (!key) return null;
  return (
    <View style={[styles.message, { backgroundColor: theme.livenessInstructionBackgroundColor }]}>
      <Text style={{ color: theme.livenessInstructionTextColor }}>{translate(key, language)}</Text>
    </View>
  );
}

/** ScannerMessageDoc: document status text. */
export function ScannerMessageDoc({
  language,
  frameStatus,
  currentSide,
}: {
  language: Language;
  frameStatus: FrameStatus;
  currentSide: DocumentSide;
}) {
  const theme = useMinimalOverlayTheme();
  const key = documentStatusMessageKey(frameStatus, currentSide);
  if (!key) return null;
  return (
    <View style={[styles.message, { backgroundColor: theme.documentScannerInstructionBackgroundColor }]}>
      <Text style={{ color: theme.documentScannerInstructionTextColor }}>{translate(key, language)}</Text>
    </View>
  );
}

/** An arc of a circle inscribed in a size x size box, angles in degrees (0 = 3 o'clock, clockwise). */
function arcPath(size: number, inset: number, startDeg: number, sweepDeg: number): string {
  const r = size / 2 - inset;
  const c = size / 2;
  const point = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return `${c + r * Math.cos(rad)} ${c + r * Math.sin(rad)}`;
  };
  return `M ${point(startDeg)} A ${r} ${r} 0 0 1 ${point(startDeg + sweepDeg)}`;
}

function useLoop(durationMs: number, easing: (t: number) => number, reverse = false) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = reverse
      ? Animated.loop(
          Animated.sequence([
            Animated.timing(value, { toValue: 1, duration: durationMs, easing, useNativeDriver: true }),
            Animated.timing(value, { toValue: 0, duration: durationMs, easing, useNativeDriver: true }),
          ])
        )
      : Animated.loop(Animated.timing(value, { toValue: 1, duration: durationMs, easing, useNativeDriver: true }));
    animation.start();
    return () => animation.stop();
  }, [value, durationMs, easing, reverse]);
  return value;
}

/** DualRing / DualRingFast: four 50° arcs rotating once per `durationMs`. */
export function DualRing({
  color,
  size = 50,
  lineWidth = 7,
  durationMs = 2000,
  easing = Easing.inOut(Easing.elastic(1)),
}: {
  color: string;
  size?: number;
  lineWidth?: number;
  durationMs?: number;
  easing?: (t: number) => number;
}) {
  const t = useLoop(durationMs, easing);
  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
      <Svg width={size} height={size}>
        {[-25, 65, 155, 245].map((start) => (
          <Path
            key={start}
            d={arcPath(size, lineWidth / 2, start, 50)}
            stroke={color}
            strokeWidth={lineWidth}
            fill="none"
          />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** SpinKitPulse: a disc that grows and fades out, repeating. */
export function Pulse({ color, size = 50 }: { color: string; size?: number }) {
  const t = useLoop(1000, Easing.out(Easing.ease));
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [{ scale: t }],
      }}
    />
  );
}

const SEARCHING_STATUSES: FrameStatus[] = [
  FrameStatus.DOCUMENT_NOT_FOUND,
  FrameStatus.DOCUMENT_NOT_IN_CENTER,
  FrameStatus.DOCUMENT_TOO_BIG,
  FrameStatus.DOCUMENT_TOO_SMALL,
];

/** ScannerRing: the document scanner's center indicator. */
export function ScannerRing({ frameStatus }: { frameStatus: FrameStatus }) {
  const theme = useMinimalOverlayTheme();
  const inner = theme.scannerInnerRingSize;
  let ring;
  if (SEARCHING_STATUSES.includes(frameStatus)) {
    ring = <DualRing key="slow" color="#FFFFFF" size={inner} lineWidth={3} />;
  } else if (frameStatus === FrameStatus.PREPARING || frameStatus === FrameStatus.PROCESSING) {
    ring = <Pulse color="#FFFFFF" size={inner} />;
  } else {
    ring = <DualRing key="fast" color="#FFFFFF" size={inner} lineWidth={3} durationMs={1000} easing={Easing.linear} />;
  }
  return (
    <View
      style={[
        styles.center,
        {
          width: theme.scannerRingSize,
          height: theme.scannerRingSize,
          borderRadius: theme.scannerRingSize / 2,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
        },
      ]}>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <View
          style={{
            width: theme.dotWidth,
            height: theme.dotWidth,
            borderRadius: theme.dotWidth / 2,
            backgroundColor: '#FFFFFF',
          }}
        />
      </View>
      {ring}
    </View>
  );
}

/** DocumentSideIndicator: a card outline flipping around its vertical axis. */
export function DocumentSideIndicator({ size = 50 }: { size?: number }) {
  const t = useLoop(1000, Easing.linear, true);
  const rotateY = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const h = size * 0.56;
  return (
    <View style={[styles.center, { width: size + 10, height: h + 10, backgroundColor: 'rgba(0, 0, 0, 0.7)' }]}>
      <Animated.View style={{ transform: [{ perspective: 400 }, { rotateY }] }}>
        <Svg width={size} height={h}>
          <Rect x={1} y={1} width={size - 2} height={h - 2} rx={5} stroke="#FFFFFF" strokeWidth={2} fill="none" />
          <Rect x={size - 25} y={5} width={20} height={2} fill="#FFFFFF" />
          <Rect x={size - 25} y={9} width={20} height={2} fill="#FFFFFF" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** TimerCountDown: a bar that empties (and turns from full to empty color) as `current` counts down. */
export function TimerCountDown({ current, max, width = 100 }: { current: number; max: number; width?: number }) {
  const theme = useMinimalOverlayTheme();
  const t = useAnimatedValue(max > 0 ? (max - current) / max : 0, 500);
  const progress = 1 - t;
  const color = lerpColor(theme.timerProgressBarFullColor, theme.timerProgressBarEmptyColor, t);
  return (
    <Svg width={width} height={6}>
      <Line x1={3} y1={3} x2={width - 3} y2={3} stroke={theme.timerProgressBarBackgroundColor} strokeWidth={3} strokeLinecap="round" />
      {progress > 0 && (
        <Line x1={3} y1={3} x2={3 + (width - 6) * progress} y2={3} stroke={color} strokeWidth={5} strokeLinecap="round" />
      )}
    </Svg>
  );
}

function roundedSquarePath(cx: number, cy: number, size: number, radius: number): string {
  const h = size / 2;
  const r = Math.min(radius, h);
  const [l, t, ri, b] = [cx - h, cy - h, cx + h, cy + h];
  return (
    `M ${l + r} ${t} H ${ri - r} A ${r} ${r} 0 0 1 ${ri} ${t + r} V ${b - r} ` +
    `A ${r} ${r} 0 0 1 ${ri - r} ${b} H ${l + r} A ${r} ${r} 0 0 1 ${l} ${b - r} V ${t + r} ` +
    `A ${r} ${r} 0 0 1 ${l + r} ${t} Z`
  );
}

/** FaceCutOut: dimmed background with a square→circle cutout and a tick-mark progress ring. */
export function FaceCutOut({
  width,
  height,
  cutOutSize,
  progress,
  isFocusing,
}: {
  width: number;
  height: number;
  cutOutSize: number;
  progress: number;
  isFocusing: boolean;
}) {
  const theme = useMinimalOverlayTheme();
  const t = useAnimatedValue(isFocusing ? 1 : 0, 500);
  const eased = interval(t, 0, 1, easeInOutExpo);
  const cutOutRadius = lerp(5, cutOutSize / 2, eased);
  const ringRadius = lerp(cutOutSize, cutOutSize / 2, eased);
  const ringOpacity = interval(t, 0.5, 1, easeInOutExpo);
  const background = lerpColor(theme.backgroundColor, theme.backgroundActiveColor, t);
  const border = lerpColor(theme.viewFinderBorderColor, theme.viewFinderBorderActiveColor, t);
  const cx = width / 2;
  const cy = height / 2;
  const cutOut = roundedSquarePath(cx, cy, cutOutSize, cutOutRadius);

  const ticks = [];
  const progressDegree = lerp(-90, 270, progress);
  if (ringOpacity > 0) {
    for (let i = -90; i < 270; i += 2) {
      const active = (i !== -90 && progressDegree >= i) || progressDegree === 270;
      const length = active ? 10 : 5;
      const rad = (i * Math.PI) / 180;
      ticks.push(
        <Line
          key={i}
          x1={cx + ringRadius * Math.cos(rad)}
          y1={cy + ringRadius * Math.sin(rad)}
          x2={cx + (ringRadius + length) * Math.cos(rad)}
          y2={cy + (ringRadius + length) * Math.sin(rad)}
          stroke={withOpacity(active ? theme.progressRingActiveColor : theme.progressRingColor, ringOpacity)}
          strokeWidth={2}
          strokeLinecap="round"
        />
      );
    }
  }

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={`M 0 0 H ${width} V ${height} H 0 Z ${cutOut}`} fill={background} fillRule="evenodd" />
      <Path d={cutOut} stroke={border} strokeWidth={3} fill="none" />
      {ticks}
    </Svg>
  );
}

/** Icons standing in for AntDesign.arrowleft / arrowright / eye and MaterialIcons.timer. */
export function PromptIcon({ name, color, size = 24 }: { name: 'left' | 'right' | 'eye' | 'timer'; color: string; size?: number }) {
  const stroke = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'left' && <Path d="M20 12 H4 M10 6 L4 12 L10 18" {...stroke} />}
      {name === 'right' && <Path d="M4 12 H20 M14 6 L20 12 L14 18" {...stroke} />}
      {name === 'eye' && (
        <>
          <Path d="M2 12 C5 6 19 6 22 12 C19 18 5 18 2 12 Z" {...stroke} />
          <Circle cx={12} cy={12} r={3} {...stroke} />
        </>
      )}
      {name === 'timer' && (
        <>
          <Circle cx={12} cy={13} r={8} {...stroke} />
          <Path d="M12 13 V9 M9 2 H15" {...stroke} />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  message: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 2 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
