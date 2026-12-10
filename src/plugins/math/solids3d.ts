import type { Point } from '../../model/types';
import type { SolidElement } from './types';

export interface SolidPaths {
  visibleFaces: string[];
  visibleLines: string[];
  hiddenLines: string[];
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

function projectPoint(
  p: Point3D,
  cx: number,
  cy: number,
  radX: number,
  radY: number,
): Point & { z: number } {
  // Rotate around Y by radX
  const cosX = Math.cos(radX);
  const sinX = Math.sin(radX);
  const x1 = p.x * cosX + p.z * sinX;
  const z1 = -p.x * sinX + p.z * cosX;

  // Rotate around X by radY
  const cosY = Math.cos(radY);
  const sinY = Math.sin(radY);
  const y2 = p.y * cosY - z1 * sinY;
  const z2 = p.y * sinY + z1 * cosY;

  return { x: cx + x1, y: cy - y2, z: z2 };
}

/** 2D cross product (Z component of face normal). > 0 means facing the camera */
function faceNormalZ(pts: Point[]): number {
  if (pts.length < 3) return 0;
  return (
    (pts[1].x - pts[0].x) * (pts[2].y - pts[0].y) -
    (pts[1].y - pts[0].y) * (pts[2].x - pts[0].x)
  );
}

function polygonToSvgPath(pts: Point[]): string {
  if (!pts.length) return '';
  return `M${pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' L')} Z`;
}

function fitPointsToBox(pts: Point[], targetW: number, targetH: number, pad = 8): void {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const curW = maxX - minX || 1;
  const curH = maxY - minY || 1;
  const availW = Math.max(10, targetW - pad * 2);
  const availH = Math.max(10, targetH - pad * 2);

  for (const p of pts) {
    p.x = pad + ((p.x - minX) / curW) * availW;
    p.y = pad + ((p.y - minY) / curH) * availH;
  }
}

export function computeSolidPaths(el: SolidElement): SolidPaths {
  const { w, h, solidKind, sides, tiltX = 15, tiltY = 25, showHiddenLines = true } = el;
  const radX = (tiltX * Math.PI) / 180;
  const radY = (Math.max(10, Math.min(80, tiltY)) * Math.PI) / 180;

  const cx = w / 2;
  const cy = h / 2;
  const pad = 16;
  const rx = Math.max(20, w * 0.42);
  const H = Math.max(30, h - pad * 2);

  const visibleFaces: string[] = [];
  const visibleLines: string[] = [];
  const hiddenLines: string[] = [];

  // Edge map: edgeKey -> boolean (true if bordering any visible face)
  const edgeVisibility = new Map<string, { p1: Point; p2: Point; visible: boolean }>();

  const registerEdge = (p1: Point, p2: Point, isVisible: boolean) => {
    const k1 = `${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
    const k2 = `${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    const key = k1 < k2 ? `${k1}_${k2}` : `${k2}_${k1}`;
    const existing = edgeVisibility.get(key);
    if (existing) {
      if (isVisible) existing.visible = true;
    } else {
      edgeVisibility.set(key, { p1, p2, visible: isVisible });
    }
  };

  switch (solidKind) {
    case 'pyramid': {
      const n = Math.max(3, sides || 4);
      const apex3D: Point3D = { x: 0, y: H / 2, z: 0 };
      const apex = projectPoint(apex3D, cx, cy, radX, radY);

      // Base vertices in counter-clockwise order
      const basePts: Point[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n + Math.PI / n;
        const b3D: Point3D = { x: rx * Math.cos(a), y: -H / 2, z: rx * Math.sin(a) };
        basePts.push(projectPoint(b3D, cx, cy, radX, radY));
      }

      // Fit vertices to match element bounds [0, w] and [0, h]
      fitPointsToBox([apex, ...basePts], w, h, 8);

      // Lateral triangular faces: (apex, basePts[i], basePts[next])
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const face = [apex, basePts[i], basePts[next]];
        const isVis = faceNormalZ(face) > 0;
        if (isVis) {
          visibleFaces.push(polygonToSvgPath(face));
        }
        registerEdge(apex, basePts[i], isVis);
        registerEdge(apex, basePts[next], isVis);
        registerEdge(basePts[i], basePts[next], isVis);
      }

      // Base face: polygon in reversed order (so normal points downwards)
      const baseFace = [...basePts].reverse();
      const isBaseVis = faceNormalZ(baseFace) > 0;
      if (isBaseVis) {
        visibleFaces.push(polygonToSvgPath(baseFace));
      }
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        registerEdge(basePts[i], basePts[next], isBaseVis);
      }

      // Collect edges into visible and hidden
      for (const { p1, p2, visible } of edgeVisibility.values()) {
        const d = `M${p1.x.toFixed(2)},${p1.y.toFixed(2)} L${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
        if (visible) {
          visibleLines.push(d);
        } else if (showHiddenLines) {
          hiddenLines.push(d);
        }
      }
      break;
    }

    case 'frustum': {
      // Truncated Pyramid (Tronco de Pirâmide)
      const n = Math.max(3, sides || 4);
      const rTop = rx * 0.52;

      const topPts: Point[] = [];
      const botPts: Point[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n + Math.PI / n;
        const t3D: Point3D = { x: rTop * Math.cos(a), y: H / 2, z: rTop * Math.sin(a) };
        const b3D: Point3D = { x: rx * Math.cos(a), y: -H / 2, z: rx * Math.sin(a) };
        topPts.push(projectPoint(t3D, cx, cy, radX, radY));
        botPts.push(projectPoint(b3D, cx, cy, radX, radY));
      }

      // Fit vertices to match element bounds [0, w] and [0, h]
      fitPointsToBox([...topPts, ...botPts], w, h, 8);

      // Top base face
      const isTopVis = faceNormalZ(topPts) > 0;
      if (isTopVis) {
        visibleFaces.push(polygonToSvgPath(topPts));
      }
      for (let i = 0; i < n; i++) {
        registerEdge(topPts[i], topPts[(i + 1) % n], isTopVis);
      }

      // Lateral trapezoidal faces: (topPts[i], botPts[i], botPts[next], topPts[next])
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const face = [topPts[i], botPts[i], botPts[next], topPts[next]];
        const isVis = faceNormalZ([topPts[i], botPts[i], botPts[next]]) > 0;
        if (isVis) {
          visibleFaces.push(polygonToSvgPath(face));
        }
        registerEdge(topPts[i], botPts[i], isVis);
        registerEdge(topPts[next], botPts[next], isVis);
        registerEdge(topPts[i], topPts[next], isVis);
        registerEdge(botPts[i], botPts[next], isVis);
      }

      // Bottom base face (reversed)
      const botFace = [...botPts].reverse();
      const isBotVis = faceNormalZ(botFace) > 0;
      if (isBotVis) {
        visibleFaces.push(polygonToSvgPath(botFace));
      }
      for (let i = 0; i < n; i++) {
        registerEdge(botPts[i], botPts[(i + 1) % n], isBotVis);
      }

      for (const { p1, p2, visible } of edgeVisibility.values()) {
        const d = `M${p1.x.toFixed(2)},${p1.y.toFixed(2)} L${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
        if (visible) {
          visibleLines.push(d);
        } else if (showHiddenLines) {
          hiddenLines.push(d);
        }
      }
      break;
    }

    case 'prism': {
      const n = Math.max(3, sides || 4);
      const topPts: Point[] = [];
      const botPts: Point[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n + Math.PI / n;
        const t3D: Point3D = { x: rx * Math.cos(a), y: H / 2, z: rx * Math.sin(a) };
        const b3D: Point3D = { x: rx * Math.cos(a), y: -H / 2, z: rx * Math.sin(a) };
        topPts.push(projectPoint(t3D, cx, cy, radX, radY));
        botPts.push(projectPoint(b3D, cx, cy, radX, radY));
      }

      // Fit vertices to match element bounds [0, w] and [0, h]
      fitPointsToBox([...topPts, ...botPts], w, h, 8);

      // Top face
      const isTopVis = faceNormalZ(topPts) > 0;
      if (isTopVis) {
        visibleFaces.push(polygonToSvgPath(topPts));
      }
      for (let i = 0; i < n; i++) {
        registerEdge(topPts[i], topPts[(i + 1) % n], isTopVis);
      }

      // Lateral faces: (topPts[i], botPts[i], botPts[next], topPts[next])
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const face = [topPts[i], botPts[i], botPts[next], topPts[next]];
        const isVis = faceNormalZ([topPts[i], botPts[i], botPts[next]]) > 0;
        if (isVis) {
          visibleFaces.push(polygonToSvgPath(face));
        }
        registerEdge(topPts[i], botPts[i], isVis);
        registerEdge(topPts[next], botPts[next], isVis);
        registerEdge(topPts[i], topPts[next], isVis);
        registerEdge(botPts[i], botPts[next], isVis);
      }

      // Bottom face
      const botFace = [...botPts].reverse();
      const isBotVis = faceNormalZ(botFace) > 0;
      if (isBotVis) {
        visibleFaces.push(polygonToSvgPath(botFace));
      }
      for (let i = 0; i < n; i++) {
        registerEdge(botPts[i], botPts[(i + 1) % n], isBotVis);
      }

      for (const { p1, p2, visible } of edgeVisibility.values()) {
        const d = `M${p1.x.toFixed(2)},${p1.y.toFixed(2)} L${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
        if (visible) {
          visibleLines.push(d);
        } else if (showHiddenLines) {
          hiddenLines.push(d);
        }
      }
      break;
    }

    case 'cylinder': {
      const ry = Math.max(8, rx * Math.sin(radY));
      const topY = pad + ry;
      const botY = h - pad - ry;

      // Lateral body path (filled)
      const bodyPath = `M ${(cx - rx).toFixed(2)},${topY.toFixed(2)}
        L ${(cx - rx).toFixed(2)},${botY.toFixed(2)}
        A ${rx.toFixed(2)},${ry.toFixed(2)} 0 0,0 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}
        L ${(cx + rx).toFixed(2)},${topY.toFixed(2)}
        A ${rx.toFixed(2)},${ry.toFixed(2)} 0 0,1 ${(cx - rx).toFixed(2)},${topY.toFixed(2)} Z`;
      visibleFaces.push(bodyPath);

      // Top ellipse (filled)
      const topEllipse = `M ${(cx - rx).toFixed(2)},${topY.toFixed(2)}
        A ${rx.toFixed(2)},${ry.toFixed(2)} 0 1,0 ${(cx + rx).toFixed(2)},${topY.toFixed(2)}
        A ${rx.toFixed(2)},${ry.toFixed(2)} 0 1,0 ${(cx - rx).toFixed(2)},${topY.toFixed(2)} Z`;
      visibleFaces.push(topEllipse);
      visibleLines.push(topEllipse);

      // Bottom ellipse: front arc visible, back arc hidden
      visibleLines.push(
        `M ${(cx - rx).toFixed(2)},${botY.toFixed(2)} A ${rx.toFixed(2)},${ry.toFixed(2)} 0 0,0 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
      );
      if (showHiddenLines) {
        hiddenLines.push(
          `M ${(cx - rx).toFixed(2)},${botY.toFixed(2)} A ${rx.toFixed(2)},${ry.toFixed(2)} 0 0,1 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
        );
      }

      // Lateral tangents
      visibleLines.push(`M ${(cx - rx).toFixed(2)},${topY.toFixed(2)} L ${(cx - rx).toFixed(2)},${botY.toFixed(2)}`);
      visibleLines.push(`M ${(cx + rx).toFixed(2)},${topY.toFixed(2)} L ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`);
      break;
    }

    case 'cone': {
      const ry = Math.max(8, rx * Math.sin(radY));
      const apex: Point = { x: cx, y: pad };
      const botY = h - pad - ry;

      // Lateral body path (filled)
      const bodyPath = `M ${apex.x.toFixed(2)},${apex.y.toFixed(2)}
        L ${(cx - rx).toFixed(2)},${botY.toFixed(2)}
        A ${rx.toFixed(2)},${ry.toFixed(2)} 0 0,0 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}
        L ${apex.x.toFixed(2)},${apex.y.toFixed(2)} Z`;
      visibleFaces.push(bodyPath);

      // Bottom ellipse: front arc visible, back arc hidden
      visibleLines.push(
        `M ${(cx - rx).toFixed(2)},${botY.toFixed(2)} A ${rx.toFixed(2)},${ry.toFixed(2)} 0 0,0 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
      );
      if (showHiddenLines) {
        hiddenLines.push(
          `M ${(cx - rx).toFixed(2)},${botY.toFixed(2)} A ${rx.toFixed(2)},${ry.toFixed(2)} 0 0,1 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
        );
      }

      // Lateral tangents to apex
      visibleLines.push(`M ${apex.x.toFixed(2)},${apex.y.toFixed(2)} L ${(cx - rx).toFixed(2)},${botY.toFixed(2)}`);
      visibleLines.push(`M ${apex.x.toFixed(2)},${apex.y.toFixed(2)} L ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`);
      break;
    }

    case 'sphere': {
      const r = Math.min(w, h) * 0.44;
      const eqRy = r * Math.sin(radY);

      // Main circle contour (filled)
      const sphereCircle = `M ${(cx - r).toFixed(2)},${cy.toFixed(2)}
        A ${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(cx + r).toFixed(2)},${cy.toFixed(2)}
        A ${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(cx - r).toFixed(2)},${cy.toFixed(2)} Z`;
      visibleFaces.push(sphereCircle);
      visibleLines.push(sphereCircle);

      // Equator: front arc visible, back arc hidden
      visibleLines.push(
        `M ${(cx - r).toFixed(2)},${cy.toFixed(2)} A ${r.toFixed(2)},${eqRy.toFixed(2)} 0 0,0 ${(cx + r).toFixed(2)},${cy.toFixed(2)}`,
      );
      if (showHiddenLines) {
        hiddenLines.push(
          `M ${(cx - r).toFixed(2)},${cy.toFixed(2)} A ${r.toFixed(2)},${eqRy.toFixed(2)} 0 0,1 ${(cx + r).toFixed(2)},${cy.toFixed(2)}`,
        );
      }
      break;
    }
  }

  return { visibleFaces, visibleLines, hiddenLines };
}
