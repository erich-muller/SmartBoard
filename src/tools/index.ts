import type { ToolId } from '../model/types';
import type { ToolHandler } from './types';
import { selectTool } from './select';
import { lassoTool } from './lasso';
import { handTool } from './hand';
import { createPenTool } from './pen';
import { eraserTool } from './eraser';
import { shapeTool } from './shape';
import { textTool } from './text';
import { bezierTool } from './bezier';
import { polygonTool } from './polygon';
import { solidTool } from './solid';
import { circuitTool, opticTool, mechanicsTool, atomTool } from './physics';
import { planeTool } from './plane';

export const TOOLS: Record<ToolId, ToolHandler> = {
  select: selectTool,
  lasso: lassoTool,
  hand: handTool,
  pen: createPenTool('pen'),
  highlighter: createPenTool('highlighter'),
  eraser: eraserTool,
  shape: shapeTool,
  bezier: bezierTool,
  polygon: polygonTool,
  solid: solidTool,
  text: textTool,
  circuit: circuitTool,
  optic: opticTool,
  mechanics: mechanicsTool,
  atom: atomTool,
  plane: planeTool,
};

export { handTool };
