// src/utils/sanitizeSvg.js
// Lightweight DOM-based SVG sanitizer to eliminate XSS from user-pasted SVG markup.

const BLOCKED_TAGS = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'link', 'meta', 'base'])

export function sanitizeSvg(rawSvg) {
  if (!rawSvg || typeof rawSvg !== 'string') return ''
  if (typeof DOMParser === 'undefined') return rawSvg

  const parser = new DOMParser()
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  if (!svg || doc.querySelector('parsererror')) return ''

  // Remove dangerous elements
  svg.querySelectorAll('*').forEach(el => {
    const tag = el.tagName.toLowerCase()
    if (BLOCKED_TAGS.has(tag)) {
      el.remove()
      return
    }
    // Strip inline event handlers and javascript:/data: URLs
    Array.from(el.attributes).forEach(attr => {
      const name = attr.name.toLowerCase()
      const val = attr.value.trim().toLowerCase()
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name)
      } else if ((name === 'href' || name === 'xlink:href' || name === 'src') && (val.startsWith('javascript:') || val.startsWith('data:'))) {
        el.removeAttribute(attr.name)
      }
    })
  })

  // Also strip attributes on root <svg>
  Array.from(svg.attributes).forEach(attr => {
    if (attr.name.toLowerCase().startsWith('on')) {
      svg.removeAttribute(attr.name)
    }
  })

  return new XMLSerializer().serializeToString(svg)
}
