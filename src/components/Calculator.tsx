import { useState, useRef, useCallback } from 'react';
import {
  Calculator as CalcIcon,
  X,
  PlusSquare,
  CornerDownLeft,
  Delete,
} from 'lucide-react';
import { useBoard, selectPage } from '../store/board';
import { uid } from '../model/defaults';
import type { TextElement } from '../model/types';

// Factorial helper
function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

// Helper to auto-close unclosed parentheses for instant calculations
function autoCloseParens(str: string): string {
  let openCount = 0;
  for (const ch of str) {
    if (ch === '(') openCount++;
    else if (ch === ')') {
      if (openCount > 0) openCount--;
    }
  }
  return str + ')'.repeat(openCount);
}

export function Calculator() {
  const calculator = useBoard((s) => s.calculator);
  const setCalculator = useBoard((s) => s.setCalculator);
  const addElements = useBoard((s) => s.addElements);

  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('');
  const [angleMode, setAngleMode] = useState<'deg' | 'rad'>('deg');

  // Dragging support for floating window
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, startLeft: 0, startTop: 0 });
  const windowRef = useRef<HTMLDivElement>(null);

  const evaluateExpression = useCallback((raw: string) => {
    if (!raw.trim()) return '';
    try {
      const closed = autoCloseParens(raw.trim());
      // Sanitize and replace math functions
      let prepared = closed
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/π/g, 'Math.PI')
        .replace(/\be\b/g, 'Math.E')
        .replace(/√\(([^)]+)\)/g, 'Math.sqrt($1)')
        .replace(/√([0-9.]+)/g, 'Math.sqrt($1)')
        .replace(/\^/g, '**');

      // Handle trig with angle mode
      if (angleMode === 'deg') {
        prepared = prepared
          .replace(/sin\(([^)]+)\)/g, 'Math.sin(($1) * Math.PI / 180)')
          .replace(/cos\(([^)]+)\)/g, 'Math.cos(($1) * Math.PI / 180)')
          .replace(/tan\(([^)]+)\)/g, 'Math.tan(($1) * Math.PI / 180)')
          .replace(/asin\(([^)]+)\)/g, '(Math.asin($1) * 180 / Math.PI)')
          .replace(/acos\(([^)]+)\)/g, '(Math.acos($1) * 180 / Math.PI)')
          .replace(/atan\(([^)]+)\)/g, '(Math.atan($1) * 180 / Math.PI)');
      } else {
        prepared = prepared
          .replace(/sin\(/g, 'Math.sin(')
          .replace(/cos\(/g, 'Math.cos(')
          .replace(/tan\(/g, 'Math.tan(')
          .replace(/asin\(/g, 'Math.asin(')
          .replace(/acos\(/g, 'Math.acos(')
          .replace(/atan\(/g, 'Math.atan(');
      }

      prepared = prepared
        .replace(/ln\(/g, 'Math.log(')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/abs\(/g, 'Math.abs(');

      // Handle factorial n!
      prepared = prepared.replace(/([0-9]+)!/g, (_, n) => `${factorial(Number(n))}`);

      // Evaluate safely with restricted scope
      const fn = new Function(`"use strict"; return (${prepared});`);
      const val = fn();
      if (typeof val === 'number') {
        if (!isFinite(val)) return 'Indefinido';
        return +val.toFixed(8).replace(/\.?0+$/, '') + '';
      }
      return '';
    } catch {
      return '';
    }
  }, [angleMode]);

  const handleEqual = () => {
    if (!expr) return;
    const closed = autoCloseParens(expr);
    const res = evaluateExpression(closed);
    if (res && res !== 'Erro') {
      setExpr(closed);
      setResult(res);
    } else {
      setResult('Erro');
    }
  };

  const handleAppend = (token: string) => {
    setExpr((prev) => prev + token);
  };

  const handleClear = () => {
    setExpr('');
    setResult('');
  };

  const handleDelete = () => {
    setExpr((prev) => prev.slice(0, -1));
  };

  const handleInsertOnBoard = () => {
    if (!expr && !result) return;
    const closed = autoCloseParens(expr);
    const curRes = result || evaluateExpression(closed);
    const content = closed && curRes ? `$$${closed} = ${curRes}$$` : `${curRes || closed}`;
    
    // Add text element to page
    const s = useBoard.getState();
    const page = selectPage(s);
    const centerX = page.width / 2 - 120;
    const centerY = (window.innerHeight * 0.4) / s.zoom;

    const el: TextElement = {
      id: uid(),
      type: 'text',
      text: content,
      x: Math.max(50, centerX),
      y: Math.max(50, centerY),
      w: 240,
      h: 60,
      rotation: 0,
      style: {
        fill: '#ffffff',
        stroke: '#cbd5e1',
        strokeWidth: 1,
        dash: 'solid',
        opacity: 1,
        fontSize: 24,
        textColor: '#0f172a',
      },
    };
    addElements([el], { select: true });
  };

  // Header pointerdown for dragging
  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startLeft: calculator.x,
      startTop: calculator.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setCalculator({
      x: Math.max(10, dragStartRef.current.startLeft + dx),
      y: Math.max(10, dragStartRef.current.startTop + dy),
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  };

  if (!calculator.open) return null;

  const isSci = calculator.mode === 'scientific';

  return (
    <div
      ref={windowRef}
      className={`calc-floating-widget ${isSci ? 'is-scientific' : 'is-simple'}`}
      style={{ left: calculator.x, top: calculator.y }}
    >
      {/* Header with drag area and toggles */}
      <div
        className="calc-header"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div className="calc-title-area">
          <CalcIcon size={16} />
          <span>Calculadora</span>
        </div>

        <div className="calc-mode-switcher">
          <button
            type="button"
            className={`calc-mode-btn ${!isSci ? 'active' : ''}`}
            onClick={() => setCalculator({ mode: 'simple' })}
          >
            Básica
          </button>
          <button
            type="button"
            className={`calc-mode-btn ${isSci ? 'active' : ''}`}
            onClick={() => setCalculator({ mode: 'scientific' })}
          >
            Científica
          </button>
        </div>

        <button
          type="button"
          className="calc-close-btn"
          onClick={() => setCalculator({ open: false })}
          title="Fechar calculadora"
        >
          <X size={16} />
        </button>
      </div>

      {/* Screen Display */}
      <div className="calc-screen">
        <div className="calc-expr-line" title={expr}>
          {expr || '0'}
        </div>
        <div className="calc-result-line">
          {result ? `= ${result}` : evaluateExpression(expr) ? `= ${evaluateExpression(expr)}` : ''}
        </div>
      </div>

      {/* Insert on board button */}
      <div className="calc-action-bar">
        <button
          type="button"
          className="calc-board-insert-btn"
          onClick={handleInsertOnBoard}
          title="Inserir cálculo como caixa de texto no quadro"
        >
          <PlusSquare size={14} />
          <span>Inserir no Quadro</span>
        </button>

        {isSci && (
          <button
            type="button"
            className="calc-angle-btn"
            onClick={() => setAngleMode(angleMode === 'deg' ? 'rad' : 'deg')}
            title="Alternar unidade angular (Graus / Radianos)"
          >
            {angleMode.toUpperCase()}
          </button>
        )}
      </div>

      {/* Keypad Grid */}
      <div className={`calc-keypad ${isSci ? 'keypad-scientific' : 'keypad-simple'}`}>
        {isSci && (
          <div className="calc-sci-col">
            <button type="button" className="calc-key fn" onClick={() => handleAppend('sin(')}>sin</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('cos(')}>cos</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('tan(')}>tan</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('asin(')}>asin</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('acos(')}>acos</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('atan(')}>atan</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('ln(')}>ln</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('log(')}>log</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('π')}>π</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('e')}>e</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('^')}>xʸ</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('^2')}>x²</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('√(')}>√</button>
            <button type="button" className="calc-key fn" onClick={() => handleAppend('!')}>n!</button>
          </div>
        )}

        <div className="calc-main-keys">
          <button type="button" className="calc-key action" onClick={handleClear}>C</button>
          <button type="button" className="calc-key action" onClick={() => handleAppend('(')}>(</button>
          <button type="button" className="calc-key action" onClick={() => handleAppend(')')}>)</button>
          <button type="button" className="calc-key action" onClick={handleDelete} title="Apagar último caractere">
            <Delete size={15} />
          </button>

          <button type="button" className="calc-key num" onClick={() => handleAppend('7')}>7</button>
          <button type="button" className="calc-key num" onClick={() => handleAppend('8')}>8</button>
          <button type="button" className="calc-key num" onClick={() => handleAppend('9')}>9</button>
          <button type="button" className="calc-key op" onClick={() => handleAppend('÷')}>÷</button>

          <button type="button" className="calc-key num" onClick={() => handleAppend('4')}>4</button>
          <button type="button" className="calc-key num" onClick={() => handleAppend('5')}>5</button>
          <button type="button" className="calc-key num" onClick={() => handleAppend('6')}>6</button>
          <button type="button" className="calc-key op" onClick={() => handleAppend('×')}>×</button>

          <button type="button" className="calc-key num" onClick={() => handleAppend('1')}>1</button>
          <button type="button" className="calc-key num" onClick={() => handleAppend('2')}>2</button>
          <button type="button" className="calc-key num" onClick={() => handleAppend('3')}>3</button>
          <button type="button" className="calc-key op" onClick={() => handleAppend('-')}>−</button>

          <button type="button" className="calc-key num" onClick={() => handleAppend('0')}>0</button>
          <button type="button" className="calc-key num" onClick={() => handleAppend('.')}>.</button>
          <button type="button" className="calc-key equals" onClick={handleEqual} title="Calcular">
            <CornerDownLeft size={16} />
          </button>
          <button type="button" className="calc-key op" onClick={() => handleAppend('+')}>+</button>
        </div>
      </div>
    </div>
  );
}
