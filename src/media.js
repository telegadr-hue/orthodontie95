'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');
// Petite instance (512 Mo) : un seul fil de traitement d'image et pas de cache, pour limiter la mémoire
sharp.concurrency(1);
sharp.cache(false);
const config = require('./config');
const { db } = require('./db');
const { html, raw, attrs } = require('./html');

const WIDTHS = [480, 960, 1440, 1920];
const FORMATS = [
  ['avif', (s) => s.avif({ quality: 50, effort: 2 })],
  ['webp', (s) => s.webp({ quality: 74 })],
  ['jpg', (s) => s.jpeg({ quality: 80, progressive: true, mozjpeg: true })],
];
const MAX_UPLOAD = 25 * 1024 * 1024;

function slugify(s) {
  return String(s || 'photo').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'photo';
}

async function ingest(buffer, { name, alt = '', focal = '50% 50%', user } = {}) {
  const img = sharp(buffer, { failOn: 'error' }).rotate();
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error('Image illisible');
  // Dimensions après rotation EXIF
  const swap = meta.orientation && meta.orientation >= 5;
  const width = swap ? meta.height : meta.width;
  const height = swap ? meta.width : meta.height;
  const slug = `${slugify(name)}-${crypto.randomBytes(4).toString('hex')}`;
  const widths = WIDTHS.filter((w) => w < width);
  if (!widths.length || width - widths[widths.length - 1] > 200) widths.push(Math.min(width, 2400));
  for (const w of widths) {
    const base = sharp(buffer).rotate().resize({ width: w, withoutEnlargement: true });
    for (const [ext, fn] of FORMATS) {
      await fn(base.clone()).toFile(path.join(config.mediaDir, `${slug}-${w}.${ext}`));
    }
  }
  const info = db.prepare('INSERT INTO media (slug, original_name, width, height, widths, alt, focal, created_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(slug, name || null, width, height, JSON.stringify(widths), alt, focal, user || null);
  return getMedia(info.lastInsertRowid);
}

const cache = new Map();
function getMedia(id) {
  if (id == null || id === '') return null;
  const row = db.prepare('SELECT * FROM media WHERE id = ?').get(Number(id));
  if (!row) return null;
  row.widths = JSON.parse(row.widths);
  return row;
}

function removeMediaFiles(m) {
  for (const w of m.widths) for (const [ext] of FORMATS) {
    try { fs.unlinkSync(path.join(config.mediaDir, `${m.slug}-${w}.${ext}`)); } catch { /* déjà supprimé */ }
  }
}

function srcset(m, ext) {
  return m.widths.map((w) => `/media/${m.slug}-${w}.${ext} ${w}w`).join(', ');
}

/**
 * <picture> responsive. opts: sizes, alt, className, eager, focal (override), ratio (ex. "4/5")
 */
function picture(m, opts = {}) {
  if (!m) return html``;
  const sizes = opts.sizes || '100vw';
  const largest = m.widths[m.widths.length - 1];
  const fallback = m.widths.find((w) => w >= 960) || largest;
  const style = `object-position:${opts.focal || m.focal}` + (opts.ratio ? `;aspect-ratio:${opts.ratio}` : '');
  return html`<picture${attrs({ class: opts.pictureClass })}>
<source type="image/avif" srcset="${srcset(m, 'avif')}" sizes="${sizes}">
<source type="image/webp" srcset="${srcset(m, 'webp')}" sizes="${sizes}">
<img src="/media/${m.slug}-${fallback}.jpg" srcset="${srcset(m, 'jpg')}" sizes="${sizes}"${attrs({
    alt: opts.alt != null ? opts.alt : m.alt,
    width: m.width, height: m.height,
    class: opts.className,
    style,
    loading: opts.eager ? 'eager' : 'lazy',
    decoding: opts.eager ? 'sync' : 'async',
    fetchpriority: opts.eager ? 'high' : null,
  })}></picture>`;
}

function mediaUrl(m, minWidth = 1200, ext = 'jpg') {
  if (!m) return '';
  const w = m.widths.find((x) => x >= minWidth) || m.widths[m.widths.length - 1];
  return `/media/${m.slug}-${w}.${ext}`;
}

module.exports = { ingest, getMedia, picture, mediaUrl, removeMediaFiles, MAX_UPLOAD, cache, raw };
