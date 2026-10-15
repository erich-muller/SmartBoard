import { useState, useMemo } from 'react';
import { X, Plus, Scale, Calculator, ArrowRight } from 'lucide-react';
import { getElementBySymbol } from './elementsData';
import { insertMolarMassCard } from './insertChemistryElement';

interface MolarMassModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedElement {
  symbol: string;
  name: string;
  count: number;
  mass: number;
  total: number;
  percent: number;
}

// Formula parser that supports parentheses, brackets, and hydration dots (e.g. CuSO4*5H2O)
function parseChemicalFormula(formula: string): Map<string, number> | null {
  const clean = formula.replace(/\s+/g, '').replace(/·/g, '*');
  if (!clean) return null;

  // Split hydrate if present (e.g. CuSO4*5H2O)
  const parts = clean.split('*');
  const counts = new Map<string, number>();

  function addCounts(subMap: Map<string, number>, multiplier: number) {
    for (const [sym, c] of subMap.entries()) {
      counts.set(sym, (counts.get(sym) ?? 0) + c * multiplier);
    }
  }

  for (let partIdx = 0; partIdx < parts.length; partIdx++) {
    let part = parts[partIdx];
    let partMultiplier = 1;
    if (partIdx > 0) {
      // Check leading number on hydrate like 5H2O
      const leadNumMatch = part.match(/^(\d+)(.*)$/);
      if (leadNumMatch) {
        partMultiplier = parseInt(leadNumMatch[1], 10);
        part = leadNumMatch[2];
      }
    }

    const subCounts = parseSegment(part);
    if (!subCounts) return null;
    addCounts(subCounts, partMultiplier);
  }

  return counts;
}

function parseSegment(str: string): Map<string, number> | null {
  const counts = new Map<string, number>();
  const stack: Map<string, number>[] = [counts];

  let i = 0;
  while (i < str.length) {
    const ch = str[i];

    if (ch === '(' || ch === '[') {
      const newGroup = new Map<string, number>();
      stack.push(newGroup);
      i++;
    } else if (ch === ')' || ch === ']') {
      if (stack.length <= 1) return null; // Mismatched parentheses
      const finishedGroup = stack.pop()!;
      i++;
      // Check multiplier after parenthesis
      let numStr = '';
      while (i < str.length && /\d/.test(str[i])) {
        numStr += str[i];
        i++;
      }
      const mult = numStr ? parseInt(numStr, 10) : 1;
      const current = stack[stack.length - 1];
      for (const [sym, c] of finishedGroup.entries()) {
        current.set(sym, (current.get(sym) ?? 0) + c * mult);
      }
    } else if (/[A-Z]/.test(ch)) {
      // Element symbol
      let sym = ch;
      i++;
      if (i < str.length && /[a-z]/.test(str[i])) {
        sym += str[i];
        i++;
      }
      // Element multiplier
      let numStr = '';
      while (i < str.length && /\d/.test(str[i])) {
        numStr += str[i];
        i++;
      }
      const count = numStr ? parseInt(numStr, 10) : 1;
      const current = stack[stack.length - 1];
      current.set(sym, (current.get(sym) ?? 0) + count);
    } else {
      // Unknown character
      return null;
    }
  }

  if (stack.length !== 1) return null; // Unclosed parenthesis
  return counts;
}

const COMMON_FORMULAS = [
  'H2O',
  'CO2',
  'NaCl',
  'H2SO4',
  'HCl',
  'NaOH',
  'Ca(OH)2',
  'C6H12O6',
  'CH3COOH',
  'KMnO4',
  'CuSO4*5H2O',
  'Fe2(SO4)3',
  'C2H5OH',
  'CaCO3',
];

