import { useBoard, getPage } from '../store/board';
import { BASE_STYLE, uid } from '../model/defaults';
import type { BoardElement, EmbedElement, ImageElement, Point } from '../model/types';

/** Imperative API exposed by the mounted Board (viewport helpers). */
export const boardApi = {
  viewportCenter: (): Point => {
    const p = getPage();
    return { x: p.width / 2, y: 400 };
  },
  zoomBy: (_factor: number) => {},
  zoomTo: (_zoom: number) => {},
  fit: () => {},
};

function placeAtCenter(w: number, h: number, at?: Point) {
  const c = at ?? boardApi.viewportCenter();
  return { x: c.x - w / 2, y: c.y - h / 2 };
}

function addAndSelect(el: BoardElement) {
  const s = useBoard.getState();
  s.addElements([el], { select: true });
  s.setTool('select');
  s.setSelection([el.id]);
}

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
  const page = getPage();
  const max = Math.min(640, page.width * 0.7);
  const scale = Math.min(1, max / nw, max / nh);
  const w = Math.round(nw * scale);
  const h = Math.round(nh * scale);
  const el: ImageElement = {
    id: uid(),
    type: 'image',
    ...placeAtCenter(w, h, at),
    w,
    h,
    rotation: 0,
    style: { ...BASE_STYLE, strokeWidth: 0 },
    src,
  };
  addAndSelect(el);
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
    const files = [...(input.files ?? [])];
    files.forEach((f, i) => {
      const c = boardApi.viewportCenter();
      insertImageFile(f, { x: c.x + i * 30, y: c.y + i * 30 });
    });
  };
  input.click();
}

/** Normalises user input into an embeddable URL (adds protocol, converts YouTube links). */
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
  const w = 760;
  const h = 500;
  const el: EmbedElement = {
    id: uid(),
    type: 'embed',
    ...placeAtCenter(w, h, at),
    w,
    h,
    rotation: 0,
    style: { ...BASE_STYLE, strokeWidth: 0 },
    url,
  };
  addAndSelect(el);
}

export const IMAGE_URL_RE = /^https?:\/\/\S+\.(png|jpe?g|gif|webp|svg|avif)(\?\S*)?$/i;

