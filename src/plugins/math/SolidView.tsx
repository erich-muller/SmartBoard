import type { ElementRenderProps } from '../../sdk/types';
import { dashArray } from '../../canvas/ElementView';
import { computeSolidPaths } from './solids3d';
import type { SolidElement } from './types';

export function SolidView({ el }: ElementRenderProps<SolidElement>) {
  const { style } = el;
  const { visibleFaces, visibleLines, hiddenLines } = computeSolidPaths(el);
  const sw = style.strokeWidth;
  const hasFill = style.fill !== 'transparent';

  return (
    <svg className="el-svg" width={el.w} height={el.h} overflow="visible">
      {hasFill && visibleFaces.map((d, i) => <path key={`f${i}`} d={d} fill={style.fill} stroke="none" />)}
      {hiddenLines.map((d, i) => (
        <path
          key={`h${i}`}
          d={d}
          fill="none"
          stroke={style.stroke}
          strokeWidth={Math.max(1, sw * 0.75)}
          strokeDasharray="4 4"
          strokeLinecap="round"
          opacity={0.6}
        />
      ))}
      {visibleLines.map((d, i) => (
        <path
          key={`v${i}`}
          d={d}
          fill="none"
          stroke={style.stroke}
          strokeWidth={sw}
          strokeDasharray={dashArray(style)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <rect
        width={el.w}
        height={el.h}
        className={hasFill ? 'hit-painted' : 'hit-stroke'}
        fill="transparent"
        stroke="transparent"
        strokeWidth={sw + 12}
      />
    </svg>
  );
}
