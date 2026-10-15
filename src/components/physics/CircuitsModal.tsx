import { useState } from 'react';
import { X, Plus, Zap } from 'lucide-react';
import { insertPhysicsSvg } from './insertPhysicsElement';

interface CircuitsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CircuitView =
  | 'component-resistor'
  | 'component-battery'
  | 'component-bulb'
  | 'component-switch'
  | 'component-capacitor'
  | 'component-meter'
  | 'circuit-simple'
  | 'circuit-series'
  | 'circuit-parallel'
  | 'circuit-rc'
  | 'wheatstone-bridge';

// SVG circuit drawing primitives
function drawResistor(x: number, y: number, len = 70, vertical = false, label = 'R') {
  if (vertical) {
    const half = len / 2;
    const path = `
      M ${x} ${y - half}
      L ${x} ${y - half + 10}
      L ${x - 10} ${y - half + 16}
      L ${x + 10} ${y - half + 26}
      L ${x - 10} ${y - half + 36}
      L ${x + 10} ${y - half + 46}
      L ${x - 10} ${y - half + 54}
      L ${x} ${y - half + 60}
      L ${x} ${y + half}
    `;
    return `
      <path d="${path}" fill="none" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="${x + 16}" y="${y + 5}" font-size="14" font-weight="bold" fill="#0f172a" font-family="sans-serif">${label}</text>
    `;
  }

  const half = len / 2;
  const path = `
    M ${x - half} ${y}
    L ${x - half + 10} ${y}
    L ${x - half + 16} ${y - 12}
    L ${x - half + 26} ${y + 12}
    L ${x - half + 36} ${y - 12}
    L ${x - half + 46} ${y + 12}
    L ${x - half + 54} ${y - 12}
    L ${x - half + 60} ${y}
    L ${x + half} ${y}
  `;
  return `
    <path d="${path}" fill="none" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="${x}" y="${y - 18}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">${label}</text>
  `;
}

function drawBattery(x: number, y: number, vertical = false, label = 'U') {
  if (vertical) {
    return `
      <!-- Connecting leads -->
      <line x1="${x}" y1="${y - 35}" x2="${x}" y2="${y - 10}" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="${x}" y1="${y + 10}" x2="${x}" y2="${y + 35}" stroke="#0f172a" stroke-width="2.5"/>
      <!-- Long plate (+) -->
      <line x1="${x - 22}" y1="${y - 10}" x2="${x + 22}" y2="${y - 10}" stroke="#0f172a" stroke-width="3"/>
      <!-- Short plate (-) -->
      <line x1="${x - 12}" y1="${y + 10}" x2="${x + 12}" y2="${y + 10}" stroke="#0f172a" stroke-width="5"/>
      <text x="${x + 28}" y="${y - 8}" font-size="13" font-weight="bold" fill="#ef4444" font-family="sans-serif">+</text>
      <text x="${x + 20}" y="${y + 14}" font-size="16" font-weight="bold" fill="#3b82f6" font-family="sans-serif">−</text>
      <text x="${x - 38}" y="${y + 5}" font-size="14" font-weight="bold" fill="#0f172a" font-family="sans-serif">${label}</text>
    `;
  }

  return `
    <!-- Connecting leads -->
    <line x1="${x - 35}" y1="${y}" x2="${x - 8}" y2="${y}" stroke="#0f172a" stroke-width="2.5"/>
    <line x1="${x + 8}" y1="${y}" x2="${x + 35}" y2="${y}" stroke="#0f172a" stroke-width="2.5"/>
    <!-- Long plate (+) -->
    <line x1="${x - 8}" y1="${y - 20}" x2="${x - 8}" y2="${y + 20}" stroke="#0f172a" stroke-width="3"/>
    <!-- Short thick plate (-) -->
    <line x1="${x + 8}" y1="${y - 11}" x2="${x + 8}" y2="${y + 11}" stroke="#0f172a" stroke-width="5"/>
    <text x="${x - 12}" y="${y - 24}" font-size="14" font-weight="bold" fill="#ef4444" text-anchor="middle" font-family="sans-serif">+</text>
    <text x="${x + 12}" y="${y - 22}" font-size="16" font-weight="bold" fill="#3b82f6" text-anchor="middle" font-family="sans-serif">−</text>
    <text x="${x}" y="${y + 36}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">${label}</text>
  `;
}

