/**
 * Example SmartBoard plugin: a thermometer.
 *
 * - A creation tool whose options (scale, range, reading) are the same fields
 *   the teacher edits later in the inspector.
 * - A handle on the element itself to drag the reading.
 *
 * Plain ES module, no build step: everything comes from the runtime the app
 * passes to the default export. Install it from Menu → Plugins with the URL
 * of this file.
 */
export default function thermometerPlugin(SB) {
  const { React, icons, createBoxTool, dashArray } = SB;
  const h = React.createElement;

  const UNITS = { c: '°C', f: '°F', k: 'K' };

  /** Geometry shared by the view and the handle. */
  function layout(el) {
    const bulbR = Math.min(el.w * 0.32, el.h * 0.12);
    const tubeW = bulbR * 0.9;
    const cx = el.w / 2;
    const bulbCy = el.h - bulbR - 2;
    const top = tubeW / 2 + 2;
    const bottom = bulbCy - bulbR * 0.6;
    const t = Math.max(0, Math.min(1, (el.value - el.min) / (el.max - el.min || 1)));
    return { cx, bulbR, tubeW, bulbCy, top, bottom, levelY: bottom - (bottom - top) * t };
  }

  function ThermometerView({ el }) {
    const g = layout(el);
    const { stroke, strokeWidth } = el.style;
    const ticks = [];
    const step = (el.max - el.min) / 10;
    for (let i = 0; i <= 10; i++) {
      const y = g.bottom - ((g.bottom - g.top) * i) / 10;
      const major = i % 5 === 0;
      ticks.push(h('line', { key: `t${i}`, x1: g.cx + g.tubeW / 2 + 3, x2: g.cx + g.tubeW / 2 + (major ? 12 : 7), y1: y, y2: y }));
      if (major && el.showScale) {
        ticks.push(
          h('text', { key: `l${i}`, x: g.cx + g.tubeW / 2 + 15, y, dominantBaseline: 'central', fontSize: 11, stroke: 'none', fill: stroke },
            Math.round(el.min + step * i)),
        );
      }
    }
    return h('svg', { className: 'el-svg', width: el.w, height: el.h, overflow: 'visible' },
      // Liquid column and bulb
      h('rect', { x: g.cx - g.tubeW / 4, y: g.levelY, width: g.tubeW / 2, height: g.bulbCy - g.levelY, fill: el.liquid }),
      h('circle', { cx: g.cx, cy: g.bulbCy, r: g.bulbR * 0.72, fill: el.liquid }),
      // Glass
      h('path', {
        d: `M ${g.cx - g.tubeW / 2} ${g.bulbCy - g.bulbR * 0.75} V ${g.top} a ${g.tubeW / 2} ${g.tubeW / 2} 0 0 1 ${g.tubeW} 0 V ${g.bulbCy - g.bulbR * 0.75}`,
        fill: 'none', stroke, strokeWidth, strokeDasharray: dashArray(el.style), strokeLinecap: 'round',
      }),
      h('circle', { cx: g.cx, cy: g.bulbCy, r: g.bulbR, fill: 'none', stroke, strokeWidth }),
      h('g', { stroke, strokeWidth: 1, opacity: 0.8, fontFamily: 'system-ui, sans-serif' }, ticks),
      h('rect', { width: el.w, height: el.h, className: 'hit-painted', fill: 'transparent' }),
    );
  }

  const fields = [
    {
      key: 'unit', label: 'Escala', type: 'choice',
      options: [{ value: 'c', label: '°C' }, { value: 'f', label: '°F' }, { value: 'k', label: 'K' }],
    },
    { key: 'min', label: 'Mínimo', type: 'number', step: 10 },
    { key: 'max', label: 'Máximo', type: 'number', step: 10 },
    { key: 'value', label: 'Leitura', type: 'number', step: 1 },
    { key: 'liquid', label: 'Líquido', type: 'color' },
    { key: 'showScale', label: 'Números', type: 'toggle', icon: icons.Hash },
  ];

  const tool = createBoxTool({ toolId: 'thermometer', size: () => ({ w: 70, h: 260 }), min: 30 });

  return {
    id: 'example.thermometer',
    name: 'Termômetro',
    version: '1.0.0',
    description: 'Exemplo de plugin externo: termômetro com leitura ajustável.',
    elements: [
      {
        type: 'example.thermometer',
        label: 'Termômetro',
        icon: icons.Thermometer,
        render: ThermometerView,
        styleKeys: ['stroke', 'strokeWidth', 'opacity'],
        fields,
        handles: (el) => {
          const g = layout(el);
          return [
            {
              id: 'reading',
              x: g.cx,
              y: g.levelY,
              label: `${Math.round(el.value)} ${UNITS[el.unit] ?? ''}`,
              cursor: 'ns-resize',
              drag: ({ el: start, local }) => {
                const s = layout(start);
                const t = (s.bottom - Math.max(s.top, Math.min(s.bottom, local.y))) / (s.bottom - s.top);
                return { value: Math.round(start.min + t * (start.max - start.min)) };
              },
            },
          ];
        },
      },
    ],
    tools: [
      {
        id: 'thermometer',
        label: 'Termômetro',
        icon: icons.Thermometer,
        kind: 'create',
        element: 'example.thermometer',
        handler: tool.handler,
        createAt: tool.createAt,
        workspaces: ['physics', 'chemistry'],
        defaultStyle: { stroke: '#334155', strokeWidth: 2 },
        defaultProps: { unit: 'c', min: -10, max: 110, value: 25, liquid: '#ef4444', showScale: true },
      },
    ],
  };
}
