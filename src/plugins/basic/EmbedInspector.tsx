import { ExternalLink, MousePointerClick } from 'lucide-react';
import { useBoard } from '../../store/board';
import { IconButton } from '../../ui/primitives';
import type { EmbedElement } from './types';

export function EmbedInspector({ el }: { el: EmbedElement }) {
  const interacting = useBoard((s) => s.interactingId === el.id);
  const setInteracting = useBoard((s) => s.setInteracting);
  return (
    <div className="inspector-group">
      <button
        type="button"
        className={`pill-btn${interacting ? ' is-active' : ''}`}
        onClick={() => setInteracting(interacting ? null : el.id)}
        title="Interagir com a página (duplo clique)"
      >
        <MousePointerClick size={15} />
        {interacting ? 'Interagindo' : 'Interagir'}
      </button>
      <IconButton label="Abrir em nova aba" onClick={() => window.open(el.url, '_blank', 'noopener,noreferrer')}>
        <ExternalLink size={16} />
      </IconButton>
    </div>
  );
}
