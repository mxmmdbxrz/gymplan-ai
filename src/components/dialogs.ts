/**
 * Dialogs that work on phones (native alerts) and on the web (browser dialogs,
 * because React Native's Alert does nothing in a browser).
 */
import { Alert, Platform } from 'react-native';

export function notify(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

export function confirm({
  title,
  message,
  confirmText = 'OK',
  cancelText = 'Cancel',
  destructive = false,
  onConfirm,
}: {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void;
}): void {
  if (Platform.OS === 'web') {
    if (window.confirm(message ? `${title}\n\n${message}` : title)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}

export interface Choice {
  text: string;
  destructive?: boolean;
  onPress: () => void;
}

/** Several options plus Cancel. On the web, each option is offered in turn. */
export function choose(title: string, message: string | undefined, choices: Choice[]): void {
  if (Platform.OS === 'web') {
    for (const choice of choices) {
      if (window.confirm(`${title}${message ? `\n\n${message}` : ''}\n\n${choice.text}?`)) {
        choice.onPress();
        return;
      }
    }
    return;
  }
  Alert.alert(title, message, [
    ...choices.map((c) => ({ text: c.text, style: c.destructive ? ('destructive' as const) : ('default' as const), onPress: c.onPress })),
    { text: 'Cancel', style: 'cancel' as const },
  ]);
}
