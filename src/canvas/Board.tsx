import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useBoard, selectPage, getPage } from '../store/board';
import { ElementView } from '../elements/ElementView';
import { PageBackground } from './PageBackground';
import { DraftLayer, SelectionOverlay } from './Overlay';
import { GeometricInstruments } from './GeometricInstruments';
import { TOOLS, handTool } from '../tools';
import type { ToolContext, ToolHandler } from '../tools/types';
import { finishActiveBezier } from '../tools/bezier';
import { finishActiveWire } from '../tools/physics';
import { aabb } from '../model/geometry';
import type { CircuitElement, MechanicsElement, OpticElement, PlaneElement, Point } from '../model/types';
import { uid } from '../model/defaults';
import { defaultCircuitProps, defaultOpticProps, defaultMechanicsProps } from '../tools/physics';
import { boardApi, insertEmbed, insertImageFile, insertImageSrc, IMAGE_URL_RE } from './insert';

const PAD = 64;
const GROW_STEP = 1200;

export function Board() {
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

  /* ------------------------------ Viewport size ----------------------------- */
  useLayoutEffect(() => {
    const el = scrollerRef.current!;
    const ro = new ResizeObserver(() => setView({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setView({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  /* --------------------------------- Zoom ----------------------------------- */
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
    boardApi.viewportCenter = () => {
      const c = viewportCenterClient();
      return ctx.toPage({ clientX: c.x, clientY: c.y });
    };
    boardApi.zoomBy = (f) => {
      const c = viewportCenterClient();
      zoomAt(useBoard.getState().zoom * f, c);
    };
    boardApi.zoomTo = (z) => zoomAt(z, viewportCenterClient());
    boardApi.fit = fit;
  }, [ctx, zoomAt, fit, viewportCenterClient]);

  // Fit wide pages on first load.
  useEffect(() => {
    const sc = scrollerRef.current!;
    if (getPage().width + PAD * 2 > sc.clientWidth) fit();
  }, [fit]);

  // New page => back to top.
  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0, left: 0 });
  }, [page.id]);

  /* ---------------------------- Infinite height ----------------------------- */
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
        const z = useBoard.getState().zoom;
        zoomAt(z * Math.exp(-e.deltaY * 0.0022), { x: e.clientX, y: e.clientY });
        return;
      }
      if (e.deltaY > 0 && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) grow();
    };
    sc.addEventListener('wheel', onWheel, { passive: false });
    return () => sc.removeEventListener('wheel', onWheel);
  }, [zoomAt, grow]);

  /* ------------------------------ Space to pan ------------------------------ */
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

  /* ----------------------------- Pointer routing ---------------------------- */
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = useBoard.getState();
    const target = e.target as HTMLElement;
    if (e.button === 2) return;
    if (s.editingId && target.closest(`[data-element-id="${s.editingId}"]`)) return;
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

    let handler = TOOLS[s.tool];
    // If tool is 'text'
    if (s.tool === 'text') {
      const handle = target.closest('[data-handle]');
      if (handle) {
        handler = TOOLS.select;
      } else {
        const textEl = target.closest<HTMLElement>('.el-text, [data-element-id]');
        const id = textEl?.dataset.elementId;
        const found = id ? selectPage(s).elements.find((x) => x.id === id) : null;
        if (found && found.type === 'text') {
          s.setSelection([found.id]);
          s.beginEdit(found.id);
          return;
        }
        // If clicking on another element's body, delegate to select
        if (target.closest('[data-element-id]')) {
          handler = TOOLS.select;
        }
      }
    }

    if (e.button === 1 || spaceHeld.current) handler = handTool;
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
    if (target.closest('[data-handle]')) return;

    if (s.tool === 'bezier') {
      finishActiveBezier();
      return;
    }
    if (s.tool === 'circuit' && s.circuitKind === 'wire') {
      finishActiveWire();
      return;
    }

    let id = target.closest<HTMLElement>('[data-element-id]')?.dataset.elementId;
    if (!id && s.selectedIds.length === 1) {
      const selEl = selectPage(s).elements.find((x) => x.id === s.selectedIds[0]);
      if (selEl) {
        const p = ctx.toPage(e);
        if (p.x >= selEl.x && p.x <= selEl.x + selEl.w && p.y >= selEl.y && p.y <= selEl.y + selEl.h) {
          id = selEl.id;
        }
      }
    }

    const el = id ? selectPage(s).elements.find((x) => x.id === id) : undefined;
    if (el?.type === 'text') {
      s.setSelection([el.id]);
      s.beginEdit(el.id);
    } else if (
      el?.type === 'polygon' ||
      el?.type === 'bezier' ||
      (el?.type === 'circuit' && el.circuitKind === 'wire' && el.nodes)
    ) {
      s.setVertexEditId(el.id);
      s.setSelection([el.id]);
    } else if (el?.type === 'embed') {
      s.setSelection([el.id]);
      s.setInteracting(el.id);
    } else if (el?.type === 'circuit') {
      s.setSelection([el.id]);
      s.toggleCircuitState(el.id);
    }
  };

  /* ------------------------------ Drag and drop ----------------------------- */
  const onDragOver = (e: React.DragEvent) => {
    if (
      [...e.dataTransfer.types].some(
        (t) =>
          t === 'Files' ||
          t === 'text/uri-list' ||
          t === 'text/plain' ||
          t === 'application/smartboard-physics' ||
          t === 'application/smartboard-plane'
      )
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const at = ctx.toPage(e);

    // 1. Check plane drag
    const planeData = e.dataTransfer.getData('application/smartboard-plane');
    if (planeData) {
      try {
        const item = JSON.parse(planeData);
        const s = useBoard.getState();
        const defaultSize = item.kind === 'xyz' ? 340 : 320;
        const el: PlaneElement = {
          id: uid(),
          type: 'plane',
          planeKind: item.kind,
          x: Math.round(at.x - defaultSize / 2),
          y: Math.round(at.y - defaultSize / 2),
          w: defaultSize,
          h: defaultSize,
          rotation: 0,
          style: { ...s.toolStyles.plane },
          gridStep: item.kind === 'xyz' ? 45 : 40,
          showNumbers: true,
          showGrid: true,
          fontSize: 12,
          pitch: 25,
          yaw: 35,
        };
        s.addElements([el], { select: true });
        s.setSelection([el.id]);
        return;
      } catch (err) {
        console.error('Failed to parse plane drag data', err);
      }
    }

    // 2. Check physics component drag
    const physData = e.dataTransfer.getData('application/smartboard-physics');
    if (physData) {
      try {
        const item = JSON.parse(physData);
        const s = useBoard.getState();
        if (item.category === 'circuit') {
          const defaults = defaultCircuitProps(item.kind);
          const dw = defaults.w || 120;
          const dh = defaults.h || 50;
          const el: CircuitElement = {
            id: uid(),
            type: 'circuit',
            circuitKind: item.kind,
            x: Math.round(at.x - dw / 2),
            y: Math.round(at.y - dh / 2),
            w: dw,
            h: dh,
            rotation: 0,
            style: { ...s.toolStyles.circuit },
            value: defaults.value || '',
            closed: defaults.closed ?? false,
            lit: defaults.lit ?? false,
            showLabel: true,
          };
          s.addElements([el], { select: true });
          s.setSelection([el.id]);
          return;
        } else if (item.category === 'optic') {
          const defaults = defaultOpticProps(item.kind);
          const dw = defaults.w || 260;
          const dh = defaults.h || 180;
          const el: OpticElement = {
            id: uid(),
            type: 'optic',
            opticKind: item.kind,
            x: Math.round(at.x - dw / 2),
            y: Math.round(at.y - dh / 2),
            w: dw,
            h: dh,
            rotation: 0,
            style: { ...s.toolStyles.optic },
            focalLength: defaults.focalLength || 75,
            showAxis: true,
            showPoints: true,
          };
          s.addElements([el], { select: true });
          s.setSelection([el.id]);
          return;
        } else if (item.category === 'mechanics') {
          const defaults = defaultMechanicsProps(item.kind);
          const dw = defaults.w || 200;
          const dh = defaults.h || 120;
          const el: MechanicsElement = {
            id: uid(),
            type: 'mechanics',
            mechanicsKind: item.kind,
            x: Math.round(at.x - dw / 2),
            y: Math.round(at.y - dh / 2),
            w: dw,
            h: dh,
            rotation: 0,
            style: { ...s.toolStyles.mechanics },
            hatchSide: defaults.hatchSide || 'bottom',
            hatchSpacing: defaults.hatchSpacing || 12,
            pulleyRadius: defaults.pulleyRadius || 28,
            cordLeftY: dh - 8,
            cordRightY: dh - 8,
            coils: defaults.coils || 8,
            deltaX: 0,
          };
          s.addElements([el], { select: true });
          s.setSelection([el.id]);
          return;
        }
      } catch (err) {
        console.error('Failed to parse physics drag data', err);
      }
    }

    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    if (files.length) {
      files.forEach((f, i) => insertImageFile(f, { x: at.x + i * 30, y: at.y + i * 30 }));
      return;
    }
    const url = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')).trim();
    if (/^https?:\/\//i.test(url)) {
      if (IMAGE_URL_RE.test(url)) insertImageSrc(url, at);
      else insertEmbed(url, at);
    }
  };

  /* --------------------------------- Render --------------------------------- */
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

  return (
    <div className="board-scroller" ref={scrollerRef} onScroll={onScroll}>
      <div
        className={`board-stage tool-${spaceMode ? 'hand' : tool}`}
        style={{ width: stageW, height: stageH }}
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
                <ElementView
                  key={el.id}
                  el={el}
                  editing={el.id === editingId}
                  interacting={el.id === interactingId}
                />
              ))}
            </div>
            <GeometricInstruments />
            <DraftLayer />
            <SelectionOverlay />
          </div>
        </div>
      </div>
    </div>
  );
}

