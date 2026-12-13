import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useInsertionEffect, useRef, useState } from 'react';
import { StatusBar, Vibration } from 'react-native';

import type { Language } from '../core/models';

// Instruction audio copied from ekyc-id-flutter/lib/assets. Static requires so Metro bundles them.
const AUDIO = {
  scan_front: {
    en: require('../../assets/audio/scan_front_en.mp3'),
    kh: require('../../assets/audio/scan_front_kh.mp3'),
    cn: require('../../assets/audio/scan_front_cn.mp3'),
  },
  scan_back: {
    en: require('../../assets/audio/scan_back_en.mp3'),
    kh: require('../../assets/audio/scan_back_kh.mp3'),
    cn: require('../../assets/audio/scan_back_cn.mp3'),
  },
  face_center: {
    en: require('../../assets/audio/face_center_en.mp3'),
    kh: require('../../assets/audio/face_center_kh.mp3'),
    cn: require('../../assets/audio/face_center_cn.mp3'),
  },
  blink: {
    en: require('../../assets/audio/blink_en.mp3'),
    kh: require('../../assets/audio/blink_kh.mp3'),
    cn: require('../../assets/audio/blink_cn.mp3'),
  },
  look_left: {
    en: require('../../assets/audio/look_left_en.mp3'),
    kh: require('../../assets/audio/look_left_kh.mp3'),
    cn: require('../../assets/audio/look_left_cn.mp3'),
  },
  look_right: {
    en: require('../../assets/audio/look_right_en.mp3'),
    kh: require('../../assets/audio/look_right_kh.mp3'),
    cn: require('../../assets/audio/look_right_cn.mp3'),
  },
} as const;

export type Instruction = keyof typeof AUDIO;

const LANGUAGE_SUFFIX = { CN: 'cn', EN: 'en', KH: 'kh' } as const;

/** The Flutter views' "beep": a short vibration. */
export function vibrate(): void {
  try {
    Vibration.vibrate();
  } catch {
    // No vibrator; the beep is best-effort, as in Flutter.
  }
}

/** One audio player per view, like the Flutter views' AudioPlayer. */
export function useInstructionPlayer(language: Language) {
  const playerRef = useRef<AudioPlayer | null>(null);

  useEffect(() => {
    return () => {
      playerRef.current?.remove();
      playerRef.current = null;
    };
  }, []);

  return useCallback(
    (instruction: Instruction) => {
      try {
        const source = AUDIO[instruction][LANGUAGE_SUFFIX[language] ?? 'en'];
        if (!playerRef.current) {
          playerRef.current = createAudioPlayer(source);
        } else {
          playerRef.current.replace(source);
        }
        void playerRef.current.seekTo(0);
        playerRef.current.play();
      } catch (e) {
        console.warn('[ekyc-id-react-native] could not play instruction audio', e);
      }
    },
    [language]
  );
}

/**
 * Hides the status bar while mounted (Flutter's immersiveSticky). The Android navigation bar is
 * left alone: hiding it needs expo-navigation-bar, which this package does not depend on.
 */
export function useFullScreen(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    StatusBar.setHidden(true, 'fade');
    return () => StatusBar.setHidden(false, 'fade');
  }, [enabled]);
}

/** Flutter mounts the camera view 500 ms after the screen, letting route transitions finish. */
export function useDelayedMount(delayMs = 500): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return ready;
}

/** Keeps the latest value of a prop readable from native-event callbacks. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useInsertionEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Calls the async user callback, logging errors, then runs `after` (Flutter's try/catch/finally). */
export async function runUserCallback(callback: () => Promise<void> | void, after: () => void): Promise<void> {
  try {
    await callback();
  } catch (e) {
    console.warn('[ekyc-id-react-native]', e);
  } finally {
    after();
  }
}