function drawBulb(x: number, y: number, lit = false, label = 'L') {
  const r = 20;
  return `
    <!-- Leads -->
    <line x1="${x - 35}" y1="${y}" x2="${x - r}" y2="${y}" stroke="#0f172a" stroke-width="2.5"/>
    <line x1="${x + r}" y1="${y}" x2="${x + 35}" y2="${y}" stroke="#0f172a" stroke-width="2.5"/>
    <!-- Bulb Circle -->
    <circle cx="${x}" cy="${y}" r="${r}" fill="${lit ? '#fef08a' : '#ffffff'}" stroke="#0f172a" stroke-width="2.5"/>
    <!-- Internal filament cross -->
    <line x1="${x - 12}" y1="${y - 12}" x2="${x + 12}" y2="${y + 12}" stroke="#0f172a" stroke-width="2"/>
    <line x1="${x + 12}" y1="${y - 12}" x2="${x - 12}" y2="${y + 12}" stroke="#0f172a" stroke-width="2"/>
    ${lit ? `<circle cx="${x}" cy="${y}" r="28" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="3 3"/>` : ''}
    <text x="${x}" y="${y - 26}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">${label}</text>
  `;
}

function drawSwitch(x: number, y: number, closed = false, label = 'Chave') {
  return `
    <line x1="${x - 35}" y1="${y}" x2="${x - 15}" y2="${y}" stroke="#0f172a" stroke-width="2.5"/>
    <line x1="${x + 15}" y1="${y}" x2="${x + 35}" y2="${y}" stroke="#0f172a" stroke-width="2.5"/>
    <circle cx="${x - 15}" cy="${y}" r="4" fill="#0f172a"/>
    <circle cx="${x + 15}" cy="${y}" r="4" fill="#0f172a"/>
    <!-- Blade -->
    <line x1="${x - 15}" y1="${y}" x2="${x + (closed ? 15 : 12)}" y2="${y - (closed ? 0 : 20)}" stroke="#0f172a" stroke-width="3"/>
    <text x="${x}" y="${y - 26}" font-size="13" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">${label}</text>
  `;
}

function drawCurrentArrow(x: number, y: number, dir: 'right' | 'left' | 'down' | 'up', label = 'i') {
  let arrow = '';
  if (dir === 'right') arrow = `<line x1="${x - 15}" y1="${y}" x2="${x + 15}" y2="${y}" stroke="#2563eb" stroke-width="2"/><polygon points="${x + 15},${y} ${x + 8},${y - 4} ${x + 8},${y + 4}" fill="#2563eb"/>`;
  if (dir === 'left') arrow = `<line x1="${x + 15}" y1="${y}" x2="${x - 15}" y2="${y}" stroke="#2563eb" stroke-width="2"/><polygon points="${x - 15},${y} ${x - 8},${y - 4} ${x - 8},${y + 4}" fill="#2563eb"/>`;
  if (dir === 'down') arrow = `<line x1="${x}" y1="${y - 15}" x2="${x}" y2="${y + 15}" stroke="#2563eb" stroke-width="2"/><polygon points="${x},${y + 15} ${x - 4},${y + 8} ${x + 4},${y + 8}" fill="#2563eb"/>`;
  if (dir === 'up') arrow = `<line x1="${x}" y1="${y + 15}" x2="${x}" y2="${y - 15}" stroke="#2563eb" stroke-width="2"/><polygon points="${x},${y - 15} ${x - 4},${y - 8} ${x + 4},${y - 8}" fill="#2563eb"/>`;

  return `
    ${arrow}
    <text x="${dir === 'down' || dir === 'up' ? x + 10 : x}" y="${dir === 'right' || dir === 'left' ? y - 6 : y + 4}" font-size="13" font-weight="bold" fill="#2563eb" font-family="sans-serif">${label}</text>
  `;
}

