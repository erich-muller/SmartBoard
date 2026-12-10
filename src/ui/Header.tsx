import { useRef } from 'react';
import {
  Download, FilePlus2, FolderOpen, Keyboard, LayoutTemplate, Menu, Puzzle, Redo2, Undo2,
} from 'lucide-react';
import { useBoard } from '../store/board';
import { listWorkspaces, useRegistry } from '../core/registry';
import { exportDocument, importDocument } from '../store/persistence';
import { createDocument } from '../model/defaults';
import { IconButton, Popover } from './primitives';

export const DIALOGS = {
  page: 'shell.page',
  shortcuts: 'shell.shortcuts',
  plugins: 'shell.plugins',
} as const;

function WorkspaceSwitcher() {
  useRegistry();
  const workspace = useBoard((s) => s.workspace);
  const setWorkspace = useBoard((s) => s.setWorkspace);
  const list = listWorkspaces();
  if (list.length < 2) return null;
  return (
    <div className="workspace-switcher" role="tablist" aria-label="Área">
      {list.map((w) => {
        const Icon = w.icon;
        const active = w.id === workspace;
        return (
          <button
            key={w.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={active ? 'is-active' : ''}
            onClick={() => setWorkspace(w.id)}
          >
            <Icon size={15} strokeWidth={1.75} />
            <span>{w.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function MainMenu() {
  const fileRef = useRef<HTMLInputElement>(null);
  const s = useBoard.getState();

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      s.loadDocument(await importDocument(file));
    } catch {
      alert('Não foi possível abrir este arquivo.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <input ref={fileRef} type="file" accept=".json,.smartboard.json" hidden onChange={onImport} />
      <Popover label="Menu" trigger={<Menu size={18} />} align="end">
        {(close) => {
          const item = (icon: React.ReactNode, label: string, run: () => void, hint?: string) => (
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                close();
                run();
              }}
            >
              {icon}
              <span>{label}</span>
              {hint && <kbd>{hint}</kbd>}
            </button>
          );
          return (
            <div className="menu">
              {item(<FilePlus2 size={15} />, 'Novo quadro', () => {
                if (confirm('Criar um novo quadro? O quadro atual será substituído.')) s.loadDocument(createDocument());
              })}
              {item(<FolderOpen size={15} />, 'Abrir…', () => fileRef.current?.click())}
              {item(<Download size={15} />, 'Salvar cópia', () => exportDocument(useBoard.getState().doc))}
              <div className="menu-sep" />
              {item(<LayoutTemplate size={15} />, 'Página e fundo', () => s.setDialog(DIALOGS.page))}
              {item(<Puzzle size={15} />, 'Plugins', () => s.setDialog(DIALOGS.plugins))}
              {item(<Keyboard size={15} />, 'Atalhos', () => s.setDialog(DIALOGS.shortcuts), '?')}
            </div>
          );
        }}
      </Popover>
    </>
  );
}

export function Header() {
  const title = useBoard((s) => s.doc.title);
  const canUndo = useBoard((s) => s.past.length > 0);
  const canRedo = useBoard((s) => s.future.length > 0);
  const setTitle = useBoard((s) => s.setTitle);
  const undo = useBoard((s) => s.undo);
  const redo = useBoard((s) => s.redo);

  return (
    <header className="header">
      <div className="header-start">
        <div className="brand" aria-label="SmartBoard">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
            <rect x="2.5" y="4" width="19" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M7 13.5l3.2-3.4 2.4 2.2L17 7.5" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 20.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
        <input
          className="doc-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Aula sem título"
          aria-label="Título da aula"
          spellCheck={false}
        />
      </div>
      <WorkspaceSwitcher />
      <div className="header-end">
        <IconButton label="Desfazer (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
          <Undo2 size={17} />
        </IconButton>
        <IconButton label="Refazer (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo}>
          <Redo2 size={17} />
        </IconButton>
        <div className="header-sep" />
        <MainMenu />
      </div>
    </header>
  );
}
