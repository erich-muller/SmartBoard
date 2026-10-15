import { useState, useMemo } from 'react';
import { X, Plus, Zap, ToggleLeft, ToggleRight, Sparkles, Cpu } from 'lucide-react';
import { insertPhysicsSvg } from './insertPhysicsElement';

interface CircuitsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CircuitTab = 'components' | 'simulator';
type ComponentKind =
  | 'resistor'
  | 'battery'
  | 'bulb'
  | 'switch'
  | 'capacitor'
  | 'voltmeter'
  | 'ammeter'
  | 'wire-straight'
  | 'wire-corner';

type Topology = 'simple' | 'series' | 'parallel';

export function CircuitsModal({ isOpen, onClose }: CircuitsModalProps) {
  const [tab, setTab] = useState<CircuitTab>('simulator');

  // --- Discrete Components Studio State ---
  const [selectedComp, setSelectedComp] = useState<ComponentKind>('resistor');
  const [compOrientation, setCompOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  const [resistorValue, setResistorValue] = useState<string>('10 Ω');
  const [batteryVoltage, setBatteryVoltage] = useState<number>(12); // V
  const [bulbLit, setBulbLit] = useState<boolean>(true);
  const [switchClosed, setSwitchClosed] = useState<boolean>(false);
  const [wireLength, setWireLength] = useState<number>(120);
  const [cornerDirection, setCornerDirection] = useState<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>('top-left');

  // --- Interactive Simulator State ---
  const [topology, setTopology] = useState<Topology>('simple');
  const [simVoltage, setSimVoltage] = useState<number>(12); // V
  const [simR1, setSimR1] = useState<number>(6); // Ω
  const [simR2, setSimR2] = useState<number>(6); // Ω
  const [simSwitchOpen, setSimSwitchOpen] = useState<boolean>(false); // false = closed, true = open

  // Simulator electrical calculations (must be declared before any conditional return)
  const simCalculations = useMemo(() => {
    if (simSwitchOpen) {
      return { req: 0, current: 0, power: 0, isFlowing: false };
    }
    let req = 0;
    if (topology === 'simple') {
      req = simR1;
    } else if (topology === 'series') {
      req = simR1 + simR2;
    } else {
      // Parallel
      req = (simR1 * simR2) / (simR1 + simR2);
    }
    const current = simVoltage / req;
    const power = simVoltage * current;
    return { req, current, power, isFlowing: true };
  }, [simSwitchOpen, topology, simVoltage, simR1, simR2]);

  if (!isOpen) return null;

  // --- Discrete Component SVG Generator ---
  const renderSingleComponentSvg = (): { svg: string; w: number; h: number } => {
    const stroke = '#0f172a';
    const isHoriz = compOrientation === 'horizontal';

    switch (selectedComp) {
      case 'resistor': {
        const len = 140;
        const svgW = isHoriz ? len + 40 : 80;
        const svgH = isHoriz ? 80 : len + 40;
        const cx = svgW / 2;
        const cy = svgH / 2;

        let path = '';
        if (isHoriz) {
          path = `M ${cx - 60} ${cy} L ${cx - 35} ${cy} L ${cx - 25} ${cy - 14} L ${cx - 10} ${cy + 14} L ${cx + 5} ${cy - 14} L ${cx + 20} ${cy + 14} L ${cx + 30} ${cy - 14} L ${cx + 35} ${cy} L ${cx + 60} ${cy}`;
        } else {
          path = `M ${cx} ${cy - 60} L ${cx} ${cy - 35} L ${cx - 14} ${cy - 25} L ${cx + 14} ${cy - 10} L ${cx - 14} ${cy + 5} L ${cx + 14} ${cy + 20} L ${cx - 14} ${cy + 30} L ${cx} ${cy + 35} L ${cx} ${cy + 60}`;
        }

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <path d="${path}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- Terminal dots -->
            <circle cx="${isHoriz ? cx - 60 : cx}" cy="${isHoriz ? cy : cy - 60}" r="4" fill="${stroke}"/>
            <circle cx="${isHoriz ? cx + 60 : cx}" cy="${isHoriz ? cy : cy + 60}" r="4" fill="${stroke}"/>
            <text x="${isHoriz ? cx : cx + 24}" y="${isHoriz ? cy - 22 : cy + 5}" font-size="13" font-weight="bold" fill="${stroke}" text-anchor="${isHoriz ? 'middle' : 'start'}" font-family="sans-serif">${resistorValue}</text>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'battery': {
        const svgW = isHoriz ? 160 : 100;
        const svgH = isHoriz ? 100 : 160;
        const cx = svgW / 2;
        const cy = svgH / 2;

        let plates = '';
        if (isHoriz) {
          plates = `
            <line x1="${cx - 60}" y1="${cy}" x2="${cx - 10}" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx + 10}" y1="${cy}" x2="${cx + 60}" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <!-- Long plate (+) -->
            <line x1="${cx - 10}" y1="${cy - 24}" x2="${cx - 10}" y2="${cy + 24}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
            <!-- Short plate (-) -->
            <line x1="${cx + 10}" y1="${cy - 14}" x2="${cx + 10}" y2="${cy + 14}" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>
            <text x="${cx - 16}" y="${cy - 28}" font-size="14" font-weight="bold" fill="#ef4444" text-anchor="middle" font-family="sans-serif">+</text>
            <text x="${cx + 16}" y="${cy - 26}" font-size="16" font-weight="bold" fill="#3b82f6" text-anchor="middle" font-family="sans-serif">−</text>
            <text x="${cx}" y="${cy + 40}" font-size="13" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">${batteryVoltage} V</text>
          `;
        } else {
          plates = `
            <line x1="${cx}" y1="${cy - 60}" x2="${cx}" y2="${cy - 10}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx}" y1="${cy + 10}" x2="${cx}" y2="${cy + 60}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx - 24}" y1="${cy - 10}" x2="${cx + 24}" y2="${cy - 10}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="${cx - 14}" y1="${cy + 10}" x2="${cx + 14}" y2="${cy + 10}" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>
            <text x="${cx + 30}" y="${cy - 8}" font-size="14" font-weight="bold" fill="#ef4444" font-family="sans-serif">+</text>
            <text x="${cx + 22}" y="${cy + 14}" font-size="16" font-weight="bold" fill="#3b82f6" font-family="sans-serif">−</text>
            <text x="${cx - 40}" y="${cy + 5}" font-size="13" font-weight="bold" fill="${stroke}" font-family="sans-serif">${batteryVoltage} V</text>
          `;
        }

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            ${plates}
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'bulb': {
        const svgW = 140;
        const svgH = 140;
        const cx = 70;
        const cy = 70;
        const r = 24;

        const glow = bulbLit
          ? `
            <circle cx="${cx}" cy="${cy}" r="36" fill="rgba(253, 224, 71, 0.3)"/>
            <circle cx="${cx}" cy="${cy}" r="46" fill="none" stroke="#facc15" stroke-width="1.5" stroke-dasharray="3 3"/>
            <line x1="${cx}" y1="12" x2="${cx}" y2="2" stroke="#eab308" stroke-width="2"/>
            <line x1="${cx}" y1="128" x2="${cx}" y2="138" stroke="#eab308" stroke-width="2"/>
            <line x1="12" y1="${cy}" x2="2" y2="${cy}" stroke="#eab308" stroke-width="2"/>
            <line x1="128" y1="${cy}" x2="138" y2="${cy}" stroke="#eab308" stroke-width="2"/>
          `
          : '';

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            ${glow}
            <!-- Leads -->
            <line x1="15" y1="${cy}" x2="${cx - r}" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx + r}" y1="${cy}" x2="125" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <circle cx="15" cy="${cy}" r="3.5" fill="${stroke}"/>
            <circle cx="125" cy="${cy}" r="3.5" fill="${stroke}"/>
            <!-- Bulb glass -->
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="${bulbLit ? '#fef08a' : '#ffffff'}" stroke="${stroke}" stroke-width="3"/>
            <!-- Filament cross -->
            <line x1="${cx - 14}" y1="${cy - 14}" x2="${cx + 14}" y2="${cy + 14}" stroke="${stroke}" stroke-width="2.5"/>
            <line x1="${cx + 14}" y1="${cy - 14}" x2="${cx - 14}" y2="${cy + 14}" stroke="${stroke}" stroke-width="2.5"/>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'switch': {
        const svgW = 140;
        const svgH = 80;
        const cx = 70;
        const cy = 45;
        const bladeEnd = switchClosed ? cx + 18 : cx + 14;
        const bladeY = switchClosed ? cy : cy - 22;

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <line x1="15" y1="${cy}" x2="${cx - 18}" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx + 18}" y1="${cy}" x2="125" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <circle cx="${cx - 18}" cy="${cy}" r="4.5" fill="${stroke}"/>
            <circle cx="${cx + 18}" cy="${cy}" r="4.5" fill="${stroke}"/>
            <!-- Blade -->
            <line x1="${cx - 18}" y1="${cy}" x2="${bladeEnd}" y2="${bladeY}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
            <text x="${cx}" y="20}" font-size="12" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">${switchClosed ? 'Fechada (ON)' : 'Aberta (OFF)'}</text>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'capacitor': {
        const svgW = 140;
        const svgH = 90;
        const cx = 70;
        const cy = 45;

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <line x1="15" y1="${cy}" x2="${cx - 10}" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx + 10}" y1="${cy}" x2="125" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx - 10}" y1="${cy - 24}" x2="${cx - 10}" y2="${cy + 24}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="${cx + 10}" y1="${cy - 24}" x2="${cx + 10}" y2="${cy + 24}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
            <text x="${cx}" y="18" font-size="13" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">C</text>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'voltmeter':
      case 'ammeter': {
        const isVolt = selectedComp === 'voltmeter';
        const letter = isVolt ? 'V' : 'A';
        const svgW = 120;
        const svgH = 80;
        const cx = 60;
        const cy = 40;
        const r = 20;

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <line x1="10" y1="${cy}" x2="${cx - r}" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <line x1="${cx + r}" y1="${cy}" x2="110" y2="${cy}" stroke="${stroke}" stroke-width="3"/>
            <circle cx="10" cy="${cy}" r="3" fill="${stroke}"/>
            <circle cx="110" cy="${cy}" r="3" fill="${stroke}"/>
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" stroke="${stroke}" stroke-width="3"/>
            <text x="${cx}" y="${cy + 6}" font-size="16" font-weight="bold" fill="#0284c7" text-anchor="middle" font-family="sans-serif">${letter}</text>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'wire-straight': {
        const len = wireLength;
        const svgW = isHoriz ? len + 20 : 40;
        const svgH = isHoriz ? 40 : len + 20;
        const x1 = isHoriz ? 10 : 20;
        const y1 = isHoriz ? 20 : 10;
        const x2 = isHoriz ? len + 10 : 20;
        const y2 = isHoriz ? 20 : len + 10;

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="${x1}" cy="${y1}" r="3.5" fill="${stroke}"/>
            <circle cx="${x2}" cy="${y2}" r="3.5" fill="${stroke}"/>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'wire-corner': {
        const svgW = 100;
        const svgH = 100;
        let d = '';
        if (cornerDirection === 'top-left') d = 'M 15 85 L 15 15 L 85 15';
        if (cornerDirection === 'top-right') d = 'M 15 15 L 85 15 L 85 85';
        if (cornerDirection === 'bottom-left') d = 'M 15 15 L 15 85 L 85 85';
        if (cornerDirection === 'bottom-right') d = 'M 85 15 L 85 85 L 15 85';

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <path d="${d}" fill="none" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }
    }
  };

  // --- Interactive Circuit Simulator SVG Generator ---
  const renderSimulatorSvg = (): string => {
    const sw = 480;
    const sh = 320;
    const stroke = '#0f172a';
    const active = simCalculations.isFlowing;

    if (topology === 'simple') {
      // Loop: Battery on Left, Switch on Top, Bulb on Right, Resistor on Bottom
      const xL = 80;
      const xR = 400;
      const yT = 60;
      const yB = 260;

      return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" width="${sw}" height="${sh}">
          <style>
            @keyframes flowDots {
              from { stroke-dashoffset: 32; }
              to { stroke-dashoffset: 0; }
            }
          </style>

          <!-- Main Circuit Wire Loop -->
          <rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}" rx="12" fill="none" stroke="#cbd5e1" stroke-width="4"/>
          ${
            active
              ? `<rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}" rx="12" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="6 8" style="animation: flowDots 0.8s linear infinite;"/>`
              : ''
          }

          <!-- LEFT: Battery (U = simVoltage V) -->
          <rect x="${xL - 25}" y="${160 - 35}" width="50" height="70" fill="#ffffff" stroke="none"/>
          <line x1="${xL}" y1="${yT}" x2="${xL}" y2="135" stroke="${stroke}" stroke-width="3"/>
          <line x1="${xL}" y1="185" x2="${xL}" y2="${yB}" stroke="${stroke}" stroke-width="3"/>
          <line x1="${xL - 20}" y1="135" x2="${xL + 20}" y2="135" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
          <line x1="${xL - 12}" y1="155" x2="${xL + 12}" y2="155" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>
          <text x="${xL - 26}" y="132" font-size="13" font-weight="bold" fill="#ef4444" font-family="sans-serif">+</text>
          <text x="${xL - 26}" y="160" font-size="16" font-weight="bold" fill="#3b82f6" font-family="sans-serif">−</text>
          <text x="${xL - 32}" y="185" font-size="12" font-weight="bold" fill="${stroke}" font-family="sans-serif">${simVoltage} V</text>

          <!-- TOP: Clickable Switch -->
          <rect x="210" y="${yT - 20}" width="60" height="40" fill="#ffffff" stroke="none"/>
          <line x1="${xL}" y1="${yT}" x2="220" y2="${yT}" stroke="${stroke}" stroke-width="3"/>
          <line x1="260" y1="${yT}" x2="${xR}" y2="${yT}" stroke="${stroke}" stroke-width="3"/>
          <circle cx="220" cy="${yT}" r="4" fill="${stroke}"/>
          <circle cx="260" cy="${yT}" r="4" fill="${stroke}"/>
          <line x1="220" y1="${yT}" x2="${simSwitchOpen ? 254 : 260}" y2="${simSwitchOpen ? yT - 22 : yT}" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>
          <text x="240" y="${yT - 26}" font-size="11" font-weight="bold" fill="#0284c7" text-anchor="middle" font-family="sans-serif">Chave: ${simSwitchOpen ? 'ABERTA (Clique)' : 'FECHADA'}</text>

          <!-- RIGHT: Bulb (Lamp) -->
          <rect x="${xR - 35}" y="125" width="70" height="70" fill="#ffffff" stroke="none"/>
          <line x1="${xR}" y1="${yT}" x2="${xR}" y2="135" stroke="${stroke}" stroke-width="3"/>
          <line x1="${xR}" y1="185" x2="${xR}" y2="${yB}" stroke="${stroke}" stroke-width="3"/>
          ${
            active
              ? `
            <circle cx="${xR}" cy="160" r="38" fill="rgba(253, 224, 71, 0.4)"/>
            <circle cx="${xR}" cy="160" r="48" fill="none" stroke="#facc15" stroke-width="1.5" stroke-dasharray="3 3"/>
            <line x1="${xR + 28}" y1="132" x2="${xR + 36}" y2="124" stroke="#facc15" stroke-width="2"/>
            <line x1="${xR + 28}" y1="188" x2="${xR + 36}" y2="196" stroke="#facc15" stroke-width="2"/>
          `
              : ''
          }
          <circle cx="${xR}" cy="160" r="24" fill="${active ? '#fef08a' : '#ffffff'}" stroke="${stroke}" stroke-width="3"/>
          <line x1="${xR - 14}" y1="146" x2="${xR + 14}" y2="174" stroke="${stroke}" stroke-width="2.5"/>
          <line x1="${xR + 14}" y1="146" x2="${xR - 14}" y2="174" stroke="${stroke}" stroke-width="2.5"/>
          <text x="${xR + 34}" y="165" font-size="12" font-weight="bold" fill="${stroke}" font-family="sans-serif">Lâmpada</text>

          <!-- BOTTOM: Resistor (R = simR1) -->
          <rect x="200" y="${yB - 25}" width="80" height="50" fill="#ffffff" stroke="none"/>
          <line x1="${xL}" y1="${yB}" x2="205" y2="${yB}" stroke="${stroke}" stroke-width="3"/>
          <line x1="275" y1="${yB}" x2="${xR}" y2="${yB}" stroke="${stroke}" stroke-width="3"/>
          <path d="M 205 ${yB} L 215 ${yB - 12} L 225 ${yB + 12} L 235 ${yB - 12} L 245 ${yB + 12} L 255 ${yB - 12} L 265 ${yB + 12} L 275 ${yB}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="240" y="${yB + 30}" font-size="13" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">R = ${simR1} Ω</text>

          <!-- Status badge at bottom left -->
          <rect x="30" y="280" width="420" height="30" rx="6" fill="#f8fafc" stroke="#e2e8f0"/>
          <text x="240" y="300" font-size="12" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">
            ${active ? `Corrente i = ${simCalculations.current.toFixed(2)} A · Potência P = ${simCalculations.power.toFixed(1)} W · Cargas em Movimento` : 'Circuito Desligado (Chave Aberta · i = 0 A)'}
          </text>
        </svg>
      `;
    }

    if (topology === 'series') {
      const xL = 80;
      const xR = 400;
      const yT = 60;
      const yB = 260;

      return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" width="${sw}" height="${sh}">
          <style>
            @keyframes flowDots {
              from { stroke-dashoffset: 32; }
              to { stroke-dashoffset: 0; }
            }
          </style>

          <rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}" rx="12" fill="none" stroke="#cbd5e1" stroke-width="4"/>
          ${
            active
              ? `<rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}" rx="12" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="6 8" style="animation: flowDots 1s linear infinite;"/>`
              : ''
          }

          <!-- Battery Left -->
          <rect x="${xL - 25}" y="125" width="50" height="70" fill="#ffffff" stroke="none"/>
          <line x1="${xL - 20}" y1="140" x2="${xL + 20}" y2="140" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
          <line x1="${xL - 12}" y1="160" x2="${xL + 12}" y2="160" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>
          <text x="${xL - 32}" y="185" font-size="12" font-weight="bold" fill="${stroke}" font-family="sans-serif">${simVoltage} V</text>

          <!-- Top: Switch -->
          <rect x="210" y="${yT - 20}" width="60" height="40" fill="#ffffff" stroke="none"/>
          <circle cx="220" cy="${yT}" r="4" fill="${stroke}"/>
          <circle cx="260" cy="${yT}" r="4" fill="${stroke}"/>
          <line x1="220" y1="${yT}" x2="${simSwitchOpen ? 254 : 260}" y2="${simSwitchOpen ? yT - 22 : yT}" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>

          <!-- Bottom: Two Bulbs in Series -->
          <!-- Bulb 1 -->
          <rect x="150" y="${yB - 35}" width="70" height="70" fill="#ffffff" stroke="none"/>
          ${active ? `<circle cx="185" cy="${yB}" r="32" fill="rgba(253, 224, 71, 0.3)"/>` : ''}
          <circle cx="185" cy="${yB}" r="20" fill="${active ? '#fef08a' : '#ffffff'}" stroke="${stroke}" stroke-width="2.5"/>
          <line x1="173" y1="${yB - 12}" x2="197" y2="${yB + 12}" stroke="${stroke}" stroke-width="2"/>
          <line x1="197" y1="${yB - 12}" x2="173" y2="${yB + 12}" stroke="${stroke}" stroke-width="2"/>
          <text x="185" y="${yB + 34}" font-size="11" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">Lâmpada 1 (${simR1}Ω)</text>

          <!-- Bulb 2 -->
          <rect x="280" y="${yB - 35}" width="70" height="70" fill="#ffffff" stroke="none"/>
          ${active ? `<circle cx="315" cy="${yB}" r="32" fill="rgba(253, 224, 71, 0.3)"/>` : ''}
          <circle cx="315" cy="${yB}" r="20" fill="${active ? '#fef08a' : '#ffffff'}" stroke="${stroke}" stroke-width="2.5"/>
          <line x1="303" y1="${yB - 12}" x2="327" y2="${yB + 12}" stroke="${stroke}" stroke-width="2"/>
          <line x1="327" y1="${yB - 12}" x2="303" y2="${yB + 12}" stroke="${stroke}" stroke-width="2"/>
          <text x="315" y="${yB + 34}" font-size="11" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">Lâmpada 2 (${simR2}Ω)</text>

          <rect x="30" y="284" width="420" height="26" rx="6" fill="#f8fafc" stroke="#e2e8f0"/>
          <text x="240" y="301" font-size="12" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">
            Associação em Série: Req = R₁ + R₂ = ${simCalculations.req} Ω · Corrente Comum i = ${simCalculations.current.toFixed(2)} A
          </text>
        </svg>
      `;
    }

    // Parallel Topology
    const xL = 70;
    const xR1 = 250;
    const xR2 = 410;
    const yT = 60;
    const yB = 260;

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" width="${sw}" height="${sh}">
        <style>
          @keyframes flowDots {
            from { stroke-dashoffset: 32; }
            to { stroke-dashoffset: 0; }
          }
        </style>

        <!-- Wires -->
        <rect x="${xL}" y="${yT}" width="${xR2 - xL}" height="${yB - yT}" rx="10" fill="none" stroke="#cbd5e1" stroke-width="4"/>
        <line x1="${xR1}" y1="${yT}" x2="${xR1}" y2="${yB}" stroke="#cbd5e1" stroke-width="4"/>
        ${
          active
            ? `
          <rect x="${xL}" y="${yT}" width="${xR2 - xL}" height="${yB - yT}" rx="10" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="6 8" style="animation: flowDots 0.8s linear infinite;"/>
          <line x1="${xR1}" y1="${yT}" x2="${xR1}" y2="${yB}" stroke="#38bdf8" stroke-width="3" stroke-dasharray="6 8" style="animation: flowDots 0.8s linear infinite;"/>
        `
            : ''
        }

        <!-- Battery Left -->
        <rect x="${xL - 25}" y="125" width="50" height="70" fill="#ffffff" stroke="none"/>
        <line x1="${xL - 20}" y1="140" x2="${xL + 20}" y2="140" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="${xL - 12}" y1="160" x2="${xL + 12}" y2="160" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>
        <text x="${xL - 32}" y="185" font-size="12" font-weight="bold" fill="${stroke}" font-family="sans-serif">${simVoltage} V</text>

        <!-- Switch Top -->
        <rect x="130" y="${yT - 18}" width="60" height="36" fill="#ffffff" stroke="none"/>
        <circle cx="140" cy="${yT}" r="4" fill="${stroke}"/>
        <circle cx="180" cy="${yT}" r="4" fill="${stroke}"/>
        <line x1="140" y1="${yT}" x2="${simSwitchOpen ? 174 : 180}" y2="${simSwitchOpen ? yT - 20 : yT}" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>

        <!-- Branch 1: Bulb 1 -->
        <rect x="${xR1 - 30}" y="130" width="60" height="60" fill="#ffffff" stroke="none"/>
        ${active ? `<circle cx="${xR1}" cy="160" r="32" fill="rgba(253, 224, 71, 0.4)"/>` : ''}
        <circle cx="${xR1}" cy="160" r="22" fill="${active ? '#fef08a' : '#ffffff'}" stroke="${stroke}" stroke-width="2.5"/>
        <line x1="${xR1 - 12}" y1="148" x2="${xR1 + 12}" y2="172" stroke="${stroke}" stroke-width="2"/>
        <line x1="${xR1 + 12}" y1="148" x2="${xR1 - 12}" y2="172" stroke="${stroke}" stroke-width="2"/>
        <text x="${xR1}" y="205" font-size="11" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">Ramo 1 (${simR1}Ω)</text>

        <!-- Branch 2: Bulb 2 -->
        <rect x="${xR2 - 30}" y="130" width="60" height="60" fill="#ffffff" stroke="none"/>
        ${active ? `<circle cx="${xR2}" cy="160" r="32" fill="rgba(253, 224, 71, 0.4)"/>` : ''}
        <circle cx="${xR2}" cy="160" r="22" fill="${active ? '#fef08a' : '#ffffff'}" stroke="${stroke}" stroke-width="2.5"/>
        <line x1="${xR2 - 12}" y1="148" x2="${xR2 + 12}" y2="172" stroke="${stroke}" stroke-width="2"/>
        <line x1="${xR2 + 12}" y1="148" x2="${xR2 - 12}" y2="172" stroke="${stroke}" stroke-width="2"/>
        <text x="${xR2}" y="205" font-size="11" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">Ramo 2 (${simR2}Ω)</text>

        <rect x="30" y="284" width="420" height="26" rx="6" fill="#f8fafc" stroke="#e2e8f0"/>
        <text x="240" y="301" font-size="12" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">
          Associação em Paralelo: Mesma Tensão (${simVoltage} V) · Req = ${simCalculations.req.toFixed(2)} Ω · i_total = ${simCalculations.current.toFixed(2)} A
        </text>
      </svg>
    `;
  };

  const handleInsert = () => {
    let result: { svg: string; w: number; h: number };
    if (tab === 'components') {
      result = renderSingleComponentSvg();
    } else {
      result = { svg: renderSimulatorSvg(), w: 480, h: 320 };
    }
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(result.svg)}`;
    insertPhysicsSvg(dataUri, result.w, result.h);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container circuits-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
              <Zap size={18} />
            </span>
            <div>
              <h2>Bancada Interativa de Circuitos & Componentes</h2>
              <p>Simule circuitos com fluxo de cargas animado ou insira componentes individuais no quadro</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="chem-controls-bar">
          <div className="chem-viewmode-group" style={{ width: '100%' }}>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'simulator' ? 'active' : ''}`}
              onClick={() => setTab('simulator')}
            >
              <Cpu size={14} /> Simulador Interativo com Cargas
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'components' ? 'active' : ''}`}
              onClick={() => setTab('components')}
            >
              <Sparkles size={14} /> Componentes Individuais para o Quadro
            </button>
          </div>
        </div>

        <div className="glassware-modal-body">
          {/* Controls Column */}
          <div className="glassware-controls-col" style={{ width: '330px', minWidth: '330px' }}>
            {tab === 'simulator' ? (
              <>
                <span className="glassware-group-label">Topologia do Circuito:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <button
                    type="button"
                    className={`glassware-type-btn ${topology === 'simple' ? 'active' : ''}`}
                    onClick={() => setTopology('simple')}
                  >
                    Simples
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${topology === 'series' ? 'active' : ''}`}
                    onClick={() => setTopology('series')}
                  >
                    Série
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${topology === 'parallel' ? 'active' : ''}`}
                    onClick={() => setTopology('parallel')}
                  >
                    Paralelo
                  </button>
                </div>

                {/* Switch Toggle Interactive Button */}
                <div style={{ padding: '12px', background: simSwitchOpen ? '#fef2f2' : '#f0fdf4', borderRadius: '8px', border: `1px solid ${simSwitchOpen ? '#fca5a5' : '#86efac'}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <strong style={{ fontSize: '13px', color: simSwitchOpen ? '#dc2626' : '#16a34a' }}>
                      {simSwitchOpen ? 'Circuito Aberto (OFF)' : 'Circuito Fechado (ON)'}
                    </strong>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Clique para chavear</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSimSwitchOpen(!simSwitchOpen)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: simSwitchOpen ? '#dc2626' : '#16a34a' }}
                    title="Alternar chave do circuito"
                  >
                    {simSwitchOpen ? <ToggleLeft size={36} /> : <ToggleRight size={36} />}
                  </button>
                </div>

                {/* Voltage & Resistances */}
                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Tensão da Bateria (U):</span>
                    <strong>{simVoltage} V</strong>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="24"
                    step="1"
                    value={simVoltage}
                    onChange={(e) => setSimVoltage(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Resistência R₁:</span>
                    <strong>{simR1} Ω</strong>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="20"
                    value={simR1}
                    onChange={(e) => setSimR1(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>

                {topology !== 'simple' && (
                  <div className="glassware-slider-wrap">
                    <div className="slider-header">
                      <span className="glassware-group-label" style={{ margin: 0 }}>Resistência R₂:</span>
                      <strong>{simR2} Ω</strong>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="20"
                      value={simR2}
                      onChange={(e) => setSimR2(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <span className="glassware-group-label">Componente para Inserção:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'resistor' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('resistor')}
                  >
                    Resistor
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'battery' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('battery')}
                  >
                    Bateria
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'bulb' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('bulb')}
                  >
                    Lâmpada
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'switch' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('switch')}
                  >
                    Chave
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'capacitor' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('capacitor')}
                  >
                    Capacitor
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'voltmeter' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('voltmeter')}
                  >
                    Voltímetro
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'ammeter' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('ammeter')}
                  >
                    Amperímetro
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'wire-straight' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('wire-straight')}
                  >
                    Fio Reta
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${selectedComp === 'wire-corner' ? 'active' : ''}`}
                    onClick={() => setSelectedComp('wire-corner')}
                  >
                    Fio em Canto
                  </button>
                </div>

                {/* Orientation */}
                {(selectedComp === 'resistor' || selectedComp === 'battery' || selectedComp === 'wire-straight') && (
                  <>
                    <span className="glassware-group-label">Orientação:</span>
                    <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                      <button
                        type="button"
                        className={`glassware-type-btn ${compOrientation === 'horizontal' ? 'active' : ''}`}
                        onClick={() => setCompOrientation('horizontal')}
                      >
                        Horizontal
                      </button>
                      <button
                        type="button"
                        className={`glassware-type-btn ${compOrientation === 'vertical' ? 'active' : ''}`}
                        onClick={() => setCompOrientation('vertical')}
                      >
                        Vertical
                      </button>
                    </div>
                  </>
                )}

                {selectedComp === 'resistor' && (
                  <div className="glassware-slider-wrap">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Valor Ôhmico:</span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {['10 Ω', '20 Ω', '50 Ω', '100 Ω', '1 kΩ'].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`glassware-type-btn ${resistorValue === v ? 'active' : ''}`}
                          onClick={() => setResistorValue(v)}
                          style={{ padding: '6px 4px', fontSize: '11px', flex: 1 }}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedComp === 'battery' && (
                  <div className="glassware-slider-wrap">
                    <div className="slider-header">
                      <span className="glassware-group-label" style={{ margin: 0 }}>Tensão Nominal:</span>
                      <strong>{batteryVoltage} V</strong>
                    </div>
                    <input
                      type="range"
                      min="1.5"
                      max="48"
                      step="1.5"
                      value={batteryVoltage}
                      onChange={(e) => setBatteryVoltage(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                  </div>
                )}

                {selectedComp === 'bulb' && (
                  <div className="glassware-slider-wrap">
                    <span className="glassware-group-label">Estado Inicial:</span>
                    <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                      <button
                        type="button"
                        className={`glassware-type-btn ${bulbLit ? 'active' : ''}`}
                        onClick={() => setBulbLit(true)}
                      >
                        Acesa
                      </button>
                      <button
                        type="button"
                        className={`glassware-type-btn ${!bulbLit ? 'active' : ''}`}
                        onClick={() => setBulbLit(false)}
                      >
                        Apagada
                      </button>
                    </div>
                  </div>
                )}

                {selectedComp === 'switch' && (
                  <div className="glassware-slider-wrap">
                    <span className="glassware-group-label">Posição:</span>
                    <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                      <button
                        type="button"
                        className={`glassware-type-btn ${!switchClosed ? 'active' : ''}`}
                        onClick={() => setSwitchClosed(false)}
                      >
                        Aberta (OFF)
                      </button>
                      <button
                        type="button"
                        className={`glassware-type-btn ${switchClosed ? 'active' : ''}`}
                        onClick={() => setSwitchClosed(true)}
                      >
                        Fechada (ON)
                      </button>
                    </div>
                  </div>
                )}

                {selectedComp === 'wire-straight' && (
                  <div className="glassware-slider-wrap">
                    <div className="slider-header">
                      <span className="glassware-group-label" style={{ margin: 0 }}>Comprimento do Fio:</span>
                      <strong>{wireLength} px</strong>
                    </div>
                    <input
                      type="range"
                      min="60"
                      max="300"
                      value={wireLength}
                      onChange={(e) => setWireLength(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                  </div>
                )}

                {selectedComp === 'wire-corner' && (
                  <div className="glassware-slider-wrap">
                    <span className="glassware-group-label">Orientação do Canto 90°:</span>
                    <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                      <button
                        type="button"
                        className={`glassware-type-btn ${cornerDirection === 'top-left' ? 'active' : ''}`}
                        onClick={() => setCornerDirection('top-left')}
                      >
                        Sup. Esquerdo ┌
                      </button>
                      <button
                        type="button"
                        className={`glassware-type-btn ${cornerDirection === 'top-right' ? 'active' : ''}`}
                        onClick={() => setCornerDirection('top-right')}
                      >
                        Sup. Direito ┐
                      </button>
                      <button
                        type="button"
                        className={`glassware-type-btn ${cornerDirection === 'bottom-left' ? 'active' : ''}`}
                        onClick={() => setCornerDirection('bottom-left')}
                      >
                        Inf. Esquerdo └
                      </button>
                      <button
                        type="button"
                        className={`glassware-type-btn ${cornerDirection === 'bottom-right' ? 'active' : ''}`}
                        onClick={() => setCornerDirection('bottom-right')}
                      >
                        Inf. Direito ┘
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>{tab === 'simulator' ? 'Inserir Circuito no Quadro' : 'Inserir Componente no Quadro'}</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="glassware-preview-col" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div
              className="glassware-svg-container"
              style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: '320px' }}
              dangerouslySetInnerHTML={{
                __html: tab === 'simulator' ? renderSimulatorSvg() : renderSingleComponentSvg().svg,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
