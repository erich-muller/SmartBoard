import { FILL_COLORS, INK_COLORS } from '../model/defaults';

interface ColorGridProps {
  value: string;
  onChange: (color: string) => void;
  colors?: string[];
  allowTransparent?: boolean;
}

/** Palette with a custom color picker at the end. */
export function ColorGrid({ value, onChange, colors = INK_COLORS, allowTransparent }: ColorGridProps) {
  const list = allowTransparent ? FILL_COLORS : colors;
  const isHex = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <div className="color-grid">
      {list.map((c) => (
        <button
          key={c}
          type="button"
          className={`swatch-btn${c === value ? ' is-active' : ''}${c === 'transparent' ? ' is-none' : ''}`}
          style={c === 'transparent' ? undefined : { background: c }}
          title={c === 'transparent' ? 'Sem preenchimento' : c}
          aria-label={c === 'transparent' ? 'Sem preenchimento' : c}
          onClick={() => onChange(c)}
        />
      ))}
      <label className="swatch-btn is-custom" title="Personalizada">
        <input type="color" value={isHex ? value : '#000000'} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
