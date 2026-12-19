import {
  DocumentMinimalOverlay,
  type DocumentScannerResult,
  DocumentScannerView,
  EkycIDServices,
  FaceScannerOverlayMinimal,
  FaceScannerView,
  type LivenessDetectionResult,
  LivenessDetectionView,
  LivenessDetectionViewWithRandomPrompts,
  type LivenessFace,
  LivenessOverlayMinimal,
  requestCameraPermissionsAsync,
} from 'ekyc-id-react-native';
import { useState } from 'react';

import {
  type DocumentDemoSettings,
  DocumentResultView,
  DocumentScannerHud,
  DocumentScannerSettingsPanel,
  defaultDocumentDemoSettings,
  scannableDocuments,
} from './DocumentScannerDemo';
import { Button, Image, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

type Screen = 'menu' | 'document' | 'face' | 'liveness' | 'random';

type Result =
  | { kind: 'document'; main: DocumentScannerResult; secondary?: DocumentScannerResult }
  | { kind: 'face'; face: LivenessFace }
  | { kind: 'liveness'; result: LivenessDetectionResult; verification?: string };

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [result, setResult] = useState<Result>();
  const [apiURL, setApiURL] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState<string>();
  const [docSettings, setDocSettings] = useState<DocumentDemoSettings>(defaultDocumentDemoSettings);

  const open = async (next: Screen) => {
    setError(undefined);
    if (next === 'document' && scannableDocuments(docSettings).length === 0) {
      setError('Pick at least one document to scan.');
      return;
    }
    const permission = await requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Camera permission is required.');
      return;
    }
    if (next === 'random') {
      if (!apiURL || !apiKey) {
        setError('Enter the API URL and key to fetch random prompts.');
        return;
      }
      EkycIDServices.initialize({ apiURL, apiKey });
    }
    setResult(undefined);
    setScreen(next);
  };

  const done = (r: Result) => {
    setResult(r);
    setScreen('menu');
  };

  if (screen === 'document') {
    return (
      <DocumentScannerView
        options={{
          language: docSettings.language,
          scannableDocuments: scannableDocuments(docSettings),
          cameraOptions: docSettings.camera,
        }}
        onDocumentScanned={(main, secondary) => done({ kind: 'document', main, secondary })}
        renderOverlay={({ frameStatus, currentSide, countDown }) => (
          <>
            <DocumentMinimalOverlay options={{ language: docSettings.language }} frameStatus={frameStatus} currentSide={currentSide} />
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
              <DocumentScannerHud
                settings={docSettings}
                frameStatus={frameStatus}
                currentSide={currentSide}
                countDown={countDown}
                onCancel={() => setScreen('menu')}
              />
            </View>
          </>
        )}
      />
    );
  }

  if (screen === 'face') {
    return (
      <FaceScannerView
        options={{ useFrontCamera: true }}
        onFaceScanned={(face) => done({ kind: 'face', face })}
        renderOverlay={({ frameStatus, countDown }) => (
          <FaceScannerOverlayMinimal options={{ language: 'EN' }} frameStatus={frameStatus} countDown={countDown} />
        )}
      />
    );
  }

  if (screen === 'liveness') {
    return (
      <LivenessDetectionView
        onLivenessTestCompleted={(r) => done({ kind: 'liveness', result: r })}
        renderOverlay={(s) => (
          <LivenessOverlayMinimal
            options={{ language: 'EN', promptTimerCountDownSec: 5 }}
            frameStatus={s.frameStatus}
            progress={s.progress}
            promptTimer={s.countDown}
            isFocusing={s.isFocusing}
            activePrompt={s.activePrompt}
          />
        )}
      />
    );
  }

  if (screen === 'random') {
    return (
      <LivenessDetectionViewWithRandomPrompts
        options={{ recordVideo: true }}
        onLivenessTestCompleted={async (r) => {
          let verification: string;
          try {
            const verified = await EkycIDServices.verifyLiveness({ result: r });
            verification = `prompts match: ${verified.promptsMatch}`;
          } catch (e) {
            verification = `verification failed: ${String(e)}`;
          }
          done({ kind: 'liveness', result: r, verification });
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>EkycID React Native</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        {result && <ResultView result={result} />}
        <Button title="Document scanner" onPress={() => open('document')} />
        <Button title="Face scanner" onPress={() => open('face')} />
        <Button title="Liveness detection" onPress={() => open('liveness')} />

        <DocumentScannerSettingsPanel settings={docSettings} onChange={setDocSettings} />

        <Text style={styles.section}>Server-side APIs</Text>
        <TextInput style={styles.input} placeholder="API URL" value={apiURL} onChangeText={setApiURL} autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="API key" value={apiKey} onChangeText={setApiKey} autoCapitalize="none" secureTextEntry />
        <Button title="Liveness with random prompts" onPress={() => open('random')} />

      </ScrollView>
    </SafeAreaView>
  );
}

function ResultView({ result }: { result: Result }) {
  if (result.kind === 'document') {
    return <DocumentResultView main={result.main} secondary={result.secondary} />;
  }
  if (result.kind === 'face') {
    return (
      <View>
        <Text style={styles.section}>Face: {result.face.headDirection}</Text>
        <Image source={{ uri: result.face.image.uri }} style={styles.face} />
      </View>
    );
  }
  const { result: r, verification } = result;
  return (
    <View>
      <Text style={styles.section}>
        Liveness: {r.numberOfSuccessfulPrompts}/{r.prompts.length} prompts passed
      </Text>
      {verification && <Text>{verification}</Text>}
      {r.frontFace && <Image source={{ uri: r.frontFace.image.uri }} style={styles.face} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eee' },
  content: { padding: 20, gap: 10 },
  header: { fontSize: 24, marginBottom: 10 },
  section: { fontSize: 18, marginTop: 20 },
  input: { backgroundColor: '#fff', padding: 10, borderRadius: 4 },
  error: { color: '#c00' },
  face: { width: 160, height: 160, resizeMode: 'contain' },
});
