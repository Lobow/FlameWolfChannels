import { describe, expect, it } from 'vitest';
import { releaseHighlights } from './update.service';

describe('releaseHighlights', () => {
  const notes = [
    "## What's new",
    '',
    '- Account switches, **split** screen and `backup`',
    '- See [the docs](https://example.com)',
    '',
    '## Downloads',
    '- not a highlight',
  ].join('\n');

  it('returns the "What\'s new" bullets as plain text', () => {
    expect(releaseHighlights(notes)).toEqual(['Account switches, split screen and backup', 'See the docs']);
  });

  it('returns nothing for notes without the section', () => {
    expect(releaseHighlights('## Downloads\n- file.exe')).toEqual([]);
  });
});
