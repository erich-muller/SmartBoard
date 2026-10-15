import { useState, useMemo } from 'react';
import { X, Plus, Gauge, Calculator, CheckCircle2 } from 'lucide-react';
import { MarkdownView } from '../../lib/markdown';
import { insertPhysicsResolutionCard } from './insertPhysicsElement';

interface PhysicsCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type PhysicsTopic =
  | 'mru'
  | 'mruv-pos'
  | 'torricelli'
  | 'newton2'
  | 'weight'
  | 'friction'
  | 'hooke'
  | 'kinetic-energy'
  | 'potential-energy'
  | 'ohm1'
  | 'power-electric'
  | 'wave-speed';

interface TopicDef {
  id: PhysicsTopic;
  name: string;
  category: string;
  formulaLatex: string;
  inputs: { key: string; label: string; unit: string; defaultVal: number }[];
  solve: (vals: Record<string, number>) => {
    steps: string[];
    resultLatex: string;
  };
}

const TOPICS: TopicDef[] = [
  {
    id: 'mru',
    name: 'MRU - Função Horária da Posição',
    category: 'Cinemática',
    formulaLatex: 's = s_0 + v \\cdot t',
    inputs: [
      { key: 's0', label: 'Posição inicial (s₀)', unit: 'm', defaultVal: 10 },
      { key: 'v', label: 'Velocidade constante (v)', unit: 'm/s', defaultVal: 20 },
      { key: 't', label: 'Instante de tempo (t)', unit: 's', defaultVal: 5 },
    ],
    solve: (vals) => {
      const s0 = vals.s0 ?? 0;
      const v = vals.v ?? 0;
      const t = vals.t ?? 0;
      const res = s0 + v * t;
      return {
        steps: [
          `Substituindo os valores conhecidos na equação horária: $s = ${s0} + (${v}) \\cdot (${t})$`,
          `Multiplicando a velocidade pelo tempo: $s = ${s0} + ${v * t}$`,
          `Somando com a posição inicial: $s = ${res}\\text{ m}$`,
        ],
        resultLatex: `s = ${res}\\text{ m}`,
      };
    },
  },
  {
    id: 'mruv-pos',
    name: 'MRUV - Posição com Aceleração',
    category: 'Cinemática',
    formulaLatex: 's = s_0 + v_0 t + \\frac{a t^2}{2}',
    inputs: [
      { key: 's0', label: 'Posição inicial (s₀)', unit: 'm', defaultVal: 0 },
      { key: 'v0', label: 'Velocidade inicial (v₀)', unit: 'm/s', defaultVal: 15 },
      { key: 'a', label: 'Aceleração escalar (a)', unit: 'm/s²', defaultVal: 4 },
      { key: 't', label: 'Tempo (t)', unit: 's', defaultVal: 3 },
    ],
    solve: (vals) => {
      const s0 = vals.s0 ?? 0;
      const v0 = vals.v0 ?? 0;
      const a = vals.a ?? 0;
      const t = vals.t ?? 0;
      const termV = v0 * t;
      const termA = (a * t * t) / 2;
      const res = s0 + termV + termA;
      return {
        steps: [
          `Substituindo na função horária: $s = ${s0} + (${v0})(${t}) + \\frac{(${a})(${t})^2}{2}$`,
          `Calculando os termos: $s = ${s0} + ${termV} + \\frac{${a * t * t}}{2}$`,
          `$s = ${s0} + ${termV} + ${termA}$`,
          `Posição final atingida: $s = ${res}\\text{ m}$`,
        ],
        resultLatex: `s = ${res}\\text{ m}`,
      };
    },
  },
  {
    id: 'torricelli',
    name: 'Equação de Torricelli',
    category: 'Cinemática',
    formulaLatex: 'v^2 = v_0^2 + 2a \\cdot \\Delta s',
    inputs: [
      { key: 'v0', label: 'Velocidade inicial (v₀)', unit: 'm/s', defaultVal: 10 },
      { key: 'a', label: 'Aceleração (a)', unit: 'm/s²', defaultVal: 2 },
      { key: 'ds', label: 'Deslocamento (Δs)', unit: 'm', defaultVal: 75 },
    ],
    solve: (vals) => {
      const v0 = vals.v0 ?? 0;
      const a = vals.a ?? 0;
      const ds = vals.ds ?? 0;
      const v2 = v0 * v0 + 2 * a * ds;
      const v = Math.sqrt(Math.max(0, v2));
      return {
        steps: [
          `Substituindo os valores conhecidos: $v^2 = (${v0})^2 + 2 \\cdot (${a}) \\cdot (${ds})$`,
          `Calculando o quadrado da velocidade inicial e o produto: $v^2 = ${v0 * v0} + ${2 * a * ds}$`,
          `$v^2 = ${v2}$`,
          `Extraindo a raiz quadrada: $v = \\sqrt{${v2}} = ${v.toFixed(2)}\\text{ m/s}$`,
        ],
        resultLatex: `v = ${v.toFixed(2)}\\text{ m/s}`,
      };
    },
  },
  {
    id: 'newton2',
    name: '2ª Lei de Newton (Princípio Fundamental)',
    category: 'Dinâmica',
    formulaLatex: 'F_{\\text{res}} = m \\cdot a',
    inputs: [
      { key: 'm', label: 'Massa do corpo (m)', unit: 'kg', defaultVal: 5 },
      { key: 'a', label: 'Aceleração (a)', unit: 'm/s²', defaultVal: 3 },
    ],
    solve: (vals) => {
      const m = vals.m ?? 0;
      const a = vals.a ?? 0;
      const res = m * a;
      return {
        steps: [
          `Identificando a massa e a aceleração: $m = ${m}\\text{ kg}$, $a = ${a}\\text{ m/s}^2$`,
          `Multiplicando a massa pela aceleração: $F_{\\text{res}} = (${m}) \\cdot (${a})$`,
          `Força resultante necessária: $F_{\\text{res}} = ${res}\\text{ N}$`,
        ],
        resultLatex: `F_{\\text{res}} = ${res}\\text{ N}`,
      };
    },
  },
  {
    id: 'weight',
    name: 'Força Peso',
    category: 'Dinâmica',
    formulaLatex: 'P = m \\cdot g',
    inputs: [
      { key: 'm', label: 'Massa do corpo (m)', unit: 'kg', defaultVal: 70 },
      { key: 'g', label: 'Aceleração da gravidade (g)', unit: 'm/s²', defaultVal: 9.8 },
    ],
    solve: (vals) => {
      const m = vals.m ?? 0;
      const g = vals.g ?? 9.8;
      const p = m * g;
      return {
        steps: [
          `Substituindo a massa e gravidade local: $P = (${m}) \\cdot (${g})$`,
          `Força peso exercida pela gravidade: $P = ${p.toFixed(2)}\\text{ N}$`,
        ],
        resultLatex: `P = ${p.toFixed(2)}\\text{ N}`,
      };
    },
  },
  {
    id: 'hooke',
    name: 'Lei de Hooke (Força Elástica)',
    category: 'Dinâmica',
    formulaLatex: 'F_{\\text{el}} = k \\cdot \\Delta x',
    inputs: [
      { key: 'k', label: 'Constante elástica da mola (k)', unit: 'N/m', defaultVal: 250 },
      { key: 'dx', label: 'Deformação da mola (Δx)', unit: 'm', defaultVal: 0.12 },
    ],
    solve: (vals) => {
      const k = vals.k ?? 0;
      const dx = vals.dx ?? 0;
      const f = k * dx;
      return {
        steps: [
          `Substituindo a constante $k$ e a deformação $\\Delta x$: $F_{\\text{el}} = (${k}) \\cdot (${dx})$`,
          `Força restauradora exercida pela mola: $F_{\\text{el}} = ${f.toFixed(2)}\\text{ N}$`,
        ],
        resultLatex: `F_{\\text{el}} = ${f.toFixed(2)}\\text{ N}`,
      };
    },
  },
  {
    id: 'kinetic-energy',
    name: 'Energia Cinética',
    category: 'Energia & Trabalho',
    formulaLatex: 'E_c = \\frac{m \\cdot v^2}{2}',
    inputs: [
      { key: 'm', label: 'Massa do corpo (m)', unit: 'kg', defaultVal: 1200 },
      { key: 'v', label: 'Velocidade do corpo (v)', unit: 'm/s', defaultVal: 20 },
    ],
    solve: (vals) => {
      const m = vals.m ?? 0;
      const v = vals.v ?? 0;
      const ec = (m * v * v) / 2;
      return {
        steps: [
          `Substituindo os valores: $E_c = \\frac{(${m}) \\cdot (${v})^2}{2}$`,
          `Elevando a velocidade ao quadrado: $E_c = \\frac{${m} \\cdot ${v * v}}{2}$`,
          `Energia cinética associada ao movimento: $E_c = ${ec.toLocaleString('pt-BR')}\\text{ J}$ (${(ec / 1000).toFixed(2)}\\text{ kJ})`,
        ],
        resultLatex: `E_c = ${ec.toLocaleString('pt-BR')}\\text{ J}`,
      };
    },
  },
  {
    id: 'potential-energy',
    name: 'Energia Potencial Gravitacional',
    category: 'Energia & Trabalho',
    formulaLatex: 'E_p = m \\cdot g \\cdot h',
    inputs: [
      { key: 'm', label: 'Massa do corpo (m)', unit: 'kg', defaultVal: 4 },
      { key: 'g', label: 'Gravidade (g)', unit: 'm/s²', defaultVal: 10 },
      { key: 'h', label: 'Altura em relação ao referencial (h)', unit: 'm', defaultVal: 15 },
    ],
    solve: (vals) => {
      const m = vals.m ?? 0;
      const g = vals.g ?? 10;
      const h = vals.h ?? 0;
      const ep = m * g * h;
      return {
        steps: [
          `Multiplicando a massa, gravidade e altura: $E_p = (${m}) \\cdot (${g}) \\cdot (${h})$`,
          `Energia potencial acumulada: $E_p = ${ep.toFixed(2)}\\text{ J}$`,
        ],
        resultLatex: `E_p = ${ep.toFixed(2)}\\text{ J}`,
      };
    },
  },
  {
    id: 'ohm1',
    name: '1ª Lei de Ohm',
    category: 'Eletrodinâmica',
    formulaLatex: 'U = R \\cdot i',
    inputs: [
      { key: 'r', label: 'Resistência elétrica (R)', unit: 'Ω', defaultVal: 22 },
      { key: 'i', label: 'Corrente elétrica (i)', unit: 'A', defaultVal: 0.5 },
    ],
    solve: (vals) => {
      const r = vals.r ?? 0;
      const i = vals.i ?? 0;
      const u = r * i;
      return {
        steps: [
          `Identificando os parâmetros: $R = ${r}\\,\\Omega$, $i = ${i}\\text{ A}$`,
          `Multiplicando a resistência pela intensidade da corrente: $U = (${r}) \\cdot (${i})$`,
          `Diferença de potencial (tensão) nos terminais: $U = ${u.toFixed(2)}\\text{ V}$`,
        ],
        resultLatex: `U = ${u.toFixed(2)}\\text{ V}`,
      };
    },
  },
  {
    id: 'power-electric',
    name: 'Potência Elétrica & Efeito Joule',
    category: 'Eletrodinâmica',
    formulaLatex: 'P = U \\cdot i = R \\cdot i^2',
    inputs: [
      { key: 'u', label: 'Tensão elétrica (U)', unit: 'V', defaultVal: 127 },
      { key: 'i', label: 'Corrente elétrica (i)', unit: 'A', defaultVal: 10 },
    ],
    solve: (vals) => {
      const u = vals.u ?? 0;
      const i = vals.i ?? 0;
      const p = u * i;
      return {
        steps: [
          `Multiplicando a tensão pela corrente elétrica: $P = (${u}) \\cdot (${i})$`,
          `Potência elétrica instantânea consumida: $P = ${p.toFixed(2)}\\text{ W}$ (${(p / 1000).toFixed(2)}\\text{ kW})`,
        ],
        resultLatex: `P = ${p.toFixed(2)}\\text{ W}`,
      };
    },
  },
  {
    id: 'wave-speed',
    name: 'Equação Fundamental da Ondulatória',
    category: 'Ondulatória',
    formulaLatex: 'v = \\lambda \\cdot f',
    inputs: [
      { key: 'lambda', label: 'Comprimento de onda (λ)', unit: 'm', defaultVal: 0.68 },
      { key: 'f', label: 'Frequência da onda (f)', unit: 'Hz', defaultVal: 500 },
    ],
    solve: (vals) => {
      const l = vals.lambda ?? 0;
      const f = vals.f ?? 0;
      const v = l * f;
      return {
        steps: [
          `Multiplicando o comprimento de onda pela frequência: $v = (${l}) \\cdot (${f})$`,
          `Velocidade de propagação da onda no meio: $v = ${v.toFixed(2)}\\text{ m/s}$`,
        ],
        resultLatex: `v = ${v.toFixed(2)}\\text{ m/s}`,
      };
    },
  },
];

