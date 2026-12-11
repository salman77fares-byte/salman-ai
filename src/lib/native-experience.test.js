import { describe, it, expect } from 'bun:test';
import { photoAttachment } from './native-photos';
import { reminderPlan, notificationPath, REMINDER_IDS } from './local-notification-policy';

describe('Android image attachments', () => {
  it('keeps image content available for preview and sending', () => {
    const data = 'data:image/png;base64,aGVsbG8=';
    const photo = photoAttachment(data, 'png');
    expect(photo.url).toBe(data); expect(photo.base64).toBe(data); expect(photo.type).toBe('image/png');
  });
  it('rejects non-image native results', () => expect(() => photoAttachment('data:text/plain;base64,aGVsbG8=')).toThrow());
});
describe('light opt-in reminders', () => {
  it('schedules one reminder every three days, outside night hours', () => {
    const plan = reminderPlan(new Date(2026, 11, 11, 20, 16));
    expect(plan).toHaveLength(6);
    expect(plan.map(n => n.schedule.at.getDate())).toEqual([14, 17, 20, 23, 26, 29]);
    for (const n of plan) { expect(n.schedule.at.getHours()).toBe(18); expect(n.schedule.allowWhileIdle).toBe(false); }
    expect(plan.map(n => n.id)).toEqual(REMINDER_IDS);
  });
  it('opens only existing app destinations', () => {
    expect(notificationPath('/images')).toBe('/images'); expect(notificationPath('/gallery')).toBe('/gallery');
    expect(notificationPath('https://example.org')).toBe('/chat');
  });
});
