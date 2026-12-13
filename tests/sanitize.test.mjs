import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, sanitizeHtml } from '../src/frontend/js/utils/sanitize.js';

test('escapeHtml neutralizes HTML special characters', () => {
    const dirty = `<img src=x onerror="alert('xss')">&"`;
    const escaped = escapeHtml(dirty);
    assert.equal(escaped, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;&quot;');
    assert.ok(!escaped.includes('<img'));
});

test('sanitizeHtml falls back safely in non-DOM environments without leaving executable tags', () => {
    const out = sanitizeHtml('<script>alert(1)</script><b>Zone</b>');
    assert.ok(!out.includes('<script>'));
    assert.ok(out.includes('&lt;script&gt;'));
});
