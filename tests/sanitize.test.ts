import { describe, expect, it } from 'vitest';
import { escapeHtml, sanitizeHtml } from '../src/frontend/src/utils/sanitize';

describe('HTML Sanitizer (TypeScript)', () => {
  it('escapeHtml neutralizes HTML special characters', () => {
    const dirty = `<img src=x onerror="alert('xss')">&"`;
    const escaped = escapeHtml(dirty);
    expect(escaped).toBe('&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;&quot;');
    expect(escaped).not.toContain('<img');
  });

  it('sanitizeHtml falls back safely in non-DOM environments without leaving executable tags', () => {
    const out = sanitizeHtml('<script>alert(1)</script><b>Zone</b>');
    expect(out).not.toContain('<script>');
    expect(out).toContain('&lt;script&gt;');
  });
});
