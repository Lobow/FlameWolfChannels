/**
 * Catalog app id -> Flaticon UIcons brand glyph (`fi-brands-*`, from
 * @flaticon/flaticon-uicons/css/brands). Apps missing from the set (Notion,
 * Claude, ChatGPT, custom apps) fall back to the favicon / initial.
 */
const BRAND_ICONS: Readonly<Record<string, string>> = {
  gmail: 'google',
  'google-calendar': 'google',
  'google-drive': 'google',
  'google-docs': 'google',
  'google-meet': 'google',
  'google-chat': 'google',
  'google-keep': 'google',
  youtube: 'youtube',
  whatsapp: 'whatsapp',
  telegram: 'telegram',
  messenger: 'facebook-messenger',
  discord: 'discord',
  slack: 'slack',
  teams: 'microsoft',
  outlook: 'microsoft',
  trello: 'trello',
  linkedin: 'linkedin',
  instagram: 'instagram',
  x: 'twitter-alt',
  github: 'github',
  gitlab: 'gitlab',
};

/** CSS class of the brand glyph for a catalog app, or undefined if there is none. */
export function brandIconClass(catalogId: string | undefined): string | undefined {
  const name = catalogId ? BRAND_ICONS[catalogId] : undefined;
  return name ? `fi-brands-${name}` : undefined;
}
