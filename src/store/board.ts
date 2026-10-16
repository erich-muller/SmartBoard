import { create } from 'zustand';
import type {
  BezierNode, BoardDocument, BoardElement, CalculatorState, CircuitElement, CircuitKind, Discipline, InstrumentsState, MechanicsKind, OpticKind, Page, PlaneKind, Point, ProtractorState, RulerState, ShapeKind, SolidKind, Style, ToolId,
} from '../model/types';
import { createDocument, createPage, DEFAULT_TOOL_STYLES, uid } from '../model/defaults';
import type { SnapGuide } from '../model/geometry';
import { finishActiveBezier } from '../tools/bezier';
import { finishActiveWire } from '../tools/physics';

const HISTORY_LIMIT = 120;

export type DialogId =
  | 'page'
  | 'embed'
  | 'periodic-table'
  | 'reactions'
  | 'glassware'
  | null;

export type Draft =
  | { kind: 'stroke'; points: number[][]; style: Style; thinning: number; simulatePressure: boolean }
  | { kind: 'marquee'; x: number; y: number; w: number; h: number }
  | { kind: 'lasso'; points: Point[] }
  | { kind: 'eraser'; x: number; y: number; r: number }
  | { kind: 'rotation'; x: number; y: number; angle: number }
  | { kind: 'bezier'; nodes: BezierNode[]; current: Point; style: Style; closed: boolean }
  | { kind: 'shapeRecognition'; preview: BoardElement; originalPoints: number[][] };

export type ElementPatch = Partial<BoardElement> | ((el: BoardElement) => Partial<BoardElement>);

export interface BoardState {
  doc: BoardDocument;
  pageId: string;
  discipline: Discipline;
  tool: ToolId;
  shapeKind: ShapeKind;
  polygonSides: number;
  solidKind: SolidKind;
  circuitKind: CircuitKind;
  opticKind: OpticKind;
  mechanicsKind: MechanicsKind;
  planeKind: PlaneKind;
  vertexEditId: string | null;
  toolStyles: Record<ToolId, Style>;
  selectedIds: string[];
  editingId: string | null;
  interactingId: string | null;
  zoom: number;
  guides: SnapGuide[];
  draft: Draft | null;
  past: BoardDocument[];
  future: BoardDocument[];
  clipboard: BoardElement[];
  dialog: DialogId;
  calculator: CalculatorState;
  instruments: InstrumentsState;

  setDiscipline: (discipline: Discipline) => void;
  setTool: (tool: ToolId) => void;
  setShapeKind: (kind: ShapeKind) => void;
  setPolygonSides: (sides: number) => void;
  setSolidKind: (kind: SolidKind) => void;
  setCircuitKind: (kind: CircuitKind) => void;
  setOpticKind: (kind: OpticKind) => void;
  setMechanicsKind: (kind: MechanicsKind) => void;
  setPlaneKind: (kind: PlaneKind) => void;
  toggleCircuitState: (id: string) => void;
  setVertexEditId: (id: string | null) => void;
  setToolStyle: (tool: ToolId, patch: Partial<Style>) => void;
  setZoom: (zoom: number) => void;
  setDialog: (dialog: DialogId) => void;
  setGuides: (guides: SnapGuide[]) => void;
  setDraft: (draft: Draft | null) => void;

  setCalculator: (patch: Partial<CalculatorState>) => void;
  toggleCalculator: () => void;
  updateInstrument: <K extends keyof InstrumentsState>(name: K, patch: Partial<InstrumentsState[K]>) => void;
  toggleInstrument: (name: keyof InstrumentsState, center?: Point) => void;
  centerInstrument: (name: keyof InstrumentsState, center: Point) => void;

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
  /** Starts editing a text element. `docBefore` is passed when the element was just created. */
  beginEdit: (id: string, docBefore?: BoardDocument) => void;
  endEdit: () => void;
  setInteracting: (id: string | null) => void;
  applyStyle: (patch: Partial<Style>) => void;
  reorder: (mode: 'front' | 'back' | 'forward' | 'backward') => void;
  duplicateSelection: () => void;
  copySelection: () => void;
  paste: () => void;
}

const MAX_ZOOM = 4;
const MIN_ZOOM = 0.2;

function mapPage(doc: BoardDocument, pageId: string, fn: (p: Page) => Page): BoardDocument {
  return { ...doc, pages: doc.pages.map((p) => (p.id === pageId ? fn(p) : p)) };
}

