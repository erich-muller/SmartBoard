import { create } from 'zustand';
import type { BoardDocument, BoardElement, Page, Point, Style } from '../model/types';
import { createDocument, createPage, uid } from '../model/defaults';
import type { SnapGuide } from '../model/geometry';
import { getElementDef, getTool } from '../core/registry';

const HISTORY_LIMIT = 120;
const MAX_ZOOM = 4;
const MIN_ZOOM = 0.2;

/** Transient visuals drawn above the page while a gesture is in progress. */
export type Draft =
  | { kind: 'stroke'; points: number[][]; style: Style; thinning: number; simulatePressure: boolean }
  | { kind: 'marquee'; x: number; y: number; w: number; h: number }
  | { kind: 'lasso'; points: Point[] }
  | { kind: 'eraser'; x: number; y: number; r: number }
  | { kind: 'label'; x: number; y: number; text: string }
  | { kind: 'path'; nodes: { x: number; y: number; cpIn?: Point; cpOut?: Point }[]; current: Point; style: Style; closed: boolean }
  | { kind: 'preview'; element: BoardElement };

export type ElementPatch = Partial<BoardElement> | ((el: BoardElement) => Partial<BoardElement>);

export interface BoardState {
  doc: BoardDocument;
  pageId: string;
  workspace: string;
  tool: string;
  /** Per-tool style overrides (merged over the tool defaults). */
  toolStyles: Record<string, Partial<Style>>;
  /** Per-tool option overrides (merged over the tool default props). */
  toolProps: Record<string, Record<string, unknown>>;
  vertexEditId: string | null;
  selectedIds: string[];
  editingId: string | null;
  interactingId: string | null;
  zoom: number;
  guides: SnapGuide[];
  draft: Draft | null;
  past: BoardDocument[];
  future: BoardDocument[];
  clipboard: BoardElement[];
  /** Id of the open dialog (shell or plugin defined). */
  dialog: string | null;

  setWorkspace: (id: string) => void;
  setTool: (tool: string) => void;
  setToolStyle: (tool: string, patch: Partial<Style>) => void;
  setToolProps: (tool: string, patch: Record<string, unknown>) => void;
  setVertexEditId: (id: string | null) => void;
  setZoom: (zoom: number) => void;
  setDialog: (dialog: string | null) => void;
  setGuides: (guides: SnapGuide[]) => void;
  setDraft: (draft: Draft | null) => void;

  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  loadDocument: (doc: BoardDocument) => void;
  setTitle: (title: string) => void;

  setPage: (id: string) => void;
  addPage: (afterId?: string) => void;
  duplicatePage: (id: string) => void;
  deletePage: (id: string) => void;
  movePage: (id: string, delta: number) => void;
  updatePage: (id: string, patch: Partial<Page>, opts?: { history?: boolean }) => void;

  addElements: (els: BoardElement[], opts?: { select?: boolean; history?: boolean }) => void;
  updateElements: (ids: string[], patch: ElementPatch) => void;
  deleteElements: (ids: string[], opts?: { history?: boolean }) => void;
  setSelection: (ids: string[]) => void;
  /** Starts in-place editing. `docBefore` is passed when the element was just created. */
  beginEdit: (id: string, docBefore?: BoardDocument) => void;
  endEdit: () => void;
  setInteracting: (id: string | null) => void;
  applyStyle: (patch: Partial<Style>) => void;
  reorder: (mode: 'front' | 'back' | 'forward' | 'backward') => void;
  toggleLock: () => void;
  duplicateSelection: () => void;
  copySelection: () => void;
  paste: () => void;
}

function mapPage(doc: BoardDocument, pageId: string, fn: (p: Page) => Page): BoardDocument {
  return { ...doc, pages: doc.pages.map((p) => (p.id === pageId ? fn(p) : p)) };
}

function cloneElements(els: BoardElement[], offset: number): BoardElement[] {
  return els.map((el) => ({ ...structuredClone(el), id: uid(), x: el.x + offset, y: el.y + offset }));
}

const initialDoc = createDocument();

let editSession: { id: string; docBefore: BoardDocument; snapshot: string } | null = null;

