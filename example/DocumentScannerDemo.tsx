import {
  type DocumentScannerCameraOptions,
  type DocumentScannerResult,
  DocumentSide,
  type FrameStatus,
  Language,
  type ObjectDetectionObjectType,
  type ScannableDocument,
  defaultDocumentScannerCameraOptions,
} from 'ekyc-id-react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

// Document families the on-device model can recognise (the native SDK's label map), with the type
// of their back side where there is one.
const FAMILIES: { main: ObjectDetectionObjectType; back?: ObjectDetectionObjectType }[] = [
  { main: 'NATIONAL_ID_0', back: 'NATIONAL_ID_0_BACK' },
  { main: 'NATIONAL_ID_1', back: 'NATIONAL_ID_1_BACK' },
  { main: 'NATIONAL_ID_2', back: 'NATIONAL_ID_2_BACK' },
  { main: 'DRIVER_LICENSE_0', back: 'DRIVER_LICENSE_0_BACK' },
  { main: 'DRIVER_LICENSE_1', back: 'DRIVER_LICENSE_1_BACK' },
  { main: 'PASSPORT_KH_0' },
  { main: 'PASSPORT_KH_0_TOP' },
  { main: 'PASSPORT_INT' },
  { main: 'VEHICLE_REGISTRATION_0', back: 'VEHICLE_REGISTRATION_0_BACK' },
  { main: 'VEHICLE_REGISTRATION_1', back: 'VEHICLE_REGISTRATION_1_BACK' },
  { main: 'VEHICLE_REGISTRATION_2' },
  { main: 'SUPERFIT_0', back: 'SUPERFIT_0_BACK' },
  { main: 'COVID_19_VACCINATION_CARD_0', back: 'COVID_19_VACCINATION_CARD_0_BACK' },
  { main: 'COVID_19_VACCINATION_CARD_1', back: 'COVID_19_VACCINATION_CARD_1_BACK' },
];

/** What to scan for one family: nothing, the front, front then back, or the back alone. */
type Mode = 'off' | 'front' | 'both' | 'back';
const MODE_LABEL: Record<Mode, string> = { off: 'Off', front: 'Front', both: 'Front + back', back: 'Back only' };

export type DocumentDemoSettings = {
  modes: Partial<Record<ObjectDetectionObjectType, Mode>>;
  camera: DocumentScannerCameraOptions;
  language: Language;
};

export const defaultDocumentDemoSettings: DocumentDemoSettings = {
  modes: { NATIONAL_ID_0: 'both' },
  camera: defaultDocumentScannerCameraOptions,
  language: Language.EN,
};

export function scannableDocuments(settings: DocumentDemoSettings): ScannableDocument[] {
  return FAMILIES.flatMap(({ main, back }): ScannableDocument[] => {
    switch (settings.modes[main] ?? 'off') {
      case 'front':
        return [{ mainSide: main }];
      case 'both':
        return [{ mainSide: main, secondarySide: back }];
      case 'back':
        return back ? [{ mainSide: back }] : [];
      default:
        return [];
    }
  });
}

// Camera options the native bridges pass through (brightness limits are not, so they're left out).
type NumericOption = {
  key: keyof DocumentScannerCameraOptions;
  label: string;
  hint: string;
  step: number;
  min: number;
  max: number;
  percent?: boolean;
};

const NUMERIC_OPTIONS: NumericOption[] = [
  { key: 'minDocWidthPercentage', label: 'Min document width', hint: "Of the frame's shorter side; smaller asks to move closer", step: 0.05, min: 0.05, max: 1, percent: true },
  { key: 'maxDocWidthPercentage', label: 'Max document width', hint: "Of the frame's shorter side; larger asks to move away", step: 0.05, min: 0.05, max: 1, percent: true },
  { key: 'captureDurationCountDown', label: 'Capture countdown', hint: 'Seconds the document must stay found', step: 1, min: 0, max: 10 },
  { key: 'faceCropScale', label: 'Face crop scale', hint: 'Margin around the face on ID cards', step: 0.1, min: 1, max: 3 },
  { key: 'roiSize', label: 'ROI size', hint: 'Region of interest size', step: 10, min: 10, max: 300 },
];

const round = (n: number) => Math.round(n * 100) / 100;

