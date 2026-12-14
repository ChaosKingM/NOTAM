/**
 * Escapes plain text for safe insertion into HTML strings.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ALLOWED_TAGS = new Set([
  'b', 'strong', 'i', 'em', 'u', 'br', 'p', 'div', 'span',
  'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'a', 'small', 'code', 'pre', 'hr',
]);

const DROP_CONTENT_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math',
  'template', 'noscript', 'form', 'input', 'button', 'textarea', 'select',
]);

function isSafeUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || !/^(https?:|mailto:)/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

/**
 * Sanitizes untrusted HTML (such as KML <description> content) to prevent XSS.
 * Uses DOMParser when in a browser environment, falling back to plain-text escaping.
 */
export function sanitizeHtml(dirtyHtml: unknown): string {
  if (dirtyHtml === null || dirtyHtml === undefined) return '';
  const input = String(dirtyHtml).trim();
  if (!input) return '';

  if (typeof DOMParser === 'undefined' || typeof document === 'undefined') {
    return escapeHtml(input).replace(/\r?\n/g, '<br>');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(input, 'text/html');
  const cleanRoot = document.createElement('div');

  function sanitizeNode(node: ChildNode, parent: HTMLElement): void {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.appendChild(document.createTextNode(node.nodeValue || ''));
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return;
    }

    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (DROP_CONTENT_TAGS.has(tag)) {
      return;
    }

    if (ALLOWED_TAGS.has(tag)) {
      const cleanEl = document.createElement(tag);

      if (tag === 'a') {
        const href = el.getAttribute('href') || '';
        if (isSafeUrl(href)) {
          cleanEl.setAttribute('href', href.trim());
          cleanEl.setAttribute('target', '_blank');
          cleanEl.setAttribute('rel', 'noopener noreferrer');
        }
      }

      for (const child of Array.from(el.childNodes)) {
        sanitizeNode(child, cleanEl);
      }
      parent.appendChild(cleanEl);
    } else {
      for (const child of Array.from(el.childNodes)) {
        sanitizeNode(child, parent);
      }
    }
  }

  for (const child of Array.from(doc.body.childNodes)) {
    sanitizeNode(child, cleanRoot);
  }

  return cleanRoot.innerHTML;
}
