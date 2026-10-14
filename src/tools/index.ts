import type { ToolId } from '../model/types';
import type { ToolHandler } from './types';
import { selectTool } from './select';
import { handTool } from './hand';
import { createPenTool } from './pen';
import { eraserTool } from './eraser';
import { shapeTool } from './shape';
import { textTool } from './text';

export const TOOLS: Record<ToolId, ToolHandler> = {
  select: selectTool,
  hand: handTool,
  pen: createPenTool('pen'),
  highlighter: createPenTool('highlighter'),
  eraser: eraserTool,
  shape: shapeTool,
  text: textTool,
};

export { handTool };

