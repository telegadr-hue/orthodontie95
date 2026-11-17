'use strict';
// Gabarits HTML : interpolations échappées par défaut, raw() pour du HTML de confiance.
class Safe { constructor(s) { this.s = String(s); } toString() { return this.s; } }
const raw = (s) => new Safe(s == null ? '' : s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function val(v) {
  if (v == null || v === false) return '';
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(val).join('');
  return esc(v);
}
function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += val(values[i]) + strings[i + 1];
  return new Safe(out);
}
const attrs = (o) => raw(Object.entries(o).filter(([, v]) => v != null && v !== false)
  .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join(''));
module.exports = { html, raw, esc, Safe, attrs };
