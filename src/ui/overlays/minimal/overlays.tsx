import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';

import { useAnimatedValue } from './animation';
import { DocumentSideIndicator, FaceCutOut, PromptIcon, ScannerMessage, ScannerMessageDoc, ScannerRing, TimerCountDown } from './components';
import { MinimalOverlayTheme, type MinimalOverlayThemeData, useMinimalOverlayTheme } from './theme';
import { FrameStatus, Language } from '../../../core/models';
import type { DocumentSide } from '../../../document_scanner/values';
import type { LivenessPromptType } from '../../../liveness_detection/values';
import { translate } from '../../language';

function useSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
  };
  return [size, onLayout] as const;
}

export type DocumentMinimalOverlayProps = {
  options: { language: Language };
  frameStatus: FrameStatus;
  currentSide: DocumentSide;
  showFlippingAnimation?: boolean;
  style?: Partial<MinimalOverlayThemeData>;
};

/** Mirrors DocumentMinimalOverlay in document_overlay_minimal.dart. Fill the camera area with it. */
export function DocumentMinimalOverlay(props: DocumentMinimalOverlayProps) {
  return (
    <MinimalOverlayTheme data={props.style}>
      <DocumentMinimalOverlayBody {...props} />
    </MinimalOverlayTheme>
  );
}

function DocumentMinimalOverlayBody({ options, frameStatus, currentSide, showFlippingAnimation = false }: DocumentMinimalOverlayProps) {
  const theme = useMinimalOverlayTheme();
  const [size, onLayout] = useSize();
  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        {showFlippingAnimation ? <DocumentSideIndicator /> : <ScannerRing frameStatus={frameStatus} />}
      </View>
      <View style={[styles.row, { top: size.height / 2 + theme.scannerRingSize / 2 + 10 }]}>
        <ScannerMessageDoc language={options.language} frameStatus={frameStatus} currentSide={currentSide} />
      </View>
    </View>
  );
}

export type LivenessOverlayMinimalProps = {
  options: { language: Language; promptTimerCountDownSec: number };
  activePrompt?: LivenessPromptType;
  progress?: number;
  promptTimer?: number;
  isFocusing?: boolean;
  frameStatus?: FrameStatus;
  style?: Partial<MinimalOverlayThemeData>;
};

/** Mirrors LivenessOverlayMinimal in liveness_overlay_minimal.dart. Fill the camera area with it. */
export function LivenessOverlayMinimal(props: LivenessOverlayMinimalProps) {
  return (
    <MinimalOverlayTheme data={props.style}>
      <LivenessOverlayMinimalBody {...props} />
    </MinimalOverlayTheme>
  );
}

const PROMPT_ICONS = { LOOK_LEFT: 'left', LOOK_RIGHT: 'right', BLINKING: 'eye' } as const;
const PROMPT_TEXT = { LOOK_LEFT: 'look_left', LOOK_RIGHT: 'look_right', BLINKING: 'blinking' } as const;

function LivenessOverlayMinimalBody({
  options,
  activePrompt,
  progress = 0,
  promptTimer = 0,
  isFocusing = false,
  frameStatus = FrameStatus.INITIALIZING,
}: LivenessOverlayMinimalProps) {
  const theme = useMinimalOverlayTheme();
  const [size, onLayout] = useSize();
  const cutOutSize = Math.max(120, size.width * 0.9);
  const promptBottom = size.height / 2 + cutOutSize / 2 + 30;
  const messageTop = size.height / 2 + cutOutSize / 2 + 50;
  // AnimatedOpacity + AnimatedSize (300 ms) around the timer.
  const timerVisibility = useAnimatedValue(isFocusing ? 1 : 0, 300);

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      {size.width > 0 && (
        <FaceCutOut width={size.width} height={size.height} cutOutSize={cutOutSize} progress={progress} isFocusing={isFocusing} />
      )}
      {activePrompt && (
        <View style={[styles.row, { bottom: promptBottom }]}>
          <View style={styles.center}>
            <Text style={{ color: theme.promptTextColor }}>{translate(PROMPT_TEXT[activePrompt], options.language)}</Text>
            <View style={{ height: 10 }} />
            <PromptIcon name={PROMPT_ICONS[activePrompt]} color={theme.promptIconColor} />
            <View style={{ opacity: timerVisibility, height: 40 * timerVisibility, overflow: 'hidden', alignItems: 'center' }}>
              <View style={{ height: 10 }} />
              <View style={[styles.center, { flexDirection: 'row' }]}>
                <View style={{ transform: [{ translateY: -2 }] }}>
                  <PromptIcon name="timer" color={theme.timerIconColor} />
                </View>
                <View style={{ width: 5 }} />
                <Text style={{ color: theme.timerTextColor }}>{`${promptTimer}s`}</Text>
              </View>
              <View style={{ height: 5 }} />
              <TimerCountDown max={options.promptTimerCountDownSec} current={promptTimer} />
            </View>
          </View>
        </View>
      )}
      <View style={[styles.row, { top: messageTop }]}>
        <ScannerMessage language={options.language} frameStatus={frameStatus} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});

export type FaceScannerOverlayMinimalProps = {
  options?: { language?: Language };
  style?: Partial<MinimalOverlayThemeData>;
  frameStatus?: FrameStatus;
  /** Seconds left before capture (from FaceScannerView's `countDown`); hidden when 0. */
  countDown?: number;
};

/**
 * Overlay for FaceScannerView, in the style of LivenessOverlayMinimal: a face cut-out that
 * rounds into a circle once a face is found, the status message, and the capture countdown.
 * React Native only: the Flutter plugin ships no face scanner overlay.
 */
export function FaceScannerOverlayMinimal(props: FaceScannerOverlayMinimalProps) {
  return (
    <MinimalOverlayTheme data={props.style}>
      <FaceScannerOverlayMinimalBody {...props} />
    </MinimalOverlayTheme>
  );
}

function FaceScannerOverlayMinimalBody({ options, frameStatus = FrameStatus.INITIALIZING, countDown = 0 }: FaceScannerOverlayMinimalProps) {
  const theme = useMinimalOverlayTheme();
  const [size, onLayout] = useSize();
  const language = options?.language ?? Language.EN;
  const cutOutSize = Math.max(120, size.width * 0.9);
  const isFocusing = frameStatus === FrameStatus.FACE_FOUND || countDown > 0;
  const countDownBottom = size.height / 2 + cutOutSize / 2 + 30;
  const messageTop = size.height / 2 + cutOutSize / 2 + 50;

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      {size.width > 0 && <FaceCutOut width={size.width} height={size.height} cutOutSize={cutOutSize} progress={0} isFocusing={isFocusing} />}
      {countDown > 0 && (
        <View style={[styles.row, { bottom: countDownBottom }]}>
          <Text style={[faceStyles.countDown, { color: theme.promptTextColor }]}>{countDown}</Text>
        </View>
      )}
      <View style={[styles.row, { top: messageTop }]}>
        <ScannerMessage language={language} frameStatus={frameStatus} />
      </View>
    </View>
  );
}

const faceStyles = StyleSheet.create({
  countDown: { fontSize: 48, fontWeight: '600' },
});