export const useBoard = create<BoardState>()((set, get) => ({
  doc: initialDoc,
  pageId: initialDoc.pages[0].id,
  workspace: 'general',
  tool: 'pen',
  toolStyles: {},
  toolProps: {},
  vertexEditId: null,
  selectedIds: [],
  editingId: null,
  interactingId: null,
  zoom: 1,
  guides: [],
  draft: null,
  past: [],
  future: [],
  clipboard: [],
  dialog: null,

  setWorkspace: (workspace) => set({ workspace }),
  setTool: (tool) => {
    const prev = get().tool;
    get().endEdit();
    if (prev !== tool) getTool(prev)?.handler?.onDeactivate?.();
    const keepSelection = tool === 'select' || tool === 'text';
    set({
      tool,
      selectedIds: keepSelection ? get().selectedIds : [],
      interactingId: null,
      vertexEditId: null,
      draft: null,
    });
  },
  setToolStyle: (tool, patch) =>
    set((s) => ({ toolStyles: { ...s.toolStyles, [tool]: { ...s.toolStyles[tool], ...patch } } })),
  setToolProps: (tool, patch) =>
    set((s) => ({ toolProps: { ...s.toolProps, [tool]: { ...s.toolProps[tool], ...patch } } })),
  setVertexEditId: (vertexEditId) => set({ vertexEditId }),
  setZoom: (zoom) => set({ zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)) }),
  setDialog: (dialog) => set({ dialog }),
  setGuides: (guides) => set({ guides }),
  setDraft: (draft) => set({ draft }),

  pushHistory: () =>
    set((s) => ({ past: [...s.past.slice(-HISTORY_LIMIT + 1), s.doc], future: [] })),
  undo: () => {
    get().endEdit();
    const { past, doc, future, pageId } = get();
    if (!past.length) return;
    const prev = past[past.length - 1];
    set({
      doc: prev,
      past: past.slice(0, -1),
      future: [doc, ...future],
      selectedIds: [],
      vertexEditId: null,
      pageId: prev.pages.some((p) => p.id === pageId) ? pageId : prev.pages[0].id,
    });
  },
  redo: () => {
    get().endEdit();
    const { past, doc, future, pageId } = get();
    if (!future.length) return;
    const next = future[0];
    set({
      doc: next,
      past: [...past, doc],
      future: future.slice(1),
      selectedIds: [],
      vertexEditId: null,
      pageId: next.pages.some((p) => p.id === pageId) ? pageId : next.pages[0].id,
    });
  },
  loadDocument: (doc) => {
    editSession = null;
    set({
      doc,
      pageId: doc.pages[0].id,
      past: [],
      future: [],
      selectedIds: [],
      editingId: null,
      interactingId: null,
      vertexEditId: null,
    });
  },
  setTitle: (title) => set((s) => ({ doc: { ...s.doc, title } })),

  setPage: (pageId) => {
    get().endEdit();
    set({ pageId, selectedIds: [], interactingId: null, vertexEditId: null });
  },
  addPage: (afterId) => {
    const { doc, pageId } = get();
    get().pushHistory();
    const ref = doc.pages.find((p) => p.id === (afterId ?? pageId)) ?? doc.pages[0];
    const page = createPage(
      {
        width: ref.width,
        height: ref.infinite ? 1800 : ref.height,
        infinite: ref.infinite,
        background: { ...ref.background },
      },
      doc.pages.length + 1,
    );
    const idx = doc.pages.indexOf(ref);
    const pages = [...doc.pages];
    pages.splice(idx + 1, 0, page);
    set({ doc: { ...doc, pages }, pageId: page.id, selectedIds: [] });
  },
  duplicatePage: (id) => {
    const { doc } = get();
    const src = doc.pages.find((p) => p.id === id);
    if (!src) return;
    get().pushHistory();
    const copy: Page = { ...structuredClone(src), id: uid(), name: `${src.name} (cópia)` };
    copy.elements = copy.elements.map((e) => ({ ...e, id: uid() }));
    const pages = [...doc.pages];
    pages.splice(doc.pages.indexOf(src) + 1, 0, copy);
    set({ doc: { ...doc, pages }, pageId: copy.id, selectedIds: [] });
  },
  deletePage: (id) => {
    const { doc, pageId } = get();
    if (doc.pages.length <= 1) return;
    get().pushHistory();
    const idx = doc.pages.findIndex((p) => p.id === id);
    const pages = doc.pages.filter((p) => p.id !== id);
    const nextId = id === pageId ? pages[Math.max(0, idx - 1)].id : pageId;
    set({ doc: { ...doc, pages }, pageId: nextId, selectedIds: [] });
  },
  movePage: (id, delta) => {
    const { doc } = get();
    const idx = doc.pages.findIndex((p) => p.id === id);
    const to = idx + delta;
    if (idx < 0 || to < 0 || to >= doc.pages.length) return;
    get().pushHistory();
    const pages = [...doc.pages];
    const [p] = pages.splice(idx, 1);
    pages.splice(to, 0, p);
    set({ doc: { ...doc, pages } });
  },
  updatePage: (id, patch, opts) => {
    if (opts?.history) get().pushHistory();
    set((s) => ({ doc: mapPage(s.doc, id, (p) => ({ ...p, ...patch })) }));
  },

  addElements: (els, opts) => {
    if (opts?.history !== false) get().pushHistory();
    set((s) => ({
      doc: mapPage(s.doc, s.pageId, (p) => ({ ...p, elements: [...p.elements, ...els] })),
      selectedIds: opts?.select ? els.map((e) => e.id) : s.selectedIds,
    }));
  },
  updateElements: (ids, patch) => {
    if (!ids.length) return;
    const target = new Set(ids);
    set((s) => ({
      doc: mapPage(s.doc, s.pageId, (p) => ({
        ...p,
        elements: p.elements.map((el) => {
          if (!target.has(el.id)) return el;
          const change = typeof patch === 'function' ? patch(el) : patch;
          return { ...el, ...change } as BoardElement;
        }),
      })),
    }));
  },
  deleteElements: (ids, opts) => {
    if (!ids.length) return;
    if (opts?.history !== false) get().pushHistory();
    const del = new Set(ids);
    set((s) => ({
      doc: mapPage(s.doc, s.pageId, (p) => ({ ...p, elements: p.elements.filter((e) => !del.has(e.id)) })),
      selectedIds: s.selectedIds.filter((id) => !del.has(id)),
      editingId: s.editingId && del.has(s.editingId) ? null : s.editingId,
      interactingId: s.interactingId && del.has(s.interactingId) ? null : s.interactingId,
      vertexEditId: s.vertexEditId && del.has(s.vertexEditId) ? null : s.vertexEditId,
    }));
  },
  setSelection: (selectedIds) =>
    set((s) => ({
      selectedIds,
      interactingId: s.interactingId && selectedIds.includes(s.interactingId) ? s.interactingId : null,
      vertexEditId: s.vertexEditId && selectedIds.includes(s.vertexEditId) ? s.vertexEditId : null,
    })),
  beginEdit: (id, docBefore) => {
    const prev = get().editingId;
    if (prev && prev !== id) get().endEdit();
    const el = selectPage(get()).elements.find((e) => e.id === id);
    if (!el || !getElementDef(el.type)?.editable) return;
    editSession = { id, docBefore: docBefore ?? get().doc, snapshot: docBefore ? '' : JSON.stringify(el) };
    set({ editingId: id, selectedIds: [id], interactingId: null });
  },
  endEdit: () => {
    const session = editSession;
    editSession = null;
    if (!get().editingId) return;
    set({ editingId: null });
    if (!session) return;
    const el = selectPage(get()).elements.find((e) => e.id === session.id);
    const editable = el && getElementDef(el.type)?.editable;
    if (!el || !editable) return;
    const commit = () => set((s) => ({ past: [...s.past.slice(-HISTORY_LIMIT + 1), session.docBefore], future: [] }));
    if (editable.isEmpty(el)) {
      get().deleteElements([el.id], { history: false });
      if (session.snapshot) commit();
    } else if (JSON.stringify(el) !== session.snapshot) {
      commit();
    }
  },
  setInteracting: (interactingId) => set({ interactingId }),
  applyStyle: (patch) => {
    const { selectedIds } = get();
    if (!selectedIds.length) return;
    get().pushHistory();
    get().updateElements(selectedIds, (el) => ({ style: { ...el.style, ...patch } }));
  },
  reorder: (mode) => {
    const { selectedIds, doc, pageId } = get();
    if (!selectedIds.length) return;
    get().pushHistory();
    const sel = new Set(selectedIds);
    const page = doc.pages.find((p) => p.id === pageId)!;
    let els = [...page.elements];
    if (mode === 'front') els = [...els.filter((e) => !sel.has(e.id)), ...els.filter((e) => sel.has(e.id))];
    else if (mode === 'back') els = [...els.filter((e) => sel.has(e.id)), ...els.filter((e) => !sel.has(e.id))];
    else if (mode === 'forward') {
      for (let i = els.length - 2; i >= 0; i--) {
        if (sel.has(els[i].id) && !sel.has(els[i + 1].id)) [els[i], els[i + 1]] = [els[i + 1], els[i]];
      }
    } else {
      for (let i = 1; i < els.length; i++) {
        if (sel.has(els[i].id) && !sel.has(els[i - 1].id)) [els[i], els[i - 1]] = [els[i - 1], els[i]];
      }
    }
    set({ doc: mapPage(doc, pageId, (p) => ({ ...p, elements: els })) });
  },
  toggleLock: () => {
    const { selectedIds } = get();
    if (!selectedIds.length) return;
    const els = selectPage(get()).elements.filter((e) => selectedIds.includes(e.id));
    const lock = !els.every((e) => e.locked);
    get().pushHistory();
    get().updateElements(selectedIds, { locked: lock });
  },
  duplicateSelection: () => {
    const { selectedIds } = get();
    const els = selectPage(get()).elements.filter((e) => selectedIds.includes(e.id));
    if (!els.length) return;
    get().addElements(cloneElements(els, 24), { select: true });
  },
  copySelection: () => {
    const { selectedIds } = get();
    set({ clipboard: structuredClone(selectPage(get()).elements.filter((e) => selectedIds.includes(e.id))) });
  },
  paste: () => {
    const { clipboard } = get();
    if (!clipboard.length) return;
    const els = cloneElements(clipboard, 24);
    set({ clipboard: els });
    get().addElements(els, { select: true });
    get().setTool('select');
  },
}));

/** Convenience selector for the active page. */
export const selectPage = (s: BoardState): Page =>
  s.doc.pages.find((p) => p.id === s.pageId) ?? s.doc.pages[0];

export const getPage = () => selectPage(useBoard.getState());

export function findElement(id: string): BoardElement | undefined {
  return getPage().elements.find((e) => e.id === id);
}
