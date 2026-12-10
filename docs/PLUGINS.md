# Writing SmartBoard plugins

Everything on the board comes from a plugin, including the essentials (pen, shapes, text). A plugin is a plain object that registers some of the following:

| Key | What it adds |
| --- | --- |
| `elements` | Element types: how they render, which properties can be edited, handles, resizing rules |
| `tools` | Toolbar entries: creation tools, drawing modes, or aid tools (toggles and actions) |
| `workspaces` | Areas in the header (e.g. Chemistry) and the tools they show |
| `panels` | React components rendered over the app (`layer: 'app'`) or inside the zoomed page (`layer: 'page'`) |
| `commands` | Keyboard shortcuts (`mod+shift+k`, `l`, `?`) |
| `snappers` | Functions that adjust drawing points (rulers use this to keep the pen on their edge) |
| `dropHandlers` | Handle data dropped on the page |
| `setup` | Runs on registration and may return a cleanup |

Built-in plugins live in `src/plugins/*` and use the same API, so they are the best reference.

## Principles

1. **Creation tools create editable elements.** Tool options are the element's own `fields`, so whatever the teacher picks before creating can be changed afterwards in the same place.
2. **Adjust on the element when it is natural.** Use a handle (`handles`) for things people want to drag: a liquid level, a focal point, the end of a spring.
3. **Aid tools don't create elements.** Rulers, calculators and reference tables are `kind: 'aid'` with `toggle` + `useActive`, and usually render a `panel`.
4. **Keep it quiet.** No explanatory text inside the UI, no emojis. Use icons with a `label` (shown as a tooltip), and put rarely used fields under `advanced: true`.
5. **Use the design tokens** (`var(--surface)`, `var(--border)`, `var(--text-2)`, `var(--accent)`…) from `src/styles/tokens.css`, and the shared primitives (`FloatingPanel`, `Dialog`, `Popover`, `IconButton`).

## Elements

```ts
import { defineElement } from '../../sdk';

export const thermometer = defineElement<ThermometerElement>({
  type: 'example.thermometer',      // namespaced, stored in documents
  label: 'Termômetro',
  icon: Thermometer,
  render: ThermometerView,          // ({ el, editing, interacting }) => ReactNode, in local coordinates (0..w, 0..h)
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  fields: [
    { key: 'unit', label: 'Escala', type: 'choice', options: [...] },
    { key: 'value', label: 'Leitura', type: 'number' },
    { key: 'liquid', label: 'Líquido', type: 'color' },
    { key: 'showScale', label: 'Números', type: 'toggle', icon: Hash },
    { key: 'precision', label: 'Casas', type: 'slider', min: 0, max: 2, advanced: true },
  ],
  handles: (el) => [{
    id: 'reading',
    x: el.w / 2, y: levelY(el),     // local coordinates
    label: `${el.value} °C`,        // read-out shown next to the handle
    drag: ({ el: start, local }) => ({ value: valueAt(start, local.y) }),
  }],
});
```

An element is `{ id, type, x, y, w, h, rotation, style, locked?, ...yourFields }`. Your own fields live at the top level of the object and are saved with the document.

### Fields

`type` is one of `choice` (segmented, icons when every option has one), `select`, `number`, `slider`, `toggle`, `color` or `text`. Optional settings:

- `visible(values)` hides a field depending on other values.
- `apply(el, value)` returns a custom patch, e.g. to regenerate points when `sides` changes, or to keep a ratio when the capacity changes. When the same field is used as a tool option, `apply(options, value)` returns extra option changes instead.
- `advanced: true` moves the field to the "Ajustes" popover.
- `min`, `max`, `step`, `unit`, `format` and `placeholder` do what their names say.

### Other element options

| Option | Use |
| --- | --- |
| `resize` | `free` (default), `aspect` (corners keep ratio), `text` (width reflows) or `none` |
| `resizeHandles(el)` | Restrict handles, e.g. `[]` for segment-like elements that use endpoint handles |
| `rotatable` | `false` hides the rotation handle |
| `scale(el, sx, sy, { corner })` | Keep inner geometry in sync when the box is resized |
| `vertices` | Enables the generic point editor (double click): `get`, `set`, `closed`, `min`, `normalize` |
| `editable` | In-place editing (double click / Enter); `isEmpty` removes empty elements on exit |
| `onDoubleClick(el)` | Custom double click (e.g. toggle a switch) |
| `interactive` | Has an "interact" mode, like embedded pages |
| `erasable` | The eraser removes it (freehand strokes) |
| `inspector` | Extra React controls appended to the inspector |
| `outline(el)` | Local sample points for lasso selection |

