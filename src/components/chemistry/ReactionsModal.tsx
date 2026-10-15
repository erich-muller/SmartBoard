import { useState } from 'react';
import { X, Plus, ArrowRight, Copy, Check, BookOpen } from 'lucide-react';
import { MarkdownView } from '../../lib/markdown';
import { insertReactionCard } from './insertChemistryElement';

interface ReactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ReactionTemplate {
  name: string;
  category: string;
  code: string;
}

const TEMPLATES: ReactionTemplate[] = [
  {
    name: 'Síntese da Amônia (Haber-Bosch)',
    category: 'Síntese & Equilíbrio',
    code: '\\ce{N2(g) + 3H2(g) <=>[Fe][450°C] 2NH3(g)} \\quad \\Delta H < 0',
  },
  {
    name: 'Combustão Completa do Metano',
    category: 'Termoquímica',
    code: '\\ce{CH4(g) + 2O2(g) -> CO2(g) + 2H2O(g)} \\quad \\Delta H = -890\\text{ kJ/mol}',
  },
  {
    name: 'Neutralização Ácido-Base',
    category: 'Ácido-Base',
    code: '\\ce{HCl(aq) + NaOH(aq) -> NaCl(aq) + H2O(l)}',
  },
  {
    name: 'Dissociação do Ácido Clorídrico',
    category: 'Ácido-Base',
    code: '\\ce{HCl(g) + H2O(l) -> H3O+(aq) + Cl-(aq)}',
  },
  {
    name: 'Fotossíntese',
    category: 'Bioquímica',
    code: '\\ce{6CO2(g) + 6H2O(l) ->[luz][clorofila] C6H12O6(s) + 6O2(g)}',
  },
  {
    name: 'Respiração Celular Aeróbica',
    category: 'Bioquímica',
    code: '\\ce{C6H12O6(s) + 6O2(g) -> 6CO2(g) + 6H2O(l) + energia}',
  },
  {
    name: 'Precipitação do Cloreto de Prata',
    category: 'Solubilidade',
    code: '\\ce{AgNO3(aq) + NaCl(aq) -> AgCl(s) v + NaNO3(aq)}',
  },
  {
    name: 'Decomposição Térmica do Calcário',
    category: 'Inorgânica',
    code: '\\ce{CaCO3(s) ->[\\Delta] CaO(s) + CO2(g) ^}',
  },
  {
    name: 'Formação da Chuva Ácida',
    category: 'Meio Ambiente',
    code: '\\ce{SO3(g) + H2O(l) -> H2SO4(aq)}',
  },
  {
    name: 'Oxirredução (Pilha de Daniell)',
    category: 'Eletroquímica',
    code: '\\ce{Zn(s) + Cu^{2+}(aq) -> Zn^{2+}(aq) + Cu(s)}',
  },
  {
    name: 'Semi-reação de Oxidação (Ânodo)',
    category: 'Eletroquímica',
    code: '\\ce{Zn(s) -> Zn^{2+}(aq) + 2e-}',
  },
  {
    name: 'Esterificação de Fischer',
    category: 'Química Orgânica',
    code: '\\ce{CH3COOH + C2H5OH <=>[H+] CH3COOC2H5 + H2O}',
  },
  {
    name: 'Saponificação de Triglicerídeos',
    category: 'Química Orgânica',
    code: '\\ce{C3H5(OOCR)3 + 3NaOH -> C3H5(OH)3 + 3RCOONa}',
  },
  {
    name: 'Decaimento Alfa do Urânio-238',
    category: 'Radioatividade',
    code: '\\ce{^{238}_{92}U -> ^{234}_{90}Th + ^{4}_{2}\\alpha}',
  },
  {
    name: 'Decaimento Beta do Carbono-14',
    category: 'Radioatividade',
    code: '\\ce{^{14}_{6}C -> ^{14}_{7}N + ^{0}_{-1}\\beta}',
  },
];

