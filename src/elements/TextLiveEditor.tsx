import { useState, useRef, useLayoutEffect } from 'react';
import {
  Heading1,
  Heading2,
  Bold,
  Italic,
  Sigma,
  Table,
  Code,
  AlertCircle,
  AlertTriangle,
  Check,
  Columns2,
  SquareCode,
  Eye,
} from 'lucide-react';
import { MarkdownView } from '../lib/markdown';
import { useBoard } from '../store/board';
import type { TextElement } from '../model/types';

interface TextLiveEditorProps {
  el: TextElement;
  onFinish: () => void;
}

export function TextLiveEditor({ el, onFinish }: TextLiveEditorProps) {
  const [mode, setMode] = useState<'split' | 'edit' | 'preview'>('split');
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const ta = areaRef.current;
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }, []);

  const insertSnippet = (before: string, after = '', placeholder = '') => {
    const ta = areaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const val = ta.value;
    const selected = val.substring(start, end) || placeholder;
    const replacement = before + selected + after;
    const nextVal = val.substring(0, start) + replacement + val.substring(end);
    useBoard.getState().updateElements([el.id], { text: nextVal });
    setTimeout(() => {
      ta.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      ta.setSelectionRange(cursorStart, cursorEnd);
    }, 0);
  };

  return (
    <div className="text-live-editor-wrapper" onClick={(e) => e.stopPropagation()}>
      {/* Top formatting action bar */}
      <div className="text-live-toolbar" onMouseDown={(e) => e.preventDefault()}>
        <div className="text-tool-group">
          <button
            type="button"
            className="text-tool-btn"
            title="Título Principal (# )"
            onClick={() => insertSnippet('# ', '\n', 'Título')}
          >
            <Heading1 size={15} />
          </button>
          <button
            type="button"
            className="text-tool-btn"
            title="Subtítulo (## )"
            onClick={() => insertSnippet('## ', '\n', 'Subtítulo')}
          >
            <Heading2 size={15} />
          </button>
        </div>

        <div className="text-tool-divider" />

        <div className="text-tool-group">
          <button
            type="button"
            className="text-tool-btn"
            title="Negrito (**texto**)"
            onClick={() => insertSnippet('**', '**', 'negrito')}
          >
            <Bold size={15} />
          </button>
          <button
            type="button"
            className="text-tool-btn"
            title="Itálico (*texto*)"
            onClick={() => insertSnippet('*', '*', 'itálico')}
          >
            <Italic size={15} />
          </button>
        </div>

        <div className="text-tool-divider" />

        <div className="text-tool-group">
          <button
            type="button"
            className="text-tool-btn"
            title="Equação Inline ($x$)"
            onClick={() => insertSnippet('$', '$', 'x_1^2 + y_1^2 = r^2')}
          >
            <Sigma size={15} />
            <span className="text-tool-badge">inline</span>
          </button>
          <button
            type="button"
            className="text-tool-btn"
            title="Equação em Bloco ($$...$$)"
            onClick={() => insertSnippet('$$\n', '\n$$', '\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}')}
          >
            <Sigma size={15} />
            <span className="text-tool-badge">bloco</span>
          </button>
        </div>

        <div className="text-tool-divider" />

        <div className="text-tool-group">
          <button
            type="button"
            className="text-tool-btn"
            title="Tabela Markdown"
            onClick={() =>
              insertSnippet(
                '\n| Cabeçalho 1 | Cabeçalho 2 |\n| :--- | :--- |\n| Dado A | Dado B |\n| Dado C | Dado D |\n'
              )
            }
          >
            <Table size={15} />
          </button>
          <button
            type="button"
            className="text-tool-btn"
            title="Bloco de Código Python / JS"
            onClick={() => insertSnippet('```python\n', '\n```', '# Código Python\ndef resolver():\n    return 42')}
          >
            <Code size={15} />
          </button>
          <button
            type="button"
            className="text-tool-btn"
            title="Caixa de Alerta: Nota"
            onClick={() => insertSnippet('> [!NOTE]\n> ', '\n', 'Escreva uma observação importante')}
          >
            <AlertCircle size={15} />
          </button>
          <button
            type="button"
            className="text-tool-btn"
            title="Caixa de Alerta: Atenção"
            onClick={() => insertSnippet('> [!WARNING]\n> ', '\n', 'Atenção aos sinais ou condições de existência')}
          >
            <AlertTriangle size={15} />
          </button>
        </div>

        <div className="text-tool-divider" />

        {/* View mode toggle */}
        <div className="text-tool-group">
          <button
            type="button"
            className={`text-mode-btn ${mode === 'split' ? 'active' : ''}`}
            title="Visualização Dividida (Editor + Prévia ao Vivo)"
            onClick={() => setMode('split')}
          >
            <Columns2 size={14} />
            <span>Dividido</span>
          </button>
          <button
            type="button"
            className={`text-mode-btn ${mode === 'edit' ? 'active' : ''}`}
            title="Apenas Editor Markdown"
            onClick={() => setMode('edit')}
          >
            <SquareCode size={14} />
          </button>
          <button
            type="button"
            className={`text-mode-btn ${mode === 'preview' ? 'active' : ''}`}
            title="Apenas Prévia Renderizada"
            onClick={() => setMode('preview')}
          >
            <Eye size={14} />
          </button>
        </div>

        {/* Concluir */}
        <button
          type="button"
          className="text-finish-btn"
          title="Concluir edição (Ctrl+Enter ou Esc)"
          onClick={onFinish}
        >
          <Check size={14} />
          <span>Concluir</span>
        </button>
      </div>

      {/* Editor & Live Preview Body */}
      <div className={`text-live-body mode-${mode}`}>
        {(mode === 'split' || mode === 'edit') && (
          <div className="text-pane text-editor-pane">
            <textarea
              ref={areaRef}
              className="text-live-textarea"
              value={el.text}
              spellCheck
              placeholder="Digite em Markdown ou LaTeX ($...$). Exemplos: # Título, **negrito**, $\frac{x_1^2}{2}$"
              onChange={(e) => useBoard.getState().updateElements([el.id], { text: e.target.value })}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
                  e.preventDefault();
                  onFinish();
                }
              }}
            />
          </div>
        )}

        {(mode === 'split' || mode === 'preview') && (
          <div className="text-pane text-preview-pane">
            <div className="text-preview-header">
              <span className="live-dot" />
              <span>Prévia ao Vivo</span>
            </div>
            <div className="text-preview-scroll">
              {el.text.trim() ? (
                <MarkdownView text={el.text} live />
              ) : (
                <div className="md-preview-placeholder">A prévia renderizada aparecerá aqui enquanto você digita…</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="text-live-footer">
        <span>Ctrl + Enter para concluir • Esc para sair • LaTeX e Markdown suportados</span>
      </div>
    </div>
  );
}
