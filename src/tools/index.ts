import type { ToolId } from '../model/types';
import type { ToolHandler } from './types';
import { selectTool } from './select';
import { handTool } from './hand';
import { createPenTool } from './pen';
import { eraserTool } from './eraser';
import { shapeTool } from './shape';
import { textTool } from './text';
import { bezierTool } from './bezier';
import { polygonTool } from './polygon';
import { solidTool } from './solid';

export const TOOLS: Record<ToolId, ToolHandler> = {
  select: selectTool,
  hand: handTool,
  pen: createPenTool('pen'),
  highlighter: createPenTool('highlighter'),
  eraser: eraserTool,
  shape: shapeTool,
  bezier: bezierTool,
  polygon: polygonTool,
  solid: solidTool,
  text: textTool,
};

export { handTool };
