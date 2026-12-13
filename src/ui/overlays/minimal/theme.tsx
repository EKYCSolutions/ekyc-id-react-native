import { createContext, type ReactNode, useContext } from 'react';

// Mirrors ekyc-id-flutter/lib/src/ui/overlays/minimal/theme.dart. Colors are CSS color strings.

export type MinimalOverlayThemeData = {
  promptIconColor: string;
  promptTextColor: string;
  backgroundColor: string;
  progressRingColor: string;
  progressRingActiveColor: string;
  backgroundActiveColor: string;
  viewFinderBorderColor: string;
  viewFinderBorderActiveColor: string;
  timerIconColor: string;
  timerTextColor: string;
  timerProgressBarFullColor: string;
  timerProgressBarEmptyColor: string;
  timerProgressBarBackgroundColor: string;
  livenessInstructionTextColor: string;
  livenessInstructionBackgroundColor: string;
  documentScannerInstructionTextColor: string;
  documentScannerInstructionBackgroundColor: string;
  dotWidth: number;
  scannerRingSize: number;
  scannerInnerRingSize: number;
};

// Flutter's Colors.green / Colors.red are Material 500 shades.
export const kMinimalOverlayThemeDefault: MinimalOverlayThemeData = {
  promptIconColor: '#FFFFFF',
  promptTextColor: '#FFFFFF',
  backgroundActiveColor: '#000000',
  backgroundColor: 'rgba(0, 0, 0, 0.4)',
  progressRingColor: '#FFFFFF',
  progressRingActiveColor: '#4CAF50',
  viewFinderBorderColor: '#FFFFFF',
  viewFinderBorderActiveColor: 'rgba(0, 0, 0, 0)',
  timerIconColor: '#FFFFFF',
  timerTextColor: '#FFFFFF',
  timerProgressBarEmptyColor: '#F44336',
  timerProgressBarFullColor: '#4CAF50',
  timerProgressBarBackgroundColor: 'rgba(255, 255, 255, 0.3)',
  livenessInstructionTextColor: '#000000',
  livenessInstructionBackgroundColor: 'rgba(255, 255, 255, 0.7)',
  documentScannerInstructionTextColor: '#FFFFFF',
  documentScannerInstructionBackgroundColor: 'rgba(0, 0, 0, 0.7)',
  scannerRingSize: 50,
  scannerInnerRingSize: 30,
  dotWidth: 3,
};

const ThemeContext = createContext<MinimalOverlayThemeData>(kMinimalOverlayThemeDefault);

/** Provides theme data to minimal overlays below it; partial data is merged over the defaults. */
export function MinimalOverlayTheme({
  data,
  children,
}: {
  data?: Partial<MinimalOverlayThemeData>;
  children: ReactNode;
}) {
  const parent = useContext(ThemeContext);
  return <ThemeContext.Provider value={{ ...parent, ...data }}>{children}</ThemeContext.Provider>;
}

export function useMinimalOverlayTheme(): MinimalOverlayThemeData {
  return useContext(ThemeContext);
}
