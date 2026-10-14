import type { Point, SolidElement } from '../model/types';

export interface SolidPaths {
  visibleFaces: string[];
  visibleLines: string[];
  hiddenLines: string[];
}

export function computeSolidPaths(el: SolidElement): SolidPaths {
  const { w, h, solidKind, sides, tiltX = 15, tiltY = 25, showHiddenLines = true } = el;
  const radX = (tiltX * Math.PI) / 180;
  const radY = (Math.max(10, Math.min(80, tiltY)) * Math.PI) / 180;

  const cx = w / 2;
  const pad = 16;
  const rx = Math.max(15, w * 0.42);
  const ry = Math.max(8, rx * Math.sin(radY));

  const visibleFaces: string[] = [];
  const visibleLines: string[] = [];
  const hiddenLines: string[] = [];

  const addLine = (p1: Point, p2: Point, isFront: boolean) => {
    const d = `M${p1.x.toFixed(2)},${p1.y.toFixed(2)} L${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
    if (isFront || !showHiddenLines) {
      if (isFront) visibleLines.push(d);
    } else {
      hiddenLines.push(d);
    }
  };

  switch (solidKind) {
    case 'prism': {
      const topY = pad + ry;
      const botY = h - pad - ry;
      const n = Math.max(3, sides || 4);
      const topPts: Point[] = [];
      const botPts: Point[] = [];
      const isFrontVert: boolean[] = [];

      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n + radX - Math.PI / 2;
        const px = cx + rx * Math.cos(a);
        const pyOffset = ry * Math.sin(a);
        topPts.push({ x: px, y: topY + pyOffset });
        botPts.push({ x: px, y: botY + pyOffset });
        // Points with sin(a) >= -0.05 are facing the viewer
        isFrontVert.push(Math.sin(a) >= -0.15);
      }

      // Top face polygon
      const topPath = `M${topPts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' L')} Z`;
      visibleFaces.push(topPath);
      visibleLines.push(topPath);

      // Bottom face edges
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const edgeFront = isFrontVert[i] && isFrontVert[next];
        addLine(botPts[i], botPts[next], edgeFront);
      }

      // Vertical lateral edges
      for (let i = 0; i < n; i++) {
        addLine(topPts[i], botPts[i], isFrontVert[i]);
      }
      break;
    }

    case 'pyramid': {
      const apex: Point = { x: cx, y: pad };
      const botY = h - pad - ry;
      const n = Math.max(3, sides || 4);
      const botPts: Point[] = [];
      const isFrontVert: boolean[] = [];

      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n + radX - Math.PI / 2;
        botPts.push({ x: cx + rx * Math.cos(a), y: botY + ry * Math.sin(a) });
        isFrontVert.push(Math.sin(a) >= -0.15);
      }

      // Bottom base edges
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const edgeFront = isFrontVert[i] && isFrontVert[next];
        addLine(botPts[i], botPts[next], edgeFront);
      }

      // Lateral edges to apex
      for (let i = 0; i < n; i++) {
        addLine(apex, botPts[i], isFrontVert[i]);
      }
      break;
    }

    case 'cylinder': {
      const topY = pad + ry;
      const botY = h - pad - ry;

      // Top ellipse is fully visible
      visibleFaces.push(
        `M${(cx - rx).toFixed(2)},${topY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 1,0 ${(cx + rx).toFixed(2)},${topY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 1,0 ${(cx - rx).toFixed(2)},${topY.toFixed(2)} Z`,
      );
      visibleLines.push(
        `M${(cx - rx).toFixed(2)},${topY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 1,0 ${(cx + rx).toFixed(2)},${topY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 1,0 ${(cx - rx).toFixed(2)},${topY.toFixed(2)}`,
      );

      // Bottom ellipse: front arc visible, back arc hidden
      visibleLines.push(
        `M${(cx - rx).toFixed(2)},${botY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 0,0 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
      );
      if (showHiddenLines) {
        hiddenLines.push(
          `M${(cx - rx).toFixed(2)},${botY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 0,1 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
        );
      }

      // Left & right tangent lines
      visibleLines.push(`M${(cx - rx).toFixed(2)},${topY.toFixed(2)} L${(cx - rx).toFixed(2)},${botY.toFixed(2)}`);
      visibleLines.push(`M${(cx + rx).toFixed(2)},${topY.toFixed(2)} L${(cx + rx).toFixed(2)},${botY.toFixed(2)}`);
      break;
    }

    case 'cone': {
      const apex: Point = { x: cx, y: pad };
      const botY = h - pad - ry;

      // Bottom ellipse: front arc visible, back arc hidden
      visibleLines.push(
        `M${(cx - rx).toFixed(2)},${botY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 0,0 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
      );
      if (showHiddenLines) {
        hiddenLines.push(
          `M${(cx - rx).toFixed(2)},${botY.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 0,1 ${(cx + rx).toFixed(2)},${botY.toFixed(2)}`,
        );
      }

      // Lateral tangent lines from apex to base equator
      visibleLines.push(`M${apex.x.toFixed(2)},${apex.y.toFixed(2)} L${(cx - rx).toFixed(2)},${botY.toFixed(2)}`);
      visibleLines.push(`M${apex.x.toFixed(2)},${apex.y.toFixed(2)} L${(cx + rx).toFixed(2)},${botY.toFixed(2)}`);
      break;
    }

    case 'sphere': {
      const r = Math.min(w, h) * 0.44;
      const cy = h / 2;
      const eqRy = r * Math.sin(radY);

      // Main circle contour
      visibleFaces.push(
        `M${(cx - r).toFixed(2)},${cy.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(cx + r).toFixed(2)},${cy.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(cx - r).toFixed(2)},${cy.toFixed(2)} Z`,
      );
      visibleLines.push(
        `M${(cx - r).toFixed(2)},${cy.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(cx + r).toFixed(2)},${cy.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(cx - r).toFixed(2)},${cy.toFixed(2)}`,
      );

      // Equator: front arc visible, back arc hidden
      visibleLines.push(
        `M${(cx - r).toFixed(2)},${cy.toFixed(2)} A${r.toFixed(2)},${eqRy.toFixed(2)} 0 0,0 ${(cx + r).toFixed(2)},${cy.toFixed(2)}`,
      );
      if (showHiddenLines) {
        hiddenLines.push(
          `M${(cx - r).toFixed(2)},${cy.toFixed(2)} A${r.toFixed(2)},${eqRy.toFixed(2)} 0 0,1 ${(cx + r).toFixed(2)},${cy.toFixed(2)}`,
        );
      }
      break;
    }
  }

  return { visibleFaces, visibleLines, hiddenLines };
}

