import { Sigma, Atom, FlaskConical, Sparkles } from 'lucide-react';
import { useBoard } from '../store/board';
import type { Discipline } from '../model/types';

interface PersonaDef {
  id: Discipline;
  label: string;
  tag: string;
  icon: typeof Sigma;
  color: string;
  description: string;
}

const PERSONAS: PersonaDef[] = [
  {
    id: 'math',
    label: 'Matemática',
    tag: 'Mat',
    icon: Sigma,
    color: '#4f46e5',
    description: 'Geometria plana, espacial 3D, curvas e funções',
  },
  {
    id: 'physics',
    label: 'Física',
    tag: 'Fís',
    icon: Atom,
    color: '#0284c7',
    description: 'Mecânica, vetores de força, óptica e circuitos',
  },
  {
    id: 'chemistry',
    label: 'Química',
    tag: 'Quím',
    icon: FlaskConical,
    color: '#059669',
    description: 'Fórmulas, ligações moleculares e reações',
  },
  {
    id: 'general',
    label: 'Geral',
    tag: 'Geral',
    icon: Sparkles,
    color: '#d97706',
    description: 'Quadro livre, anotações, desenhos e mídias',
  },
];

export function PersonaSwitcher() {
  const discipline = useBoard((s) => s.discipline);
  const setDiscipline = useBoard((s) => s.setDiscipline);

  return (
    <div className="persona-panel-dock" role="toolbar" aria-label="Ambiente de disciplina">
      <div className="persona-dock-inner">
        {PERSONAS.map((p) => {
          const Icon = p.icon;
          const isActive = discipline === p.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`persona-btn ${isActive ? 'active' : ''}`}
              onClick={() => setDiscipline(p.id)}
              title={`${p.label}: ${p.description}`}
              style={{
                '--persona-active-color': p.color,
              } as React.CSSProperties}
            >
              <Icon size={16} className="persona-icon" />
              <span className="persona-label">{p.label}</span>
              {isActive && <span className="persona-indicator" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

