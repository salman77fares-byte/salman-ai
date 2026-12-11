export const NOTIFICATION_KEY = 'salman-local-notifications';
export const REMINDER_IDS = [71001, 71002, 71003, 71004, 71005, 71006];
const IDEAS = [
  { body: 'لديك فكرة؟ اسألني عنها ولنطوّرها معاً.', path: '/chat' },
  { body: 'يمكنك الآن تحويل وصفك إلى صورة جديدة.', path: '/images' },
  { body: 'اسألني عن خطة بسيطة لتنظيم يومك.', path: '/chat' },
  { body: 'صورك المحفوظة تنتظرك في مكتبة الصور.', path: '/gallery' },
  { body: 'هل تحتاج إلى كتابة نص أو مراجعة كود؟ أنا هنا.', path: '/chat' },
  { body: 'جرّب فكرة إبداعية جديدة اليوم مع سلمان.', path: '/chat' },
];

// Opt-in, one quiet reminder every three days at 18:00 local time, never exact alarms.
export function reminderPlan(now: Date) {
  return REMINDER_IDS.map((id, index) => {
    const at = new Date(now);
    at.setDate(at.getDate() + (index + 1) * 3);
    at.setHours(18, 0, 0, 0);
    const idea = IDEAS[index] ?? IDEAS[0];
    return { id, title: 'Salman AI', body: idea?.body ?? '',
      schedule: { at, allowWhileIdle: false },
      channelId: 'salman-ideas', extra: { path: idea?.path ?? '/chat' },
    };
  });
}

export function notificationPath(path: unknown): '/chat' | '/images' | '/gallery' {
  return path === '/images' || path === '/gallery' ? path : '/chat';
}
