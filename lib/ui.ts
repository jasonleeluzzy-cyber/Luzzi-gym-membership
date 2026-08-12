import { Alert, Platform } from 'react-native';

export function xalert(title: string, msg?: string) {
  if (Platform.OS === 'web') {
    (globalThis as any).alert?.(msg ? `${title}\n\n${msg}` : title);
  } else {
    Alert.alert(title, msg);
  }
}

export function xconfirm(title: string, msg: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(!!(globalThis as any).confirm?.(`${title}\n\n${msg}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, msg, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'OK', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