export function PhysicsCalculatorModal({ isOpen, onClose }: PhysicsCalculatorModalProps) {
  const [selectedTopicId, setSelectedTopicId] = useState<PhysicsTopic>('mru');
  const [inputVals, setInputVals] = useState<Record<string, number>>({});

  const currentTopic = useMemo(
    () => TOPICS.find((t) => t.id === selectedTopicId) ?? TOPICS[0],
    [selectedTopicId]
  );

  // Initialize values when topic changes
  const activeVals = useMemo(() => {
    const vals: Record<string, number> = {};
    currentTopic.inputs.forEach((inp) => {
      vals[inp.key] = inputVals[inp.key] !== undefined ? inputVals[inp.key] : inp.defaultVal;
    });
    return vals;
  }, [currentTopic, inputVals]);

  const resolution = useMemo(() => {
    return currentTopic.solve(activeVals);
  }, [currentTopic, activeVals]);

  if (!isOpen) return null;

  const handleInputChange = (key: string, valStr: string) => {
    const num = parseFloat(valStr);
    setInputVals((prev) => ({ ...prev, [key]: isNaN(num) ? 0 : num }));
  };

  const handleInsert = () => {
    const givenData = currentTopic.inputs.map((inp) => ({
      label: inp.label,
      value: `${activeVals[inp.key]} \\text{ ${inp.unit}}`,
    }));

    insertPhysicsResolutionCard(
      currentTopic.name,
      currentTopic.category,
      givenData,
      currentTopic.formulaLatex,
      resolution.steps,
      resolution.resultLatex
    );
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container physics-calc-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
              <Gauge size={18} />
            </span>
            <div>
              <h2>Fórmulas & Resoluções Passo a Passo de Física</h2>
              <p>Calcule incógnitas de Cinemática, Dinâmica, Energia, Eletricidade e insira o desenvolvimento no quadro</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="physics-calc-body">
          {/* Left Column: Topics List */}
          <div className="physics-calc-left-col">
            <span className="glassware-group-label">Equações & Leis Físicas:</span>
            <div className="physics-topics-list">
              {TOPICS.map((topic) => {
                const isSelected = selectedTopicId === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    className={`topic-select-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      setInputVals({});
                    }}
                  >
                    <strong className="topic-btn-title">{topic.name}</strong>
                    <span className="topic-btn-cat">{topic.category}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Parameters and Step-by-Step Resolution */}
          <div className="physics-calc-right-col">
            {/* Formula Banner */}
            <div className="physics-formula-banner">
              <div>
                <span className="formula-cat-pill">{currentTopic.category}</span>
                <h3 className="formula-topic-title">{currentTopic.name}</h3>
              </div>
              <div className="formula-math-render">
                <MarkdownView text={`$$\\large ${currentTopic.formulaLatex}$$`} />
              </div>
            </div>

            {/* Inputs Grid */}
            <div className="physics-inputs-grid">
              {currentTopic.inputs.map((inp) => (
                <div key={inp.key} className="calc-input-cell">
                  <label className="calc-input-label">{inp.label}</label>
                  <div className="calc-input-wrap">
                    <input
                      type="number"
                      step="any"
                      className="chem-text-input"
                      value={activeVals[inp.key]}
                      onChange={(e) => handleInputChange(inp.key, e.target.value)}
                    />
                    <span className="calc-input-unit">{inp.unit}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Step-by-Step Resolution Card */}
            <div className="physics-resolution-card">
              <div className="resolution-header">
                <Calculator size={16} />
                <strong>Desenvolvimento da Resolução:</strong>
              </div>
              <ol className="resolution-steps">
                {resolution.steps.map((step, idx) => (
                  <li key={idx}>
                    <MarkdownView text={step} />
                  </li>
                ))}
              </ol>

              {/* Grand Final Answer */}
              <div className="resolution-result-pill">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={18} className="text-emerald-600" />
                  <span>Resultado:</span>
                </div>
                <strong className="result-math">
                  <MarkdownView text={`$$\\mathbf{${resolution.resultLatex}}$$`} />
                </strong>
              </div>
            </div>

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>Inserir Resolução Didática no Quadro</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
