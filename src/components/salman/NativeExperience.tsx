import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { supportsLocalNotifications, refreshLocalReminders } from '@/lib/local-notifications';
import { notificationPath } from '@/lib/local-notification-policy';

export function NativeExperience() {
  const navigate = useNavigate();
  useEffect(() => {
    if (!supportsLocalNotifications()) return;
    let disposed = false;
    const cleanups: Array<() => void> = [];
    void (async () => {
      const [{ App }, { LocalNotifications }] = await Promise.all([
        import('@capacitor/app'), import('@capacitor/local-notifications'),
      ]);
      if (disposed) return;
      const action = await LocalNotifications.addListener('localNotificationActionPerformed', event => {
        void navigate({ to: notificationPath(event.notification.extra?.path) });
      });
      if (disposed) { void action.remove(); return; }
      cleanups.push(() => void action.remove());
      const resume = await App.addListener('appStateChange', event => {
        if (event.isActive) void refreshLocalReminders().catch(() => undefined);
      });
      if (disposed) { void resume.remove(); return; }
      cleanups.push(() => void resume.remove());
      await refreshLocalReminders();
    })().catch(() => undefined);
    return () => { disposed = true; cleanups.forEach(remove => remove()); };
  }, [navigate]);
  return null;
}