## Tools

```ts
import { createBoxTool, defineTool } from '../../sdk';

const box = createBoxTool({ toolId: 'thermometer', size: () => ({ w: 70, h: 260 }) });

export const thermometerTool = defineTool({
  id: 'thermometer',
  label: 'Termômetro',
  icon: Thermometer,
  kind: 'create',                    // navigate | draw | create | aid
  element: 'example.thermometer',    // its fields become the tool options
  handler: box.handler,
  createAt: box.createAt,            // enables drag & drop from the toolbar
  defaultStyle: { stroke: '#334155', strokeWidth: 2 },
  defaultProps: { unit: 'c', value: 25, liquid: '#ef4444', showScale: true },
  workspaces: ['physics', 'chemistry'],
});
```

Helpers in `src/sdk/tools.ts` cover the usual interactions. Each shows a live preview while dragging, inserts the element, selects it and switches back to the selection tool.

- `createBoxTool`: click places the default size; drag draws a frame. `Shift` keeps the ratio and `Alt` draws from the center.
- `createSegmentTool`: drag from one end to the other (springs, resistors), with optional point snapping.
- `createPathTool`: click node by node, drag to bend, `Enter` or double click to finish (curves, polylines).
- `createChainTool`: connected segments placed one after another without leaving the tool. Each click (or drag) starts at the previous end point. `Esc`, a double click or closing on the first point ends the chain. `onKey` lets keys change options mid-chain (the circuit tool uses 1–8 to pick the component).
- `switchHandler`: one tool with variants that interact differently, e.g. springs dragged as segments versus pulleys framed as boxes.

Handlers may also implement `onHover(ctx, e)`, which runs while a mouse or pen moves over the page with no button pressed. It is useful for previews such as the next segment of a chain.

Aid tools use `toggle` and a `useActive` hook instead of `handler`. One-shot actions such as "insert image" use `run`.

A tool appears in the toolbar when a workspace lists it in `tools`, or when the tool lists the workspace in `workspaces` (`'*'` for all). Tools from required plugins always show.

## Workspaces, panels and commands

```ts
workspaces: [{ id: 'chemistry', label: 'Química', icon: FlaskConical, tools: ['glassware', 'atom'], order: 30 }],
panels: [{ id: 'chemistry.periodic-table', layer: 'app', component: PeriodicTablePanel }],
commands: [{ id: 'basic.lasso', label: 'Laço', shortcut: 'l', run: toggleLasso }],
```

Panels manage their own visibility, usually with a tiny Zustand store toggled by an aid tool.

## State

`useBoard` is the app store. The calls you'll need most:

- `addElements`, `updateElements` and `deleteElements` change the page.
- `setSelection` and `setTool` drive the UI.
- `pushHistory` records an undo step. Handles and fields already do this for you.

`resolveToolStyle(id)` and `resolveToolProps(id)` return the current options of a tool. `makeElementFromTool(id, box)` builds an element from them, and `insertElement(el)` adds it and selects it.

## Loading a plugin from a URL

Any ES module can be installed from **Menu → Plugins**. Its default export is either a plugin object or a function that receives the runtime:

```js
export default function (SmartBoard) {
  const { React, icons, createBoxTool } = SmartBoard;
  return { id: 'me.my-plugin', name: 'Meu plugin', elements: [...], tools: [...] };
}
```

The runtime (`window.SmartBoard`) contains the whole SDK plus `React`, `jsxRuntime` and the Lucide `icons`. A bundler is optional: [examples/plugins/thermometer.js](../examples/plugins/thermometer.js) is a complete plugin written with `React.createElement`. To use JSX, build with React and the SDK marked as externals that map to the runtime.

External plugins run with the same permissions as the app. The plugin list remembers installed URLs and which plugins are turned off. Documents keep elements whose plugin is missing and show a placeholder until it is installed again.

## Checklist

- Namespace your ids (`me.thing`) so they don't collide.
- Elements render in local coordinates and need a hit area (`className="hit-painted"` on a transparent shape) to be selectable.
- Prefer handles and fields over modals.
- Test: create by click and by drag, edit through the inspector, drag every handle, undo and redo, then save and reopen.
