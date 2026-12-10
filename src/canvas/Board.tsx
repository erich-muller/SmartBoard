import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useBoard, selectPage, getPage } from '../store/board';
import { aabb } from '../model/geometry';
import type { Point } from '../model/types';
import type { ToolContext, ToolHandler } from '../sdk/types';
import { getElementDef, getTool, listDropHandlers, listPanels, useRegistry } from '../core/registry';
import { insertElement } from '../sdk/api';
import { selectHandler } from '../interaction/select';
import { handHandler } from '../interaction/hand';
import { ElementView } from './ElementView';
import { PageBackground } from './PageBackground';
import { DraftLayer, SelectionOverlay } from './Overlay';
import { viewport } from './viewport';

const PAD = 64;
const GROW_STEP = 1200;
export const TOOL_DRAG_MIME = 'application/x-smartboard-tool';

function handlerFor(toolId: string): ToolHandler {
  if (toolId === 'select') return selectHandler;
  if (toolId === 'hand') return handHandler;
  return getTool(toolId)?.handler ?? selectHandler;
}

export function Board() {
  useRegistry();
  const page = useBoard(selectPage);
  const zoom = useBoard((s) => s.zoom);
  const tool = useBoard((s) => s.tool);
  const editingId = useBoard((s) => s.editingId);
  const interactingId = useBoard((s) => s.interactingId);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ w: 0, h: 0 });
  const gesture = useRef<{ handler: ToolHandler; pointerId: number } | null>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d0: number; z0: number; anchor: Point } | null>(null);
  const blockTouch = useRef(false);
  const spaceHeld = useRef(false);
  const anchorRef = useRef<{ page: Point; client: { x: number; y: number } } | null>(null);
  const [spaceMode, setSpaceMode] = useState(false);

  const ctx: ToolContext = useMemo(
    () => ({
      toPage: (ev) => {
        const r = pageRef.current!.getBoundingClientRect();
        const z = useBoard.getState().zoom;
        return { x: (ev.clientX - r.left) / z, y: (ev.clientY - r.top) / z };
      },
      zoom: () => useBoard.getState().zoom,
      get scroller() {
        return scrollerRef.current!;
      },
    }),
    [],
  );

  /* ------------------------------------------ Viewport ------------------------------------------ */
  useLayoutEffect(() => {
    const el = scrollerRef.current!;
    const ro = new ResizeObserver(() => setView({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setView({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const applyAnchor = useCallback(() => {
    const a = anchorRef.current;
    const sc = scrollerRef.current;
    if (!a || !sc || !pageRef.current) return;
    anchorRef.current = null;
    const r = pageRef.current.getBoundingClientRect();
    const z = useBoard.getState().zoom;
    sc.scrollLeft += r.left + a.page.x * z - a.client.x;
    sc.scrollTop += r.top + a.page.y * z - a.client.y;
  }, []);

  useLayoutEffect(applyAnchor, [zoom, applyAnchor]);

  const zoomAt = useCallback(
    (next: number, client: { x: number; y: number }, anchorPage?: Point) => {
      const s = useBoard.getState();
      anchorRef.current = { page: anchorPage ?? ctx.toPage({ clientX: client.x, clientY: client.y }), client };
      const before = s.zoom;
      s.setZoom(next);
      if (useBoard.getState().zoom === before) applyAnchor();
    },
    [ctx, applyAnchor],
  );

  const viewportCenterClient = useCallback(() => {
    const r = scrollerRef.current!.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, []);

  const fit = useCallback(() => {
    const p = getPage();
    const sc = scrollerRef.current!;
    const zw = (sc.clientWidth - PAD * 2) / p.width;
    const zh = p.infinite ? Infinity : (sc.clientHeight - PAD * 2) / p.height;
    useBoard.getState().setZoom(Math.min(zw, zh, 2));
    requestAnimationFrame(() => sc.scrollTo({ left: 0, top: 0 }));
  }, []);

  useEffect(() => {
    viewport.center = () => {
      const c = viewportCenterClient();
      return ctx.toPage({ clientX: c.x, clientY: c.y });
    };
    viewport.zoomBy = (f) => zoomAt(useBoard.getState().zoom * f, viewportCenterClient());
    viewport.zoomTo = (z) => zoomAt(z, viewportCenterClient());
    viewport.fit = fit;
  }, [ctx, zoomAt, fit, viewportCenterClient]);

  useEffect(() => {
    const sc = scrollerRef.current!;
    if (getPage().width + PAD * 2 > sc.clientWidth) fit();
  }, [fit]);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0, left: 0 });
  }, [page.id]);

  /* -------------------------------------- Infinite height --------------------------------------- */
  const grow = useCallback(() => {
    const p = getPage();
    if (p.infinite) useBoard.getState().updatePage(p.id, { height: p.height + GROW_STEP });
  }, []);

  const onScroll = () => {
    const sc = scrollerRef.current!;
    if (page.infinite && sc.scrollTop + sc.clientHeight > sc.scrollHeight - 500) grow();
  };

  useEffect(() => {
    if (!page.infinite) return;
    let bottom = 0;
    for (const el of page.elements) {
      const b = aabb(el);
      bottom = Math.max(bottom, b.y + b.h);
    }
    if (bottom > page.height - 300) useBoard.getState().updatePage(page.id, { height: Math.ceil(bottom + 800) });
  }, [page.elements, page.height, page.infinite, page.id]);

  useEffect(() => {
    const sc = scrollerRef.current!;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomAt(useBoard.getState().zoom * Math.exp(-e.deltaY * 0.0022), { x: e.clientX, y: e.clientY });
        return;
      }
      if (e.deltaY > 0 && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) grow();
    };
    sc.addEventListener('wheel', onWheel, { passive: false });
    return () => sc.removeEventListener('wheel', onWheel);
  }, [zoomAt, grow]);

  /* ---------------------------------------- Space to pan ---------------------------------------- */
  useEffect(() => {
    const isTyping = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping(e.target) && !e.repeat) {
        spaceHeld.current = true;
        setSpaceMode(true);
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceHeld.current = false;
        setSpaceMode(false);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /* --------------------------------------- Pointer routing -------------------------------------- */
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = useBoard.getState();
    const target = e.target as HTMLElement;
    if (e.button === 2) return;
    if (s.editingId && target.closest(`[data-element-id="${s.editingId}"]`)) return;
    if (target.closest('.vertex-edit-layer')) return;
    if (s.interactingId && !target.closest(`[data-element-id="${s.interactingId}"]`)) s.setInteracting(null);

    if (e.pointerType === 'touch') {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size === 2) {
        if (gesture.current) {
          gesture.current.handler.onCancel?.(ctx);
          gesture.current = null;
        }
        const [a, b] = [...touches.current.values()];
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        pinch.current = {
          d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          z0: s.zoom,
          anchor: ctx.toPage({ clientX: mid.x, clientY: mid.y }),
        };
        blockTouch.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
      if (touches.current.size > 2 || blockTouch.current) return;
    }

    if (s.vertexEditId) s.setVertexEditId(null);

    let handler = handlerFor(s.tool);
    // Selection handles always belong to the selection tool.
    if (target.closest('[data-handle]')) handler = selectHandler;
    if (e.button === 1 || spaceHeld.current) handler = handHandler;
    if (e.button === 1) e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { handler, pointerId: e.pointerId };
    handler.onDown(ctx, e.nativeEvent);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && touches.current.has(e.pointerId)) {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch.current && touches.current.size >= 2) {
        const [a, b] = [...touches.current.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        zoomAt(pinch.current.z0 * (d / pinch.current.d0), mid, pinch.current.anchor);
        return;
      }
    }
    const gst = gesture.current;
    if (gst && gst.pointerId === e.pointerId) gst.handler.onMove(ctx, e.nativeEvent);
    else if (!gst && e.pointerType !== 'touch') handlerFor(useBoard.getState().tool).onHover?.(ctx, e.nativeEvent);
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>, cancel: boolean) => {
    if (e.pointerType === 'touch') {
      touches.current.delete(e.pointerId);
      if (touches.current.size < 2) pinch.current = null;
      if (touches.current.size === 0) blockTouch.current = false;
    }
    const gst = gesture.current;
    if (gst && gst.pointerId === e.pointerId) {
      gesture.current = null;
      if (cancel) gst.handler.onCancel?.(ctx);
      else gst.handler.onUp(ctx, e.nativeEvent);
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const s = useBoard.getState();
    const target = e.target as HTMLElement;
    if (target.closest('[data-handle], .vertex-edit-layer')) return;
    if (handlerFor(s.tool).onDoubleClick?.(ctx, e.nativeEvent)) return;

    let id = target.closest<HTMLElement>('[data-element-id]')?.dataset.elementId;
    if (!id && s.selectedIds.length === 1) {
      const sel = selectPage(s).elements.find((x) => x.id === s.selectedIds[0]);
      const p = ctx.toPage(e);
      if (sel && p.x >= sel.x && p.x <= sel.x + sel.w && p.y >= sel.y && p.y <= sel.y + sel.h) id = sel.id;
    }
    const el = id ? selectPage(s).elements.find((x) => x.id === id) : undefined;
    if (!el || el.locked) return;
    const def = getElementDef(el.type);
    s.setSelection([el.id]);
    if (def?.onDoubleClick) def.onDoubleClick(el);
    else if (def?.editable) s.beginEdit(el.id);
    else if (def?.vertices) s.setVertexEditId(el.id);
    else if (def?.interactive) s.setInteracting(el.id);
  };

  /* ---------------------------------------- Drag and drop --------------------------------------- */
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const at = ctx.toPage(e);
    const toolId = e.dataTransfer.getData(TOOL_DRAG_MIME);
    if (toolId) {
      const el = getTool(toolId)?.createAt?.(at);
      if (el) insertElement(el);
      return;
    }
    for (const handle of listDropHandlers()) if (handle(e.dataTransfer, at)) return;
  };

  /* -------------------------------------------- Render ------------------------------------------ */
  const pw = page.width * zoom;
  const ph = page.height * zoom;
  const stageW = Math.max(view.w, pw + PAD * 2);
  const stageH = Math.max(view.h, ph + PAD * 2);
  const left = (stageW - pw) / 2;
  const top = page.infinite || ph + PAD * 2 > view.h ? PAD : (stageH - ph) / 2;

  const pageStyle = {
    width: page.width,
    height: page.height,
    transform: `scale(${zoom})`,
    '--z': zoom,
  } as CSSProperties;

  const activeTool = spaceMode ? 'hand' : tool;
  const cursor = getTool(activeTool)?.cursor;

  return (
    <div className="board-scroller" ref={scrollerRef} onScroll={onScroll}>
      <div
        className={`board-stage tool-${activeTool.replace(/[^a-z0-9-]/gi, '-')}`}
        style={{ width: stageW, height: stageH, cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
        onLostPointerCapture={(e) => endPointer(e, false)}
        onDoubleClick={onDoubleClick}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="page-frame" style={{ left, top, width: pw, height: ph }}>
          <div ref={pageRef} className="page" style={pageStyle}>
            <div className="page-clip">
              <PageBackground bg={page.background} width={page.width} height={page.height} />
              {page.elements.map((el) => (
                <ElementView key={el.id} el={el} editing={el.id === editingId} interacting={el.id === interactingId} />
              ))}
            </div>
            {listPanels('page').map(({ id, component: Panel }) => (
              <Panel key={id} />
            ))}
            <DraftLayer />
            <SelectionOverlay />
          </div>
        </div>
      </div>
    </div>
  );
}
