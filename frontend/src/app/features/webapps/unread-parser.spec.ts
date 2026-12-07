import { describe, expect, it } from 'vitest';
import { parseUnreadFromTitle } from './unread-parser';

describe('parseUnreadFromTitle', () => {
  it.each([
    ['(3) WhatsApp', 3],
    ['Inbox (12) - me@gmail.com - Gmail', 12],
    ['[5] Telegram', 5],
    ['* Slack | general', 1],
    ['Google Drive', 0],
  ])('%s → %i', (title, expected) => {
    expect(parseUnreadFromTitle(title)).toBe(expected);
  });
});