export function MolarMassModal({ isOpen, onClose }: MolarMassModalProps) {
  const [formula, setFormula] = useState<string>('H2SO4');
  const [inputMass, setInputMass] = useState<string>('98.08');

  const parsedData = useMemo(() => {
    const counts = parseChemicalFormula(formula);
    if (!counts || counts.size === 0) return null;

    let totalMolarMass = 0;
    const elementsList: ParsedElement[] = [];

    for (const [sym, count] of counts.entries()) {
      const el = getElementBySymbol(sym);
      if (!el) return null; // invalid symbol
      const mass = el.mass;
      const total = mass * count;
      totalMolarMass += total;
      elementsList.push({
        symbol: el.symbol,
        name: el.name,
        count,
        mass,
        total,
        percent: 0,
      });
    }

    if (totalMolarMass <= 0) return null;

    // Calculate percentages
    elementsList.forEach((el) => {
      el.percent = (el.total / totalMolarMass) * 100;
    });

    return {
      totalMolarMass,
      breakdown: elementsList,
    };
  }, [formula]);

  if (!isOpen) return null;

  // Mass to moles conversion calculations
  const parsedMassNum = parseFloat(inputMass) || 0;
  const totalMolar = parsedData?.totalMolarMass ?? 1;
  const moles = parsedMassNum / totalMolar;
  const molecules = moles * 6.02214076e23;

  const handleInsert = () => {
    if (!parsedData) return;
    insertMolarMassCard(formula, parsedData.totalMolarMass, parsedData.breakdown);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container molarmass-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
              <Scale size={18} />
            </span>
            <div>
              <h2>Calculadora de Massa Molar & Estequiometria</h2>
              <p>Calcule a massa molar de fórmulas químicas, teores percentuais de cada elemento e conversão de mols</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="molarmass-modal-body">
          {/* Top Formula Input */}
          <div className="molarmass-input-row">
            <div className="formula-field-wrap">
              <label className="field-label">Fórmula Química:</label>
              <input
                type="text"
                className="chem-text-input formula-input"
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                placeholder="Ex: H2SO4, Ca(OH)2, CuSO4*5H2O..."
                spellCheck={false}
              />
            </div>

            {/* Quick Preset Chips */}
            <div className="formula-presets">
              <span className="presets-label">Exemplos rápidos:</span>
              <div className="presets-chips">
                {COMMON_FORMULAS.slice(0, 8).map((f) => (
                  <button key={f} type="button" className="chem-pill-btn" onClick={() => setFormula(f)}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results Area */}
          {parsedData ? (
            <div className="molarmass-results">
              {/* Grand Total Card */}
              <div className="molar-total-card">
                <div>
                  <span className="total-label">Massa Molar Total:</span>
                  <h1 className="total-value">
                    {parsedData.totalMolarMass.toFixed(2)} <span className="unit">g/mol</span>
                  </h1>
                </div>
                <div className="molar-formula-badge">{formula}</div>
              </div>

              {/* Composition Table */}
              <div className="composition-table-wrap">
                <table className="composition-table">
                  <thead>
                    <tr>
                      <th>Elemento</th>
                      <th style={{ textAlign: 'center' }}>Quantidade</th>
                      <th style={{ textAlign: 'right' }}>Massa Atômica</th>
                      <th style={{ textAlign: 'right' }}>Massa Total</th>
                      <th style={{ textAlign: 'right' }}>Teor em Massa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedData.breakdown.map((item) => (
                      <tr key={item.symbol}>
                        <td>
                          <strong>{item.symbol}</strong> <span className="item-name">({item.name})</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>{item.count}</td>
                        <td style={{ textAlign: 'right' }}>{item.mass.toFixed(2)} u</td>
                        <td style={{ textAlign: 'right' }}>{item.total.toFixed(2)} g/mol</td>
                        <td style={{ textAlign: 'right' }}>
                          <span className="percent-pill">{item.percent.toFixed(1)}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Visual Percent Bar */}
                <div className="composition-progress-bar">
                  {parsedData.breakdown.map((item, idx) => {
                    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
                    const color = colors[idx % colors.length];
                    return (
                      <div
                        key={item.symbol}
                        className="progress-slice"
                        style={{ width: `${item.percent}%`, backgroundColor: color }}
                        title={`${item.symbol}: ${item.percent.toFixed(1)}%`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Stoichiometric Conversions (Grams <-> Moles <-> Molecules) */}
              <div className="stoich-converter-card">
                <div className="converter-header">
                  <Calculator size={16} />
                  <strong>Conversões de Estequiometria:</strong>
                </div>
                <div className="converter-grid">
                  <div className="conv-col">
                    <span className="conv-label">Massa dada (g):</span>
                    <input
                      type="number"
                      className="chem-text-input"
                      value={inputMass}
                      onChange={(e) => setInputMass(e.target.value)}
                    />
                  </div>

                  <ArrowRight size={18} className="conv-arrow" />

                  <div className="conv-col">
                    <span className="conv-label">Quantidade de Matéria (n):</span>
                    <strong className="conv-result">{moles.toFixed(4)} mol</strong>
                  </div>

                  <ArrowRight size={18} className="conv-arrow" />

                  <div className="conv-col">
                    <span className="conv-label">Número de Entidades (N):</span>
                    <strong className="conv-result">
                      {molecules > 0 ? molecules.toExponential(3).replace('e+', ' × 10^{') + '}' : '0'} partículas
                    </strong>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="chem-insert-btn"
                onClick={handleInsert}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Plus size={18} />
                <span>Inserir Tabela no Quadro</span>
              </button>
            </div>
          ) : (
            <div className="molarmass-error">
              <p>Por favor, digite uma fórmula química válida. Verifique maiúsculas e minúsculas (Ex: <code>H2SO4</code>, <code>Ca(OH)2</code>, <code>NaCl</code>).</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
