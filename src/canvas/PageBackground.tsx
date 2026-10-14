import { useId } from 'react';
import { isDarkColor } from '../model/defaults';
import type { PageBackground as Bg } from '../model/types';

export function PageBackground({ bg, width, height }: { bg: Bg; width: number; height: number }) {
  const dark = isDarkColor(bg.color);
  const ink = dark ? 'rgba(255,255,255,0.16)' : 'rgba(52,84,140,0.16)';
  const inkStrong = dark ? 'rgba(255,255,255,0.28)' : 'rgba(52,84,140,0.28)';
  const accent = dark ? 'rgba(255,170,170,0.35)' : 'rgba(239,68,68,0.35)';
  const s = Math.max(8, bg.spacing);
  const id = `pat${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  let pattern: React.ReactNode = null;
  let extra: React.ReactNode = null;
  switch (bg.pattern) {
    case 'lines':
      pattern = (
        <pattern id={id} width={width} height={s} patternUnits="userSpaceOnUse" y={s * 2}>
          <line x1={0} y1={s - 0.5} x2={width} y2={s - 0.5} stroke={inkStrong} strokeWidth={1} />
        </pattern>
      );
      extra = <line x1={s * 2.5} y1={0} x2={s * 2.5} y2={height} stroke={accent} strokeWidth={1.5} />;
      break;
    case 'grid':
      pattern = (
        <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
          <path d={`M${s} 0 L0 0 0 ${s}`} fill="none" stroke={ink} strokeWidth={1} />
        </pattern>
      );
      break;
    case 'graph': {
      const minor = s / 2;
      const major = minor * 5;
      pattern = (
        <pattern id={id} width={major} height={major} patternUnits="userSpaceOnUse">
          {[1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${i * minor} 0 V${major} M0 ${i * minor} H${major}`} stroke={ink} strokeWidth={0.6} />
          ))}
          <path d={`M${major} 0 L0 0 0 ${major}`} fill="none" stroke={inkStrong} strokeWidth={1.1} />
        </pattern>
      );
      break;
    }
    case 'dots':
      pattern = (
        <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
          <circle cx={s / 2} cy={s / 2} r={1.7} fill={inkStrong} />
        </pattern>
      );
      break;
    case 'circles':
      pattern = (
        <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
          <circle cx={s / 2} cy={s / 2} r={s * 0.32} fill="none" stroke={ink} strokeWidth={1} />
        </pattern>
      );
      break;
    case 'isometric': {
      const h = s * Math.sqrt(3);
      pattern = (
        <pattern id={id} width={s} height={h} patternUnits="userSpaceOnUse">
          <path
            d={`M0 0 H${s} M0 ${h / 2} H${s} M0 0 L${s} ${h} M${s} 0 L0 ${h}`}
            fill="none"
            stroke={ink}
            strokeWidth={1}
          />
        </pattern>
      );
      break;
    }
    default:
      break;
  }

  return (
    <svg className="page-bg" width={width} height={height} aria-hidden>
      <rect width={width} height={height} fill={bg.color} />
      {pattern && (
        <>
          <defs>{pattern}</defs>
          <rect width={width} height={height} fill={`url(#${id})`} />
        </>
      )}
      {extra}
    </svg>
  );
}
