// src/utils/alert.js
// React Native's Alert.alert does nothing on web — it silently no-ops.
// This wrapper falls back to window.alert / window.confirm on web,
// and uses the real native Alert on iOS/Android.

import { Alert, Platform } from 'react-native';

// Simple info alert — one message, one OK dismiss
export function showAlert(title, message) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
}

// Confirm / destructive action — two choices (Cancel + Confirm)
// onConfirm runs only if the user confirms
export function confirmAlert(title, message, confirmLabel, onConfirm) {
  if (Platform.OS === 'web') {
    const ok = window.confirm(`${title}\n\n${message}`);
    if (ok) onConfirm();
  } else {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: onConfirm },
    ]);
  }
}

// Multi-choice alert (e.g. decline reasons) — options is an array of
// { label, onPress }. On web this falls back to a numbered window.prompt
// since browsers can't show custom multi-button dialogs.
export function chooseAlert(title, message, options) {
  if (Platform.OS === 'web') {
    const list = options.map((o, i) => `${i + 1}. ${o.label}`).join('\n');
    const input = window.prompt(`${title}\n${message}\n\n${list}\n\nType a number:`);
    const idx = parseInt(input, 10) - 1;
    if (options[idx]) options[idx].onPress();
  } else {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      ...options.map((o) => ({ text: o.label, onPress: o.onPress })),
    ]);
  }
}
