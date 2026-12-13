import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export function PlatformNotSupported({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.container, style]}>
      <Text>Platform not supported.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