export function DocumentScannerSettingsPanel({
  settings,
  onChange,
}: {
  settings: DocumentDemoSettings;
  onChange: (settings: DocumentDemoSettings) => void;
}) {
  const setMode = (main: ObjectDetectionObjectType, mode: Mode) =>
    onChange({ ...settings, modes: { ...settings.modes, [main]: mode } });

  const setCamera = (key: keyof DocumentScannerCameraOptions, value: number) =>
    onChange({ ...settings, camera: { ...settings.camera, [key]: value } });

  const docs = scannableDocuments(settings);
  const { minDocWidthPercentage: min, maxDocWidthPercentage: max } = settings.camera;

  return (
    <View style={styles.panel}>
      <Text style={styles.section}>Document scanner settings</Text>

      <Text style={styles.label}>Documents to scan</Text>
      {FAMILIES.map(({ main, back }) => {
        const modes: Mode[] = back ? ['off', 'front', 'both', 'back'] : ['off', 'front'];
        const current = settings.modes[main] ?? 'off';
        return (
          <View key={main} style={styles.row}>
            <Text style={styles.docName}>{main}</Text>
            <View style={styles.chips}>
              {modes.map((mode) => (
                <Chip key={mode} label={MODE_LABEL[mode]} selected={current === mode} onPress={() => setMode(main, mode)} />
              ))}
            </View>
          </View>
        );
      })}
      {docs.length === 0 && <Text style={styles.warning}>Pick at least one document.</Text>}

      <Text style={styles.label}>Camera options</Text>
      {NUMERIC_OPTIONS.map((option) => {
        const value = settings.camera[option.key];
        const change = (delta: number) =>
          setCamera(option.key, round(Math.min(option.max, Math.max(option.min, value + delta))));
        return (
          <View key={option.key} style={styles.row}>
            <View style={styles.flex}>
              <Text>{option.label}</Text>
              <Text style={styles.hint}>{option.hint}</Text>
            </View>
            <Chip label="−" onPress={() => change(-option.step)} />
            <Text style={styles.value}>{option.percent ? `${Math.round(value * 100)}%` : value}</Text>
            <Chip label="+" onPress={() => change(option.step)} />
          </View>
        );
      })}
      {min > max && <Text style={styles.warning}>Min width is above max width: nothing can be captured.</Text>}

      <Text style={styles.label}>Instruction language</Text>
      <View style={styles.chips}>
        {Object.values(Language).map((language) => (
          <Chip key={language} label={language} selected={settings.language === language} onPress={() => onChange({ ...settings, language })} />
        ))}
      </View>

      <View style={styles.chips}>
        <Chip label="Tablet preset (min 45%)" onPress={() => setCamera('minDocWidthPercentage', 0.45)} />
        <Chip label="Reset to defaults" onPress={() => onChange(defaultDocumentDemoSettings)} />
      </View>
    </View>
  );
}

/** Shown over the camera: what the scanner is looking for right now, and what it reports. */
export function DocumentScannerHud({
  settings,
  frameStatus,
  currentSide,
  countDown,
  onCancel,
}: {
  settings: DocumentDemoSettings;
  frameStatus: FrameStatus;
  currentSide: DocumentSide;
  countDown: number;
  onCancel: () => void;
}) {
  const docs = scannableDocuments(settings);
  // The native scanner reports the document type only with the final result, so on the second side
  // this lists every back that can follow the configured fronts.
  const lookingFor =
    currentSide === DocumentSide.MAIN
      ? docs.map((d) => d.mainSide)
      : docs.flatMap((d) => (d.secondarySide ? [d.secondarySide] : []));
  const { minDocWidthPercentage: min, maxDocWidthPercentage: max } = settings.camera;

  return (
    <View style={styles.hud} pointerEvents="box-none">
      <View style={styles.hudBox}>
        <Text style={styles.hudTitle}>
          {currentSide === DocumentSide.MAIN ? 'Side 1' : 'Side 2 (first side captured)'}
        </Text>
        <Text style={styles.hudText}>Looking for: {lookingFor.join(', ') || '—'}</Text>
        <Text style={[styles.hudText, statusColor(frameStatus)]}>
          Status: {frameStatus}
          {countDown > 0 ? `  (${countDown})` : ''}
        </Text>
        <Text style={styles.hudText}>
          Width {Math.round(min * 100)}–{Math.round(max * 100)}% · countdown {settings.camera.captureDurationCountDown}s
        </Text>
      </View>
      <Pressable style={styles.cancel} onPress={onCancel}>
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </View>
  );
}

function statusColor(status: FrameStatus) {
  if (status === 'DOCUMENT_FOUND') return { color: '#6f6' };
  if (status === 'DOCUMENT_NOT_FOUND' || status === 'INITIALIZING' || status === 'PREPARING') return { color: '#fff' };
  return { color: '#fc6' };
}

/** The scan result: detected type and group of each side, with the cropped images. */
export function DocumentResultView({ main, secondary }: { main: DocumentScannerResult; secondary?: DocumentScannerResult }) {
  return (
    <View>
      <Text style={styles.section}>Detected documents</Text>
      {[
        { title: 'Side 1', side: main },
        ...(secondary ? [{ title: 'Side 2', side: secondary }] : []),
      ].map(({ title, side }) => (
        <View key={title} style={styles.resultSide}>
          <Text style={styles.label}>
            {title}: {side.documentType}
          </Text>
          <Text style={styles.hint}>
            Group {side.documentGroup} · {Math.round(side.documentImage.size / 1024)} KB
          </Text>
          <Image source={{ uri: side.documentImage.uri }} style={styles.document} />
          {side.faceImage && <Image source={{ uri: side.faceImage.uri }} style={styles.face} />}
        </View>
      ))}
    </View>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={selected ? styles.chipTextSelected : undefined}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8 },
  section: { fontSize: 18, marginTop: 20 },
  label: { fontWeight: '600', marginTop: 8 },
  hint: { color: '#666', fontSize: 12 },
  warning: { color: '#c00' },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  flex: { flex: 1 },
  docName: { width: '100%', fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc' },
  chipSelected: { backgroundColor: '#235', borderColor: '#235' },
  chipTextSelected: { color: '#fff' },
  value: { minWidth: 44, textAlign: 'center' },
  hud: { flex: 1, justifyContent: 'space-between', padding: 16, paddingTop: 40 },
  hudBox: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8, padding: 10, gap: 2 },
  hudTitle: { color: '#fff', fontWeight: '600' },
  hudText: { color: '#fff', fontSize: 12 },
  cancel: { alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginBottom: 20 },
  cancelText: { color: '#fff' },
  resultSide: { gap: 4, marginTop: 8 },
  document: { width: '100%', aspectRatio: 1.58, resizeMode: 'contain' },
  face: { width: 120, height: 120, resizeMode: 'contain' },
});
