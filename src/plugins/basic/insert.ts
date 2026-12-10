import { getPage } from '../../store/board';
import { BASE_STYLE } from '../../model/defaults';
import type { Point } from '../../model/types';
import { centeredBox, insertElement, makeElement, viewportCenter } from '../../sdk/api';
import type { DropHandler } from '../../sdk/types';
import type { EmbedElement, ImageElement } from './types';

export const IMAGE_URL_RE = /^https?:\/\/\S+\.(png|jpe?g|gif|webp|svg|avif)(\?\S*)?$/i;

function readAsDataURL(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function imageSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 400, h: img.naturalHeight || 300 });
    img.onerror = () => resolve({ w: 400, h: 300 });
    img.src = src;
  });
}

export async function insertImageSrc(src: string, at?: Point) {
  const { w: nw, h: nh } = await imageSize(src);
  const max = Math.min(640, getPage().width * 0.7);
  const scale = Math.min(1, max / nw, max / nh);
  const w = Math.round(nw * scale);
  const h = Math.round(nh * scale);
  insertElement(makeElement<ImageElement>('image', centeredBox(w, h, at), { ...BASE_STYLE, strokeWidth: 0 }, { src }));
}

export async function insertImageFile(file: File, at?: Point) {
  if (!file.type.startsWith('image/')) return;
  insertImageSrc(await readAsDataURL(file), at);
}

export function pickImageFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true;
  input.onchange = () => {
    const c = viewportCenter();
    [...(input.files ?? [])].forEach((f, i) => insertImageFile(f, { x: c.x + i * 30, y: c.y + i * 30 }));
  };
  input.click();
}

/** Normalises user input into an embeddable URL (adds protocol, converts YouTube/Vimeo links). */
export function normalizeEmbedUrl(raw: string): string {
  let url = raw.trim();
  if (!url) return '';
  const iframeSrc = /<iframe[^>]+src=["']([^"']+)["']/i.exec(url);
  if (iframeSrc) url = iframeSrc[1];
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
    if (host === 'youtu.be') return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (host === 'vimeo.com' && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname}`;
    return u.toString();
  } catch {
    return url;
  }
}

export function insertEmbed(rawUrl: string, at?: Point) {
  const url = normalizeEmbedUrl(rawUrl);
  if (!url) return;
  insertElement(makeElement<EmbedElement>('embed', centeredBox(760, 500, at), { ...BASE_STYLE, strokeWidth: 0 }, { url }));
}

/** Images and links dropped on the page. */
export const dropMedia: DropHandler = (data, at) => {
  const files = [...data.files].filter((f) => f.type.startsWith('image/'));
  if (files.length) {
    files.forEach((f, i) => insertImageFile(f, { x: at.x + i * 30, y: at.y + i * 30 }));
    return true;
  }
  const url = (data.getData('text/uri-list') || data.getData('text/plain')).trim();
  if (!/^https?:\/\//i.test(url)) return false;
  if (IMAGE_URL_RE.test(url)) insertImageSrc(url, at);
  else insertEmbed(url, at);
  return true;
};
