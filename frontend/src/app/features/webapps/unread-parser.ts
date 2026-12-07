/**
 * Extracts the unread counter most web apps expose in the page title,
 * e.g. "(3) WhatsApp", "Inbox (12) - me@gmail.com", "Slack | 4 new items".
 */
export function parseUnreadFromTitle(title: string): number {
  const match = title.match(/\((\d{1,5})\+?\)/) ?? title.match(/\[(\d{1,5})\]/);
  if (match) return Number(match[1]);
  return /^\*\s|•/.test(title) ? 1 : 0;
}
