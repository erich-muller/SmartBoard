import { useRef, useEffect } from 'react';
import { X, Keyboard, Sparkles, BookOpen, PenTool } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (isOpen) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [isOpen]);

  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      onClick={handleDialogClick}
      onClose={onClose}
      aria-labelledby="shortcuts-modal-title"
    >
      <div className="modal-content">
        <div className="modal-header">
          <div className="modal-title-with-icon">
            <Keyboard size={20} className="modal-title-icon" />
            <h2 id="shortcuts-modal-title" className="modal-title">
              Guia de Recursos & Atalhos
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            title="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="shortcuts-grid">
            {/* Tool Shortcuts */}
            <div className="shortcut-card">
              <h3 className="shortcut-card-title">
                <PenTool size={16} /> Ferramentas
              </h3>
              <ul className="shortcut-list">
                <li>
                  <span>Mover / Selecionar</span> <kbd>V</kbd>
                </li>
                <li>
                  <span>Caneta de escrita suave</span> <kbd>P</kbd>
                </li>
                <li>
                  <span>Marca-texto translúcido</span> <kbd>H</kbd>
                </li>
                <li>
                  <span>Borracha de traços</span> <kbd>E</kbd>
                </li>
                <li>
                  <span>Formas geométricas</span> <kbd>R</kbd>
                </li>
                <li>
                  <span>Curva de Bézier</span> <kbd>B</kbd>
                </li>
                <li>
                  <span>Polígonos regulares</span> <kbd>N</kbd>
                </li>
                <li>
                  <span>Sólidos geométricos 3D</span> <kbd>3</kbd>
                </li>
                <li>
                  <span>Caixa de texto</span> <kbd>T</kbd>
                </li>
                <li>
                  <span>Navegar / Mão</span> <kbd>Espaço</kbd> ou <kbd>M</kbd>
                </li>
              </ul>
            </div>

            {/* Editing and Gestures */}
            <div className="shortcut-card">
              <h3 className="shortcut-card-title">
                <Sparkles size={16} /> Gestos & Recursos
              </h3>
              <ul className="shortcut-list">
                <li>
                  <span>Reconhecer forma à mão livre</span> <span>Segurar traço</span>
                </li>
                <li>
                  <span>Editar vértices do polígono/curva</span> <span>Duplo clique</span>
                </li>
                <li>
                  <span>Editar caixa de texto</span> <span>Duplo clique</span>
                </li>
                <li>
                  <span>Rotação com snap de 15°</span> <span>Automático</span>
                </li>
                <li>
                  <span>Encaixe de bordas e centros</span> <span>Guias azuis</span>
                </li>
                <li>
                  <span>Manter proporção / Ângulo reto</span> <kbd>Shift</kbd>
                </li>
                <li>
                  <span>Mover livre (sem snap)</span> <kbd>Alt</kbd>
                </li>
                <li>
                  <span>Duplicar elemento</span> <kbd>Ctrl</kbd> + <kbd>D</kbd>
                </li>
                <li>
                  <span>Desfazer / Refazer</span> <kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Y</kbd>
                </li>
                <li>
                  <span>Excluir selecionados</span> <kbd>Delete</kbd> ou <kbd>Backspace</kbd>
                </li>
              </ul>
            </div>
          </div>

          {/* Markdown & TeX Box */}
          <div className="shortcut-callout">
            <h3 className="callout-title">
              <BookOpen size={16} /> Suporte a Markdown & TeX nas Caixas de Texto
            </h3>
            <p className="callout-desc">
              Dê um duplo clique em qualquer caixa de texto ou selecione a ferramenta Texto para digitar.
            </p>
            <div className="callout-examples">
              <div className="example-item">
                <code>$f(x) = ax^2 + bx + c$</code>
                <span>Fórmula matemática em linha</span>
              </div>
              <div className="example-item">
                <code>$$\int_0^\pi \sin(x)\,dx = 2$$</code>
                <span>Fórmula em bloco destacado</span>
              </div>
              <div className="example-item">
                <code>&gt; [!NOTE] Nota da aula</code>
                <span>Caixa de aviso estilizada (GitHub Alerts)</span>
              </div>
              <div className="example-item">
                <code>&gt; [!WARNING] Atenção para a prova!</code>
                <span>Caixa de alerta amarela</span>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="modal-btn-primary" onClick={onClose}>
            Entendi
          </button>
        </div>
      </div>
    </dialog>
  );
}