export function ReactionsModal({ isOpen, onClose }: ReactionsModalProps) {
  const [equation, setEquation] = useState<string>('\\ce{2H2(g) + O2(g) -> 2H2O(l)}');
  const [reactionTitle, setReactionTitle] = useState<string>('Síntese da Água');
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const insertSnippet = (snippet: string) => {
    setEquation((prev) => prev + snippet);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(equation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsert = () => {
    insertReactionCard(equation, reactionTitle);
    onClose();
  };

  const previewMarkdown = `$$\\large ${equation}$$`;

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container reactions-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
              <ArrowRight size={18} />
            </span>
            <div>
              <h2>Fórmulas & Reações Químicas (KaTeX mhchem)</h2>
              <p>Escreva reações químicas balanceadas com notação científica padrão e pré-visualização ao vivo</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="reactions-modal-body">
          {/* Left Column: Equation Editor & Quick Palette */}
          <div className="reactions-left-col">
            {/* Title / Description input */}
            <div className="reactions-input-group">
              <label className="reactions-label">Título ou Identificação (opcional):</label>
              <input
                type="text"
                className="chem-text-input"
                placeholder="Ex: Síntese da Água, Neutralização..."
                value={reactionTitle}
                onChange={(e) => setReactionTitle(e.target.value)}
              />
            </div>

            {/* Quick Symbols Toolbar */}
            <div className="reactions-palette">
              <span className="palette-title">Atalhos de Notação Química:</span>
              <div className="palette-buttons-grid">
                {/* Arrows */}
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' -> ')} title="Seta Direta">
                  <span className="palette-preview">→</span>
                  <code>-&gt;</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' <=> ')} title="Equilíbrio Químico">
                  <span className="palette-preview">⇌</span>
                  <code>&lt;=&gt;</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' <-> ')} title="Ressonância">
                  <span className="palette-preview">↔</span>
                  <code>&lt;-&gt;</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' ->[\\Delta] ')} title="Aquecimento / Calor">
                  <span className="palette-preview">Δ</span>
                  <code>-&gt;[\Delta]</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' ->[\\text{cat.}] ')} title="Catalisador">
                  <span className="palette-preview">cat.</span>
                  <code>-&gt;[cat]</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' ->[h\\nu] ')} title="Luz / Fótons">
                  <span className="palette-preview">hν</span>
                  <code>-&gt;[h\nu]</code>
                </button>

                {/* States */}
                <button type="button" className="palette-btn" onClick={() => insertSnippet('(s)')} title="Estado Sólido">
                  <code>(s)</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet('(l)')} title="Estado Líquido">
                  <code>(l)</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet('(g)')} title="Estado Gasoso">
                  <code>(g)</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet('(aq)')} title="Aquoso">
                  <code>(aq)</code>
                </button>

                {/* Precipitation / Gas */}
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' v')} title="Precipitado / Precipitação">
                  <span className="palette-preview">↓</span>
                  <code>v</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' ^')} title="Desprendimento de Gás">
                  <span className="palette-preview">↑</span>
                  <code>^</code>
                </button>

                {/* Charges */}
                <button type="button" className="palette-btn" onClick={() => insertSnippet('^+')} title="Cátion Monovalente">
                  <code>+</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet('^-')} title="Ânion Monovalente">
                  <code>-</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet('^{2+}')} title="Bivalente 2+">
                  <code>2+</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet('^{2-}')} title="Bivalente 2-">
                  <code>2-</code>
                </button>

                {/* Enthalpy */}
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' \\quad \\Delta H < 0')} title="Variação de Entalpia Exotérmica">
                  <code>ΔH &lt; 0</code>
                </button>
                <button type="button" className="palette-btn" onClick={() => insertSnippet(' \\quad \\Delta H > 0')} title="Variação de Entalpia Endotérmica">
                  <code>ΔH &gt; 0</code>
                </button>
              </div>
            </div>

            {/* LaTeX Textarea */}
            <div className="reactions-input-group">
              <div className="reactions-textarea-header">
                <label className="reactions-label">Código TeX / mhchem:</label>
                <button type="button" className="reactions-copy-btn" onClick={handleCopy} title="Copiar código">
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
              <textarea
                className="chem-textarea"
                rows={3}
                value={equation}
                onChange={(e) => setEquation(e.target.value)}
                placeholder="Ex: \ce{2H2 + O2 -> 2H2O}"
                spellCheck={false}
              />
            </div>

            {/* Live KaTeX Preview */}
            <div className="reactions-preview-box">
              <span className="preview-tag">Pré-visualização ao vivo:</span>
              <div className="preview-render">
                <MarkdownView text={previewMarkdown} />
              </div>
            </div>

            {/* Inserir no Quadro Button */}
            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>Inserir Reação no Quadro</span>
            </button>
          </div>

          {/* Right Column: Templates & Curated Library */}
          <div className="reactions-right-col">
            <div className="templates-header">
              <BookOpen size={16} />
              <strong>Biblioteca de Reações Clássicas:</strong>
            </div>
            <div className="templates-scroll-list">
              {TEMPLATES.map((tmpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="template-card-btn"
                  onClick={() => {
                    setEquation(tmpl.code);
                    setReactionTitle(tmpl.name);
                  }}
                >
                  <div className="template-top">
                    <span className="template-name">{tmpl.name}</span>
                    <span className="template-category">{tmpl.category}</span>
                  </div>
                  <div className="template-preview">
                    <MarkdownView text={`$$\\small ${tmpl.code}$$`} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
