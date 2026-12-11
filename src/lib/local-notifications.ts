import { Capacitor } from '@capacitor/core';
import { NOTIFICATION_KEY, REMINDER_IDS, reminderPlan } from './local-notification-policy';

export function supportsLocalNotifications() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications');
}
export function remindersEnabled() { return localStorage.getItem(NOTIFICATION_KEY) === 'true'; }

async function scheduleReminders() {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.createChannel({ id: 'salman-ideas', name: 'أفكار سلمان', description: 'اقتراحات خفيفة من سلمان', importance: 2, visibility: 1, vibration: false });
  const pending = await LocalNotifications.getPending();
  await LocalNotifications.cancel({ notifications: pending.notifications.filter(n => REMINDER_IDS.includes(n.id)).map(n => ({ id: n.id })) });
  await LocalNotifications.schedule({ notifications: reminderPlan(new Date()) });
}

export async function setLocalReminders(enabled: boolean): Promise<'enabled' | 'disabled' | 'denied' | 'unsupported'> {
  if (!supportsLocalNotifications()) return 'unsupported';
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  if (!enabled) {
    // Disable preference first so a failed native cancellation never re-enables scheduling.
    localStorage.setItem(NOTIFICATION_KEY, 'false');
    await LocalNotifications.cancel({ notifications: REMINDER_IDS.map(id => ({ id })) });
    return 'disabled';
  }
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
  if (permission.display !== 'granted') return 'denied';
  await scheduleReminders();
  localStorage.setItem(NOTIFICATION_KEY, 'true');
  return 'enabled';
}

export async function refreshLocalReminders() {
  if (!supportsLocalNotifications() || !remindersEnabled()) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  if ((await LocalNotifications.checkPermissions()).display !== 'granted') return;
  const pending = await LocalNotifications.getPending();
  if (!pending.notifications.some(n => REMINDER_IDS.includes(n.id))) await scheduleReminders();
}
