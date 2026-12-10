import { Minus, Plus } from 'lucide-react';
import type { Field } from '../sdk/types';
import { Popover } from './primitives';
import { ColorGrid } from './colors';

interface FieldControlProps {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
  /** Render with a visible label (used inside the "more" popover). */
  stacked?: boolean;
}

/** Renders one declarative field. Used for both tool options and element properties. */
export function FieldControl({ field, value, onChange, stacked }: FieldControlProps) {
  const control = renderControl(field, value, onChange);
  if (!stacked && (field.type === 'choice' || field.type === 'toggle' || field.type === 'color')) return control;
  return (
    <label className={`field${stacked ? ' is-stacked' : ''}`}>
      <span className="field-label">{field.label}</span>
      {control}
    </label>
  );
}

function renderControl(field: Field, value: unknown, onChange: (v: unknown) => void) {
  switch (field.type) {
    case 'choice': {
      const iconOnly = field.options?.every((o) => o.icon);
      return (
        <div className={`segmented${iconOnly ? ' is-icons' : ''}`} role="radiogroup" aria-label={field.label}>
          {field.options?.map((o) => {
            const Icon = o.icon;
            const active = o.value === value;
            return (
              <button
                key={String(o.value)}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? 'is-active' : ''}
                title={o.label}
                onClick={() => onChange(o.value)}
              >
                {Icon ? <Icon size={16} /> : o.label}
              </button>
            );
          })}
        </div>
      );
    }

    case 'select':
      return (
        <select
          className="select"
          value={String(value ?? '')}
          aria-label={field.label}
          onChange={(e) => {
            const opt = field.options?.find((o) => String(o.value) === e.target.value);
            onChange(opt ? opt.value : e.target.value);
          }}
        >
          {field.options?.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      );

    case 'number': {
      const n = Number(value ?? 0);
      const step = field.step ?? 1;
      const clamp = (v: number) => Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, v));
      return (
        <div className="stepper">
          <button type="button" aria-label="Diminuir" disabled={n <= (field.min ?? -Infinity)} onClick={() => onChange(clamp(n - step))}>
            <Minus size={13} />
          </button>
          <input
            type="number"
            value={Number.isFinite(n) ? +n.toFixed(4) : ''}
            min={field.min}
            max={field.max}
            step={step}
            aria-label={field.label}
            onChange={(e) => e.target.value !== '' && onChange(clamp(Number(e.target.value)))}
          />
          <button type="button" aria-label="Aumentar" disabled={n >= (field.max ?? Infinity)} onClick={() => onChange(clamp(n + step))}>
            <Plus size={13} />
          </button>
          {field.unit && <span className="unit">{field.unit}</span>}
        </div>
      );
    }

    case 'slider': {
      const n = Number(value ?? 0);
      return (
        <div className="slider">
          <input
            type="range"
            min={field.min ?? 0}
            max={field.max ?? 100}
            step={field.step ?? 1}
            value={n}
            aria-label={field.label}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          <span className="slider-value">{field.format ? field.format(n) : `${+n.toFixed(2)}${field.unit ?? ''}`}</span>
        </div>
      );
    }

    case 'toggle': {
      const Icon = field.icon;
      const on = Boolean(value);
      if (Icon) {
        return (
          <button
            type="button"
            className={`icon-btn${on ? ' is-active' : ''}`}
            aria-pressed={on}
            title={field.label}
            aria-label={field.label}
            onClick={() => onChange(!on)}
          >
            <Icon size={16} />
          </button>
        );
      }
      return (
        <button type="button" role="switch" aria-checked={on} className={`switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
          <span className="switch-track">
            <span className="switch-thumb" />
          </span>
          <span className="switch-label">{field.label}</span>
        </button>
      );
    }

    case 'color':
      return (
        <Popover label={field.label} trigger={<span className="swatch" style={{ background: String(value) }} />}>
          {(close) => (
            <ColorGrid
              value={String(value)}
              onChange={(c) => {
                onChange(c);
                close();
              }}
            />
          )}
        </Popover>
      );

    case 'text':
      return (
        <input
          className="input input-sm"
          type="text"
          value={String(value ?? '')}
          placeholder={field.placeholder}
          aria-label={field.label}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
        />
      );

    default:
      return null;
  }
}
