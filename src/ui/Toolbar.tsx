import { Fragment } from 'react';
import { useBoard } from '../store/board';
import { getTool, listPlugins, listTools, listWorkspaces, useRegistry } from '../core/registry';
import type { ToolDef, ToolKind } from '../sdk/types';
import { TOOL_DRAG_MIME } from '../canvas/Board';

const KIND_ORDER: ToolKind[] = ['navigate', 'draw', 'create', 'aid'];

/** Core tools (from required plugins) followed by the tools of the active workspace. */
export function useToolbarTools(): ToolDef[][] {
  useRegistry();
  const workspaceId = useBoard((s) => s.workspace);
  const core = listPlugins()
    .filter((p) => p.plugin.required)
    .flatMap((p) => p.plugin.tools ?? [])
    .filter((t) => !t.hidden);
  const workspace = listWorkspaces().find((w) => w.id === workspaceId);
  // Tools listed by the workspace, then tools that ask to join it (e.g. from external plugins).
  const listed = (workspace?.tools ?? []).map((id) => getTool(id));
  const joining = listTools().filter((t) => t.workspaces?.includes(workspaceId) || t.workspaces?.includes('*'));
  const extra = [...new Set([...listed, ...joining])].filter(
    (t): t is ToolDef => !!t && !t.hidden && !core.includes(t),
  );

  const [nav, draw, create, aid] = KIND_ORDER.map((k) => core.filter((t) => t.kind === k));
  const wsCreate = extra.filter((t) => t.kind !== 'aid');
  const wsAid = extra.filter((t) => t.kind === 'aid');
  return [nav, draw, create, wsCreate, [...aid, ...wsAid]].filter((g) => g.length);
}

function tooltip(t: ToolDef) {
  return t.shortcut ? `${t.label} (${t.shortcut.toUpperCase()})` : t.label;
}

function ModeButton({ tool }: { tool: ToolDef }) {
  const active = useBoard((s) => s.tool === tool.id);
  const Icon = (tool.useIcon ?? (() => tool.icon))();
  return (
    <button
      type="button"
      className={`tool-btn${active ? ' is-active' : ''}`}
      title={tooltip(tool)}
      aria-label={tool.label}
      aria-pressed={active}
      draggable={!!tool.createAt}
      onDragStart={(e) => e.dataTransfer.setData(TOOL_DRAG_MIME, tool.id)}
      onClick={() => useBoard.getState().setTool(tool.id)}
    >
      <Icon size={19} strokeWidth={1.75} />
    </button>
  );
}

function ToggleButton({ tool }: { tool: ToolDef }) {
  const active = (tool.useActive ?? (() => false))();
  const Icon = tool.icon;
  return (
    <button
      type="button"
      className={`tool-btn${active ? ' is-active' : ''}`}
      title={tooltip(tool)}
      aria-label={tool.label}
      aria-pressed={active}
      onClick={() => tool.toggle?.()}
    >
      <Icon size={19} strokeWidth={1.75} />
    </button>
  );
}

function ActionButton({ tool }: { tool: ToolDef }) {
  const Icon = tool.icon;
  return (
    <button type="button" className="tool-btn" title={tooltip(tool)} aria-label={tool.label} onClick={() => tool.run?.()}>
      <Icon size={19} strokeWidth={1.75} />
    </button>
  );
}

export function ToolButton({ tool }: { tool: ToolDef }) {
  if (tool.handler) return <ModeButton tool={tool} />;
  if (tool.toggle) return <ToggleButton tool={tool} />;
  return <ActionButton tool={tool} />;
}

export function Toolbar() {
  const groups = useToolbarTools();
  return (
    <nav className="toolbar" aria-label="Ferramentas">
      {groups.map((group, i) => (
        <Fragment key={i}>
          {i > 0 && <div className="toolbar-sep" />}
          {group.map((t) => (
            <ToolButton key={t.id} tool={t} />
          ))}
        </Fragment>
      ))}
    </nav>
  );
}