function cloneElements(els: BoardElement[], offset: number): BoardElement[] {
  return els.map((el) => ({ ...structuredClone(el), id: uid(), x: el.x + offset, y: el.y + offset }));
}

const initialDoc = createDocument();

let editSession: { id: string; docBefore: BoardDocument; original: string } | null = null;

export const useBoard = create<BoardState>()((set, get) => ({
  doc: initialDoc,
  pageId: initialDoc.pages[0].id,
  discipline: 'math',
  tool: 'pen',
  shapeKind: 'rect',
  polygonSides: 5,
  solidKind: 'prism',
  circuitKind: 'resistor',
  opticKind: 'mirror-concave',
  mechanicsKind: 'pulley',
  planeKind: 'xy',
  vertexEditId: null,
  toolStyles: structuredClone(DEFAULT_TOOL_STYLES),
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
  calculator: {
    open: false,
    mode: 'simple',
    x: 80,
    y: 120,
  },
  instruments: {
    ruler: {
      active: false,
      x: 180,
      y: 220,
      length: 460,
      rotation: 0,
    },
    protractor: {
      active: false,
      x: 340,
      y: 320,
      radius: 200,
      rotation: 0,
    },
    compass: {
      active: false,
      x: 360,
      y: 360,
      radius: 120,
      angle: 0,
    },
  },

  setDiscipline: (discipline) => set({ discipline }),
  setTool: (tool) => {
    get().endEdit();
    if (get().tool === 'bezier' && tool !== 'bezier') {
      finishActiveBezier();
    }
    if (get().tool === 'circuit' && get().circuitKind === 'wire' && tool !== 'circuit') {
      finishActiveWire();
    }
    set({
      tool,
      selectedIds: tool === 'select' || tool === 'lasso' || tool === 'text' ? get().selectedIds : [],
      interactingId: null,
      vertexEditId: null,
    });
  },
  setShapeKind: (shapeKind) => set({ shapeKind }),
  setPolygonSides: (polygonSides) => set({ polygonSides }),
  setSolidKind: (solidKind) => set({ solidKind }),
  setCircuitKind: (circuitKind) => {
    if (get().circuitKind === 'wire' && circuitKind !== 'wire') {
      finishActiveWire();
    }
    set({ circuitKind });
  },
  setOpticKind: (opticKind) => set({ opticKind }),
  setMechanicsKind: (mechanicsKind) => set({ mechanicsKind }),
  setPlaneKind: (planeKind) => set({ planeKind }),
  toggleCircuitState: (id: string) => {
    const s = get();
    const page = s.doc.pages.find((p) => p.id === s.pageId);
    if (!page) return;
    const el = page.elements.find((e) => e.id === id);
    if (!el || el.type !== 'circuit') return;
    const cEl = el as CircuitElement;
    if (cEl.circuitKind === 'switch') {
      s.updateElements([id], { closed: !cEl.closed } as Partial<CircuitElement>);
    } else if (cEl.circuitKind === 'bulb') {
      s.updateElements([id], { lit: !cEl.lit } as Partial<CircuitElement>);
    }
  },
  setVertexEditId: (vertexEditId) => set({ vertexEditId }),
  setToolStyle: (tool, patch) =>
    set((s) => ({ toolStyles: { ...s.toolStyles, [tool]: { ...s.toolStyles[tool], ...patch } } })),
  setZoom: (zoom) => set({ zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)) }),
  setDialog: (dialog) => set({ dialog }),
  setGuides: (guides) => set({ guides }),
  setDraft: (draft) => set({ draft }),

  setCalculator: (patch) => set((s) => ({ calculator: { ...s.calculator, ...patch } })),
  toggleCalculator: () => set((s) => ({ calculator: { ...s.calculator, open: !s.calculator.open } })),
  updateInstrument: (name, patch) =>
    set((s) => ({
      instruments: {
        ...s.instruments,
        [name]: { ...s.instruments[name], ...patch },
      },
    })),
  toggleInstrument: (name, center) =>
    set((s) => {
      const current = s.instruments[name];
      const willBeActive = !current.active;
      let posPatch: Partial<typeof current> = {};
      if (willBeActive && center) {
        if (name === 'ruler') {
          posPatch = {
            x: Math.round(center.x - (current as RulerState).length / 2),
            y: Math.round(center.y - 35),
          };
        } else if (name === 'protractor') {
          posPatch = {
            x: Math.round(center.x - (current as ProtractorState).radius),
            y: Math.round(center.y - (current as ProtractorState).radius),
          };
        } else if (name === 'compass') {
          posPatch = {
            x: Math.round(center.x),
            y: Math.round(center.y),
          };
        }
      }
      return {
        instruments: {
          ...s.instruments,
          [name]: { ...s.instruments[name], ...posPatch, active: willBeActive },
        },
      };
    }),
  centerInstrument: (name, center) =>
    set((s) => {
      const current = s.instruments[name];
      let posPatch: Partial<typeof current> = {};
      if (name === 'ruler') {
        posPatch = {
          x: Math.round(center.x - (current as RulerState).length / 2),
          y: Math.round(center.y - 35),
        };
      } else if (name === 'protractor') {
        posPatch = {
          x: Math.round(center.x - (current as ProtractorState).radius),
          y: Math.round(center.y - (current as ProtractorState).radius),
        };
      } else if (name === 'compass') {
        posPatch = {
          x: Math.round(center.x),
          y: Math.round(center.y),
        };
      }
      return {
        instruments: {
          ...s.instruments,
          [name]: { ...s.instruments[name], ...posPatch, active: true },
        },
      };
    }),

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
      pageId: next.pages.some((p) => p.id === pageId) ? pageId : next.pages[0].id,
    });
  },
  loadDocument: (doc) => {
    editSession = null;
    set({ doc, pageId: doc.pages[0].id, past: [], future: [], selectedIds: [], editingId: null, interactingId: null });
  },
  setTitle: (title) => set((s) => ({ doc: { ...s.doc, title } })),

  setPage: (pageId) => {
    get().endEdit();
    set({ pageId, selectedIds: [], interactingId: null });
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
    const set_ = new Set(ids);
    set((s) => ({
      doc: mapPage(s.doc, s.pageId, (p) => ({
        ...p,
        elements: p.elements.map((el) => {
          if (!set_.has(el.id)) return el;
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
    }));
  },
  setSelection: (selectedIds) =>
    set((s) => ({
      selectedIds,
      interactingId: s.interactingId && selectedIds.includes(s.interactingId) ? s.interactingId : null,
    })),
  beginEdit: (id, docBefore) => {
    const prev = get().editingId;
    if (prev && prev !== id) get().endEdit();
    const el = selectPage(get()).elements.find((e) => e.id === id);
    if (!el || el.type !== 'text') return;
    editSession = { id, docBefore: docBefore ?? get().doc, original: docBefore ? '' : el.text };
    set({ editingId: id, selectedIds: [id], interactingId: null });
  },
  endEdit: () => {
    const session = editSession;
    editSession = null;
    if (!get().editingId) return;
    set({ editingId: null });
    if (!session) return;
    const el = selectPage(get()).elements.find((e) => e.id === session.id);
    if (!el || el.type !== 'text') return;
    if (!el.text.trim()) {
      get().deleteElements([el.id], { history: false });
      if (session.original) set((s) => ({ past: [...s.past, session.docBefore], future: [] }));
    } else if (el.text !== session.original) {
      set((s) => ({ past: [...s.past.slice(-HISTORY_LIMIT + 1), session.docBefore], future: [] }));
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
  duplicateSelection: () => {
    const { selectedIds, doc, pageId } = get();
    const page = doc.pages.find((p) => p.id === pageId)!;
    const els = page.elements.filter((e) => selectedIds.includes(e.id));
    if (!els.length) return;
    get().addElements(cloneElements(els, 24), { select: true });
  },
  copySelection: () => {
    const { selectedIds, doc, pageId } = get();
    const page = doc.pages.find((p) => p.id === pageId)!;
    set({ clipboard: structuredClone(page.elements.filter((e) => selectedIds.includes(e.id))) });
  },
  paste: () => {
    const { clipboard } = get();
    if (!clipboard.length) return;
    const els = cloneElements(clipboard, 24);
    set({ clipboard: els });
    get().addElements(els, { select: true });
    set({ tool: 'select' });
  },
}));

/** Convenience selector for the active page. */
export const selectPage = (s: BoardState): Page =>
  s.doc.pages.find((p) => p.id === s.pageId) ?? s.doc.pages[0];

export const getPage = () => selectPage(useBoard.getState());
