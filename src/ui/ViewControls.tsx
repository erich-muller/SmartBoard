import { ChevronLeft, ChevronRight, Maximize, Minus, Plus, Settings2 } from 'lucide-react';
import { useBoard } from '../store/board';
import { viewport } from '../canvas/viewport';
import { IconButton } from './primitives';
import { DIALOGS } from './Header';

/** Bottom-right cluster: page navigation and zoom. */
export function ViewControls() {
  const zoom = useBoard((s) => s.zoom);
  const pages = useBoard((s) => s.doc.pages);
  const pageId = useBoard((s) => s.pageId);
  const s = useBoard.getState();
  const index = Math.max(0, pages.findIndex((p) => p.id === pageId));

  return (
    <div className="view-controls">
      <div className="control-group" aria-label="Páginas">
        <IconButton label="Página anterior" disabled={index === 0} onClick={() => s.setPage(pages[index - 1].id)}>
          <ChevronLeft size={16} />
        </IconButton>
        <button type="button" className="control-readout" title="Página e fundo" onClick={() => s.setDialog(DIALOGS.page)}>
          {index + 1} / {pages.length}
        </button>
        <IconButton label="Próxima página" disabled={index >= pages.length - 1} onClick={() => s.setPage(pages[index + 1].id)}>
          <ChevronRight size={16} />
        </IconButton>
        <IconButton label="Nova página" onClick={() => s.addPage()}>
          <Plus size={16} />
        </IconButton>
        <IconButton label="Página e fundo" onClick={() => s.setDialog(DIALOGS.page)}>
          <Settings2 size={16} />
        </IconButton>
      </div>
      <div className="control-group" aria-label="Zoom">
        <IconButton label="Reduzir (-)" onClick={() => viewport.zoomBy(0.85)}>
          <Minus size={16} />
        </IconButton>
        <button type="button" className="control-readout" title="100%" onClick={() => viewport.zoomTo(1)}>
          {Math.round(zoom * 100)}%
        </button>
        <IconButton label="Ampliar (+)" onClick={() => viewport.zoomBy(1.15)}>
          <Plus size={16} />
        </IconButton>
        <IconButton label="Ajustar à tela (0)" onClick={() => viewport.fit()}>
          <Maximize size={15} />
        </IconButton>
      </div>
    </div>
  );
}
