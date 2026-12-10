import { useBoard } from '../store/board';
import { listCommands, listTools, useRegistry } from '../core/registry';
import { Dialog } from './primitives';
import { DIALOGS } from './Header';

const GENERAL: [string, string][] = [
  ['Ctrl Z', 'Desfazer'],
  ['Ctrl Shift Z', 'Refazer'],
  ['Ctrl C / V', 'Copiar / colar'],
  ['Ctrl D', 'Duplicar'],
  ['Ctrl A', 'Selecionar tudo'],
  ['Del', 'Excluir'],
  ['Setas', 'Mover seleção (Shift: 10px)'],
  ['Enter', 'Editar texto / concluir curva'],
  ['Esc', 'Cancelar / limpar seleção'],
  ['Espaço', 'Mover tela (arrastar)'],
  ['Ctrl + roda', 'Zoom'],
  ['Shift', 'Manter proporção / ângulos de 15°'],
  ['Alt', 'Desenhar do centro · duplicar ao arrastar'],
  ['Duplo clique', 'Editar texto ou pontos'],
];

function keyLabel(k: string) {
  return k
    .split('+')
    .map((p) => (p === 'mod' ? 'Ctrl' : p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)))
    .join(' ');
}

export function ShortcutsDialog() {
  useRegistry();
  const open = useBoard((s) => s.dialog === DIALOGS.shortcuts);
  const close = () => useBoard.getState().setDialog(null);
  const tools = listTools().filter((t) => t.shortcut);
  const commands = listCommands();

  return (
    <Dialog open={open} onClose={close} title="Atalhos" width={640}>
      <div className="shortcut-columns">
        <dl className="shortcut-list">
          {tools.map((t) => (
            <div key={t.id}>
              <dt>{t.label}</dt>
              <dd><kbd>{keyLabel(t.shortcut!)}</kbd></dd>
            </div>
          ))}
          {commands.map((c) => (
            <div key={c.id}>
              <dt>{c.label}</dt>
              <dd><kbd>{keyLabel(c.shortcut)}</kbd></dd>
            </div>
          ))}
        </dl>
        <dl className="shortcut-list">
          {GENERAL.map(([k, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd><kbd>{k}</kbd></dd>
            </div>
          ))}
        </dl>
      </div>
    </Dialog>
  );
}
