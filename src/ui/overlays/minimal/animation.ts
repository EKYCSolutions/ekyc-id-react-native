import { useEffect, useRef, useState } from 'react';
import { Easing } from 'react-native';

/** Flutter's Curves.easeInOutExpo is Cubic(1, 0, 0, 1). */
export const easeInOutExpo = Easing.bezier(1, 0, 0, 1);

/** Flutter's Interval(begin, end, curve): maps t into [begin, end] before applying the curve. */
export function interval(t: number, begin: number, end: number, curve: (t: number) => number = (x) => x): number {
  return curve(Math.min(1, Math.max(0, (t - begin) / (end - begin))));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

type Rgba = [number, number, number, number];

function parseColor(color: string): Rgba | undefined {
  const c = color.trim().toLowerCase();
  if (c === 'transparent') return [0, 0, 0, 0];
  const hex = /^#([0-9a-f]{3,8})$/.exec(c)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((h) => h + h).join('') : hex;
    const n = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), full.length === 8 ? n(6) / 255 : 1];
  }
  const fn = /^rgba?\(([^)]+)\)$/.exec(c)?.[1];
  if (fn) {
    const parts = fn.split(',').map((p) => parseFloat(p));
    return [parts[0], parts[1], parts[2], parts[3] ?? 1];
  }
  return undefined;
}

/** ColorTween: interpolates hex/rgb(a)/transparent colors; other formats switch at t = 0.5. */
export function lerpColor(a: string, b: string, t: number): string {
  const ca = parseColor(a);
  const cb = parseColor(b);
  if (!ca || !cb) return t < 0.5 ? a : b;
  const [r, g, bl, al] = ca.map((v, i) => lerp(v, cb[i], t));
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(bl)}, ${al.toFixed(3)})`;
}

export function withOpacity(color: string, opacity: number): string {
  const c = parseColor(color);
  if (!c) return color;
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(c[3] * opacity).toFixed(3)})`;
}

/**
 * Like Flutter's AnimationController.animateTo: returns a value in [0, 1] that animates linearly
 * towards `target` over `duration * |delta|`, re-rendering each frame. `onComplete` fires when done.
 */
export function useAnimatedValue(
  target: number,
  durationMs: number,
  onComplete?: () => void,
  initial = target,
  /** Changing this restarts the animation even when `target` is unchanged. */
  restartKey: unknown = undefined
): number {
  const [value, setValue] = useState(initial);
  const valueRef = useRef(initial);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const from = valueRef.current;
    const span = Math.abs(target - from) * durationMs;
    if (span === 0) {
      valueRef.current = target;
      setValue(target);
      onCompleteRef.current?.();
      return;
    }
    const start = Date.now();
    let frame = requestAnimationFrame(function step() {
      const t = Math.min(1, (Date.now() - start) / span);
      valueRef.current = lerp(from, target, t);
      setValue(valueRef.current);
      if (t < 1) {
        frame = requestAnimationFrame(step);
      } else {
        onCompleteRef.current?.();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, restartKey]);

  return value;
}