export function CircuitsModal({ isOpen, onClose }: CircuitsModalProps) {
  const [view, setView] = useState<CircuitView>('circuit-simple');
  const [showCurrent, setShowCurrent] = useState<boolean>(true);
  const [r1Value, setR1Value] = useState<string>('10 Ω');
  const [r2Value, setR2Value] = useState<string>('20 Ω');
  const [voltageValue, setVoltageValue] = useState<string>('12 V');

  if (!isOpen) return null;

  const w = 460;
  const h = 340;

  const renderCircuitSvg = (): string => {
    let body = '';

    switch (view) {
      case 'component-resistor': {
        body = `
          ${drawResistor(w / 2, h / 2, 140, false, `R = ${r1Value}`)}
          <text x="${w / 2}" y="${h / 2 + 50}" font-size="13" fill="#64748b" text-anchor="middle" font-family="sans-serif">Resistor Ôhmico (Símbolo Internacional)</text>
        `;
        break;
      }

      case 'component-battery': {
        body = `
          ${drawBattery(w / 2, h / 2, false, `Bateria / Gerador (U = ${voltageValue})`)}
        `;
        break;
      }

      case 'component-bulb': {
        body = `
          ${drawBulb(w / 2, h / 2, true, 'Lâmpada Incandescente')}
        `;
        break;
      }

      case 'component-switch': {
        body = `
          ${drawSwitch(w / 2, h / 2, false, 'Chave / Interruptor Aberto')}
        `;
        break;
      }

      case 'component-capacitor': {
        const cx = w / 2;
        const cy = h / 2;
        body = `
          <line x1="${cx - 60}" y1="${cy}" x2="${cx - 10}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="${cx + 10}" y1="${cy}" x2="${cx + 60}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="${cx - 10}" y1="${cy - 25}" x2="${cx - 10}" y2="${cy + 25}" stroke="#0f172a" stroke-width="3"/>
          <line x1="${cx + 10}" y1="${cy - 25}" x2="${cx + 10}" y2="${cy + 25}" stroke="#0f172a" stroke-width="3"/>
          <text x="${cx}" y="${cy - 35}" font-size="15" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">Capacitor (C)</text>
        `;
        break;
      }

      case 'component-meter': {
        const cx = w / 2;
        const cy = h / 2;
        body = `
          <!-- Voltmeter -->
          <g transform="translate(-70, 0)">
            <line x1="${cx - 40}" y1="${cy}" x2="${cx - 20}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>
            <line x1="${cx + 20}" y1="${cy}" x2="${cx + 40}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>
            <circle cx="${cx}" cy="${cy}" r="20" fill="#f8fafc" stroke="#0f172a" stroke-width="2.5"/>
            <text x="${cx}" y="${cy + 6}" font-size="16" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">V</text>
            <text x="${cx}" y="${cy + 40}" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Voltímetro</text>
          </g>

          <!-- Ammeter -->
          <g transform="translate(70, 0)">
            <line x1="${cx - 40}" y1="${cy}" x2="${cx - 20}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>
            <line x1="${cx + 20}" y1="${cy}" x2="${cx + 40}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>
            <circle cx="${cx}" cy="${cy}" r="20" fill="#f8fafc" stroke="#0f172a" stroke-width="2.5"/>
            <text x="${cx}" y="${cy + 6}" font-size="16" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">A</text>
            <text x="${cx}" y="${cy + 40}" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Amperímetro</text>
          </g>
        `;
        break;
      }

      case 'circuit-simple': {
        // Complete single loop: Battery on bottom, switch on left, bulb or resistor on top
        const x1 = 70;
        const x2 = 390;
        const y1 = 70;
        const y2 = 250;

        body = `
          <!-- Circuit wire loop -->
          <!-- Top wire with Resistor -->
          <line x1="${x1}" y1="${y1}" x2="180" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawResistor(230, y1, 80, false, `R = ${r1Value}`)}
          <line x1="280" y1="${y1}" x2="${x2}" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Right wire with Bulb -->
          <line x1="${x2}" y1="${y1}" x2="${x2}" y2="135" stroke="#0f172a" stroke-width="2.5"/>
          ${drawBulb(x2, 160, true, 'L')}
          <line x1="${x2}" y1="185" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Bottom wire with Battery -->
          <line x1="${x1}" y1="${y2}" x2="190" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawBattery(230, y2, false, `U = ${voltageValue}`)}
          <line x1="270" y1="${y2}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Left wire with Switch -->
          <line x1="${x1}" y1="${y1}" x2="${x1}" y2="135" stroke="#0f172a" stroke-width="2.5"/>
          ${drawSwitch(x1, 160, true, 'Chave')}
          <line x1="${x1}" y1="185" x2="${x1}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Current Arrow -->
          ${showCurrent ? `${drawCurrentArrow(120, y1 - 10, 'right', 'i')}` : ''}
        `;
        break;
      }

      case 'circuit-series': {
        const x1 = 70;
        const x2 = 390;
        const y1 = 80;
        const y2 = 240;

        body = `
          <!-- Top Wire with R1 and R2 in series -->
          <line x1="${x1}" y1="${y1}" x2="120" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawResistor(160, y1, 70, false, `R₁ = ${r1Value}`)}
          <line x1="200" y1="${y1}" x2="250" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawResistor(290, y1, 70, false, `R₂ = ${r2Value}`)}
          <line x1="330" y1="${y1}" x2="${x2}" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Right side wire -->
          <line x1="${x2}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Bottom wire with Battery -->
          <line x1="${x1}" y1="${y2}" x2="190" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawBattery(230, y2, false, `U = ${voltageValue}`)}
          <line x1="270" y1="${y2}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Left side wire -->
          <line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Current arrows -->
          ${
            showCurrent
              ? `
            ${drawCurrentArrow(x1, 160, 'up', 'i')}
            ${drawCurrentArrow(360, y1 - 10, 'right', 'i')}
            <text x="230" y="285" font-size="12" fill="#2563eb" text-anchor="middle" font-family="sans-serif">Req = R₁ + R₂ | Corrente i única</text>
          `
              : ''
          }
        `;
        break;
      }

      case 'circuit-parallel': {
        const xLeft = 70;
        const xRight = 360;
        const yTop = 70;
        const yMid = 140;
        const yBot = 240;

        body = `
          <!-- Battery on bottom -->
          <line x1="${xLeft}" y1="${yBot}" x2="180" y2="${yBot}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawBattery(215, yBot, false, `U = ${voltageValue}`)}
          <line x1="250" y1="${yBot}" x2="${xRight}" y2="${yBot}" stroke="#0f172a" stroke-width="2.5"/>

          <line x1="${xLeft}" y1="${yTop}" x2="${xLeft}" y2="${yBot}" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="${xRight}" y1="${yTop}" x2="${xRight}" y2="${yBot}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Top Branch R1 -->
          <line x1="${xLeft}" y1="${yTop}" x2="220" y2="${yTop}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawResistor(260, yTop, 70, false, `R₁ = ${r1Value}`)}
          <line x1="300" y1="${yTop}" x2="${xRight}" y2="${yTop}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Middle Branch R2 -->
          <line x1="${xLeft}" y1="${yMid}" x2="220" y2="${yMid}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawResistor(260, yMid, 70, false, `R₂ = ${r2Value}`)}
          <line x1="300" y1="${yMid}" x2="${xRight}" y2="${yMid}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Junction Nodes -->
          <circle cx="${xLeft}" cy="${yTop}" r="5" fill="#0f172a"/>
          <circle cx="${xLeft}" cy="${yMid}" r="5" fill="#0f172a"/>
          <circle cx="${xRight}" cy="${yTop}" r="5" fill="#0f172a"/>
          <circle cx="${xRight}" cy="${yMid}" r="5" fill="#0f172a"/>

          <!-- Current arrows -->
          ${
            showCurrent
              ? `
            ${drawCurrentArrow(xLeft, 190, 'up', 'i')}
            ${drawCurrentArrow(170, yTop - 8, 'right', 'i₁')}
            ${drawCurrentArrow(170, yMid - 8, 'right', 'i₂')}
            <text x="230" y="285" font-size="12" fill="#2563eb" text-anchor="middle" font-family="sans-serif">Tensão U idêntica | i = i₁ + i₂</text>
          `
              : ''
          }
        `;
        break;
      }

      case 'circuit-rc': {
        const x1 = 70;
        const x2 = 390;
        const y1 = 80;
        const y2 = 240;

        body = `
          <!-- Top Wire with Resistor and Capacitor -->
          <line x1="${x1}" y1="${y1}" x2="140" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawResistor(180, y1, 70, false, 'R')}
          <line x1="220" y1="${y1}" x2="280" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>
          <!-- Capacitor -->
          <line x1="280" y1="${y1}" x2="295" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="295" y1="${y1 - 20}" x2="295" y2="${y1 + 20}" stroke="#0f172a" stroke-width="3"/>
          <line x1="305" y1="${y1 - 20}" x2="305" y2="${y1 + 20}" stroke="#0f172a" stroke-width="3"/>
          <text x="300" y="${y1 - 28}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">C</text>
          <line x1="305" y1="${y1}" x2="${x2}" y2="${y1}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Right side -->
          <line x1="${x2}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Bottom wire with Battery -->
          <line x1="${x1}" y1="${y2}" x2="190" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>
          ${drawBattery(230, y2, false, 'E')}
          <line x1="270" y1="${y2}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Left with Switch -->
          <line x1="${x1}" y1="${y1}" x2="${x1}" y2="140" stroke="#0f172a" stroke-width="2.5"/>
          ${drawSwitch(x1, 160, true, 'S')}
          <line x1="${x1}" y1="180" x2="${x1}" y2="${y2}" stroke="#0f172a" stroke-width="2.5"/>

          <text x="230" y="285" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Constante de Tempo: τ = R · C</text>
        `;
        break;
      }

      case 'wheatstone-bridge': {
        const cx = w / 2;
        const cy = 140;
        body = `
          <!-- Diamond nodes: Top (cx, cy - 70), Bottom (cx, cy + 70), Left (cx - 90, cy), Right (cx + 90, cy) -->
          <!-- Top Left branch: R1 -->
          <line x1="${cx - 90}" y1="${cy}" x2="${cx - 55}" y2="${cy - 28}" stroke="#0f172a" stroke-width="2.5"/>
          <text x="${cx - 55}" y="${cy - 48}" font-size="13" font-weight="bold" fill="#0f172a" font-family="sans-serif">R₁</text>
          <line x1="${cx - 35}" y1="${cy - 42}" x2="${cx}" y2="${cy - 70}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Top Right branch: R2 -->
          <line x1="${cx}" y1="${cy - 70}" x2="${cx + 35}" y2="${cy - 42}" stroke="#0f172a" stroke-width="2.5"/>
          <text x="${cx + 45}" y="${cy - 48}" font-size="13" font-weight="bold" fill="#0f172a" font-family="sans-serif">R₂</text>
          <line x1="${cx + 55}" y1="${cy - 28}" x2="${cx + 90}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Bottom Left branch: R3 -->
          <line x1="${cx - 90}" y1="${cy}" x2="${cx - 55}" y2="${cy + 28}" stroke="#0f172a" stroke-width="2.5"/>
          <text x="${cx - 55}" y="${cy + 52}" font-size="13" font-weight="bold" fill="#0f172a" font-family="sans-serif">R₃</text>
          <line x1="${cx - 35}" y1="${cy + 42}" x2="${cx}" y2="${cy + 70}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Bottom Right branch: Rx -->
          <line x1="${cx}" y1="${cy + 70}" x2="${cx + 35}" y2="${cy + 42}" stroke="#0f172a" stroke-width="2.5"/>
          <text x="${cx + 45}" y="${cy + 52}" font-size="13" font-weight="bold" fill="#0f172a" font-family="sans-serif">Rx</text>
          <line x1="${cx + 55}" y1="${cy + 28}" x2="${cx + 90}" y2="${cy}" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Galvanometer across Top & Bottom or Left & Right -->
          <line x1="${cx - 90}" y1="${cy}" x2="${cx - 20}" y2="${cy}" stroke="#0f172a" stroke-width="2"/>
          <circle cx="${cx}" cy="${cy}" r="18" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
          <text x="${cx}" y="${cy + 5}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">G</text>
          <line x1="${cx + 20}" y1="${cy}" x2="${cx + 90}" y2="${cy}" stroke="#0f172a" stroke-width="2"/>

          <!-- Connecting to battery below -->
          <line x1="${cx}" y1="${cy - 70}" x2="40" y2="${cy - 70}" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="40" y1="${cy - 70}" x2="40" y2="280" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="40" y1="280" x2="190" y2="280" stroke="#0f172a" stroke-width="2.5"/>
          ${drawBattery(230, 280, false, 'U')}
          <line x1="270" y1="280" x2="420" y2="280" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="420" y1="280" x2="420" y2="${cy + 70}" stroke="#0f172a" stroke-width="2.5"/>
          <line x1="420" y1="${cy + 70}" x2="${cx}" y2="${cy + 70}" stroke="#0f172a" stroke-width="2.5"/>

          <text x="${cx}" y="315" font-size="12" fill="#2563eb" text-anchor="middle" font-family="sans-serif">Ponte Equilibrada: R₁ · Rx = R₂ · R₃</text>
        `;
        break;
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
        <rect width="${w}" height="${h}" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
        ${body}
      </svg>
    `;
  };

  const handleInsert = () => {
    const svgCode = renderCircuitSvg();
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;
    insertPhysicsSvg(dataUri, 400, 300);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container circuits-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
              <Zap size={18} />
            </span>
            <div>
              <h2>Componentes & Circuitos Elétricos</h2>
              <p>Diagramas de circuitos em série, paralelo, misto, ponte de Wheatstone e componentes isolados</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="circuits-modal-body">
          {/* Left Column: Circuit & Component Selector */}
          <div className="circuits-left-col">
            <span className="glassware-group-label">Circuitos Montados:</span>
            <div className="circuits-grid-types">
              <button
                type="button"
                className={`apparatus-btn ${view === 'circuit-simple' ? 'active' : ''}`}
                onClick={() => setView('circuit-simple')}
              >
                Circuito Simples
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'circuit-series' ? 'active' : ''}`}
                onClick={() => setView('circuit-series')}
              >
                Circuito em Série
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'circuit-parallel' ? 'active' : ''}`}
                onClick={() => setView('circuit-parallel')}
              >
                Circuito em Paralelo
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'circuit-rc' ? 'active' : ''}`}
                onClick={() => setView('circuit-rc')}
              >
                Circuito RC
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'wheatstone-bridge' ? 'active' : ''}`}
                onClick={() => setView('wheatstone-bridge')}
              >
                Ponte de Wheatstone
              </button>
            </div>

            <span className="glassware-group-label" style={{ marginTop: '10px' }}>
              Componentes Isolados:
            </span>
            <div className="circuits-grid-types">
              <button
                type="button"
                className={`apparatus-btn ${view === 'component-resistor' ? 'active' : ''}`}
                onClick={() => setView('component-resistor')}
              >
                Resistor
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'component-battery' ? 'active' : ''}`}
                onClick={() => setView('component-battery')}
              >
                Bateria / Fonte
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'component-bulb' ? 'active' : ''}`}
                onClick={() => setView('component-bulb')}
              >
                Lâmpada
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'component-switch' ? 'active' : ''}`}
                onClick={() => setView('component-switch')}
              >
                Interruptor
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'component-capacitor' ? 'active' : ''}`}
                onClick={() => setView('component-capacitor')}
              >
                Capacitor
              </button>
              <button
                type="button"
                className={`apparatus-btn ${view === 'component-meter' ? 'active' : ''}`}
                onClick={() => setView('component-meter')}
              >
                Medidores (V / A)
              </button>
            </div>

            {/* Customizer Values */}
            <div className="mechanics-options-box" style={{ marginTop: '10px' }}>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={showCurrent}
                  onChange={(e) => setShowCurrent(e.target.checked)}
                />
                <span>Mostrar Sentido da Corrente ($i$)</span>
              </label>

              <div className="input-row-mini">
                <span className="mini-label">Tensão (U):</span>
                <input
                  type="text"
                  className="chem-text-input mini"
                  value={voltageValue}
                  onChange={(e) => setVoltageValue(e.target.value)}
                  style={{ width: '80px' }}
                />
              </div>

              <div className="input-row-mini">
                <span className="mini-label">Resistor 1 (R₁):</span>
                <input
                  type="text"
                  className="chem-text-input mini"
                  value={r1Value}
                  onChange={(e) => setR1Value(e.target.value)}
                  style={{ width: '80px' }}
                />
              </div>

              <div className="input-row-mini">
                <span className="mini-label">Resistor 2 (R₂):</span>
                <input
                  type="text"
                  className="chem-text-input mini"
                  value={r2Value}
                  onChange={(e) => setR2Value(e.target.value)}
                  style={{ width: '80px' }}
                />
              </div>
            </div>

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>Inserir Circuito no Quadro</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="circuits-right-col">
            <div
              className="mechanics-svg-preview"
              dangerouslySetInnerHTML={{ __html: renderCircuitSvg() }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
