import { useEffect } from 'react';
import { initPersistence } from './store/persistence';
import { listPanels, useRegistry } from './core/registry';
import { Board } from './canvas/Board';
import { Header } from './ui/Header';
import { Toolbar } from './ui/Toolbar';
import { Inspector } from './ui/Inspector';
import { ViewControls } from './ui/ViewControls';
import { PageDialog } from './ui/PageDialog';
import { ShortcutsDialog } from './ui/ShortcutsDialog';
import { PluginsDialog } from './ui/PluginsDialog';
import { useClipboard } from './ui/useClipboard';
import { useKeyboard } from './ui/useKeyboard';

export function App() {
  useRegistry();
  useKeyboard();
  useClipboard();
  useEffect(() => {
    initPersistence();
  }, []);

  return (
    <div className="app">
      <Header />
      <main className="workspace">
        <Board />
        <div className="inspector-dock">
          <Inspector />
        </div>
        <Toolbar />
        <ViewControls />
        {listPanels('app').map(({ id, component: Panel }) => (
          <Panel key={id} />
        ))}
      </main>
      <PageDialog />
      <ShortcutsDialog />
      <PluginsDialog />
    </div>
  );
}

export default App;
