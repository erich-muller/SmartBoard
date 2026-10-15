import { useEffect, useState } from 'react';
import { useBoard, selectPage } from './store/board';
import { initPersistence } from './store/persistence';
import { Board } from './canvas/Board';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { PropertiesBar } from './components/PropertiesBar';
import { PersonaSwitcher } from './components/PersonaSwitcher';
import { PageModal } from './components/PageModal';
import { EmbedModal } from './components/EmbedModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Calculator } from './components/Calculator';
import { PeriodicTableModal } from './components/chemistry/PeriodicTableModal';
import { AtomModelModal } from './components/chemistry/AtomModelModal';
import { ReactionsModal } from './components/chemistry/ReactionsModal';
import { OrganicCompoundModal } from './components/chemistry/OrganicCompoundModal';
import { GlasswareModal } from './components/chemistry/GlasswareModal';
import { MolarMassModal } from './components/chemistry/MolarMassModal';
import { MechanicsModal } from './components/physics/MechanicsModal';
import { CircuitsModal } from './components/physics/CircuitsModal';
import { OpticsModal } from './components/physics/OpticsModal';
import { WavesModal } from './components/physics/WavesModal';
import { PhysicsCalculatorModal } from './components/physics/PhysicsCalculatorModal';
import { boardApi } from './canvas/insert';
import { finishActiveBezier, cancelActiveBezier } from './tools/bezier';

export function App() {
  const [showShortcuts, setShowShortcuts] = useState(false);

  const setTool = useBoard((s) => s.setTool);
  const undo = useBoard((s) => s.undo);
  const redo = useBoard((s) => s.redo);
  const selectedIds = useBoard((s) => s.selectedIds);
  const deleteElements = useBoard((s) => s.deleteElements);
  const copySelection = useBoard((s) => s.copySelection);
  const paste = useBoard((s) => s.paste);
  const duplicateSelection = useBoard((s) => s.duplicateSelection);
  const editingId = useBoard((s) => s.editingId);
  const dialog = useBoard((s) => s.dialog);
  const setDialog = useBoard((s) => s.setDialog);

  // Initialize persistence once
  useEffect(() => {
    initPersistence();
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/i.test(target.tagName));

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            redo();
          } else {
            undo();
          }
          return;
        }
        if (key === 'y') {
          e.preventDefault();
          redo();
          return;
        }
        if (key === 'c' && !isInput && selectedIds.length > 0) {
          e.preventDefault();
          copySelection();
          return;
        }
        if (key === 'v' && !isInput) {
          e.preventDefault();
          paste();
          return;
        }
        if (key === 'd' && !isInput && selectedIds.length > 0) {
          e.preventDefault();
          duplicateSelection();
          return;
        }
      }

      // If user is typing in a text field, do not hijack single letter shortcuts
      if (isInput || editingId) return;

      // Enter key: edit selected text OR finish active bezier
      if (e.key === 'Enter') {
        const s = useBoard.getState();
        if (s.tool === 'bezier') {
          e.preventDefault();
          finishActiveBezier();
          return;
        }
        if (selectedIds.length === 1) {
          const page = selectPage(s);
          const selEl = page.elements.find((x) => x.id === selectedIds[0]);
          if (selEl?.type === 'text') {
            e.preventDefault();
            s.beginEdit(selEl.id);
            return;
          }
        }
      }

      // Escape key: cancel bezier OR exit vertex editing OR clear selection
      if (e.key === 'Escape') {
        const s = useBoard.getState();
        if (s.tool === 'bezier') {
          e.preventDefault();
          cancelActiveBezier();
          return;
        }
        if (s.vertexEditId) {
          e.preventDefault();
          s.setVertexEditId(null);
          return;
        }
        if (selectedIds.length > 0) {
          e.preventDefault();
          s.setSelection([]);
          return;
        }
      }

      // Delete elements
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        deleteElements(selectedIds);
        return;
      }

      // Tool shortcuts
      const k = e.key.toLowerCase();
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        switch (k) {
          case 'v':
            setTool('select');
            break;
          case 'l':
            setTool('lasso');
            break;
          case 'p':
            setTool('pen');
            break;
          case 'h':
            setTool('highlighter');
            break;
          case 'e':
            setTool('eraser');
            break;
          case 'r':
          case 's':
            setTool('shape');
            break;
          case 'b':
            setTool('bezier');
            break;
          case 'n':
            setTool('polygon');
            break;
          case '3':
            setTool('solid');
            break;
          case 't':
            setTool('text');
            break;
          case 'm':
            setTool('hand');
            break;
          case '+':
          case '=':
            boardApi.zoomBy(1.15);
            break;
          case '-':
            boardApi.zoomBy(0.85);
            break;
          case '0':
            boardApi.fit();
            break;
          case '?':
            setShowShortcuts((prev) => !prev);
            break;
          default:
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    editingId,
    selectedIds,
    undo,
    redo,
    setTool,
    deleteElements,
    copySelection,
    paste,
    duplicateSelection,
  ]);

  return (
    <div className="app-root">
      <Header onOpenShortcuts={() => setShowShortcuts(true)} />
      <main className="board-main" style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <Board />
        <PersonaSwitcher />
        <PropertiesBar />
        <Toolbar />
        <Calculator />
      </main>

      {/* Modals */}
      <PageModal />
      <EmbedModal />
      <ShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />

      {/* Chemistry Modals */}
      <PeriodicTableModal
        isOpen={dialog === 'periodic-table'}
        onClose={() => setDialog(null)}
      />
      <AtomModelModal
        isOpen={dialog === 'atom-model'}
        onClose={() => setDialog(null)}
      />
      <ReactionsModal
        isOpen={dialog === 'reactions'}
        onClose={() => setDialog(null)}
      />
      <OrganicCompoundModal
        isOpen={dialog === 'organic'}
        onClose={() => setDialog(null)}
      />
      <GlasswareModal
        isOpen={dialog === 'glassware'}
        onClose={() => setDialog(null)}
      />
      <MolarMassModal
        isOpen={dialog === 'molar-mass'}
        onClose={() => setDialog(null)}
      />

      {/* Physics Modals */}
      <MechanicsModal
        isOpen={dialog === 'physics-mechanics'}
        onClose={() => setDialog(null)}
      />
      <CircuitsModal
        isOpen={dialog === 'physics-circuits'}
        onClose={() => setDialog(null)}
      />
      <OpticsModal
        isOpen={dialog === 'physics-optics'}
        onClose={() => setDialog(null)}
      />
      <WavesModal
        isOpen={dialog === 'physics-waves'}
        onClose={() => setDialog(null)}
      />
      <PhysicsCalculatorModal
        isOpen={dialog === 'physics-calculator'}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}

export default App;
