/* Módulo de Instrumento Digital Interativo & Dedilhados Oficiais CCB
 * Usado nos modos "Aprender Notas" (learn) e "Desafio" (challenge).
 * Imita a mecânica real de cada família de instrumentos:
 *  - Cordas (Violino, Viola, Violoncelo): espelho de ébano com 4 cordas e dedos (1ª posição real)
 *  - Metais de Pistões (Trompete, Trompa em Fá, Tuba em Si♭): 3 pistões 3D + parcial + botão Soprar
 *  - Trombone de Vara: vara deslizante (1ª a 7ª posição) + parcial + botão Soprar
 *  - Madeiras (Flauta Transversal Boehm, Clarinete Boehm, Saxofone Alto, Oboé, Fagote): chaves/orifícios interativos + Soprar
 *  - Órgão Eletrônico CCB: teclado realista (brancas e pretas, Dó4–Dó5) com numeração de dedilhado
 *  - Voz: pads vocais de solfejo (Dó a Si)
 */
(function () {
  'use strict';

  var NOTE_DISPLAY = {
    do: 'Dó', re: 'Ré', mi: 'Mi', fa: 'Fá', sol: 'Sol', la: 'Lá', si: 'Si',
    'do#': 'Dó♯', 're#': 'Mi♭', 'fa#': 'Fá♯', 'sol#': 'Lá♭', 'la#': 'Si♭'
  };

  /* =========================================================================
   * ESPECIFICAÇÕES REAIS DE DEDILHADO POR INSTRUMENTO (ORQUESTRA CCB)
   * ========================================================================= */

  /* --- METAIS DE PISTÕES (3 válvulas + parcial) --- */
  var BRASS_VALVE_SPECS = {
    trompete: {
      title: 'Trompete (Si♭) — Pistões 1 · 2 · 3',
      subtitle: 'Pressione os pistões, escolha o registro e toque em Soprar.',
      partials: [
        { id: 'low', label: 'Grave (Dó–Fá)' },
        { id: 'high', label: 'Médio (Sol–Si)' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 261.63, valves: [],        partial: 'low',  hint: 'Pistões abertos (0) · Registro grave' },
        { id: 're',  label: 'Ré',  freq: 293.66, valves: [1, 3],    partial: 'low',  hint: 'Pistões 1 + 3 · Registro grave' },
        { id: 'mi',  label: 'Mi',  freq: 329.63, valves: [1, 2],    partial: 'low',  hint: 'Pistões 1 + 2 · Registro grave' },
        { id: 'fa',  label: 'Fá',  freq: 349.23, valves: [1],       partial: 'low',  hint: 'Pistão 1 · Registro grave' },
        { id: 'sol', label: 'Sol', freq: 392.00, valves: [],        partial: 'high', hint: 'Pistões abertos (0) · Registro médio' },
        { id: 'la',  label: 'Lá',  freq: 440.00, valves: [1, 2],    partial: 'high', hint: 'Pistões 1 + 2 · Registro médio' },
        { id: 'si',  label: 'Si',  freq: 493.88, valves: [2],       partial: 'high', hint: 'Pistão 2 · Registro médio' }
      ]
    },
    trompa: {
      title: 'Trompa (Fá) — Rotores 1 · 2 · 3',
      subtitle: 'Série harmônica real da Trompa em Fá (leitura Dó4 a Si4).',
      partials: [
        { id: 'low',  label: 'Grave (Dó–Ré)' },
        { id: 'mid',  label: 'Médio (Mi–Fá)' },
        { id: 'high', label: 'Agudo (Sol–Si)' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 261.63, valves: [],        partial: 'low',  hint: 'Aberto (0) · 4º harmônico (grave)' },
        { id: 're',  label: 'Ré',  freq: 293.66, valves: [1],       partial: 'low',  hint: 'Rotor 1 · Registro grave' },
        { id: 'mi',  label: 'Mi',  freq: 329.63, valves: [],        partial: 'mid',  hint: 'Aberto (0) · 5º harmônico (médio)' },
        { id: 'fa',  label: 'Fá',  freq: 349.23, valves: [1],       partial: 'mid',  hint: 'Rotor 1 · Registro médio' },
        { id: 'sol', label: 'Sol', freq: 392.00, valves: [],        partial: 'high', hint: 'Aberto (0) · 6º harmônico (agudo)' },
        { id: 'la',  label: 'Lá',  freq: 440.00, valves: [1, 2],    partial: 'high', hint: 'Rotores 1 + 2 · Registro agudo' },
        { id: 'si',  label: 'Si',  freq: 493.88, valves: [2],       partial: 'high', hint: 'Rotor 2 · Registro agudo' }
      ]
    },
    tuba: {
      title: 'Tuba (Si♭) — Pistões 1 · 2 · 3',
      subtitle: 'Leitura em Dó (som real na Clave de Fá) em Tuba Si♭.',
      partials: [
        { id: 'low',  label: 'Grave (Dó–Fá)' },
        { id: 'high', label: 'Médio (Sol–Si)' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 65.41,  valves: [1, 3],    partial: 'low',  hint: 'Pistões 1 + 3 (ou 4º pisto) · Grave' },
        { id: 're',  label: 'Ré',  freq: 73.42,  valves: [1, 2],    partial: 'low',  hint: 'Pistões 1 + 2 · Grave' },
        { id: 'mi',  label: 'Mi',  freq: 82.41,  valves: [2],       partial: 'low',  hint: 'Pistão 2 · Grave' },
        { id: 'fa',  label: 'Fá',  freq: 87.31,  valves: [],        partial: 'low',  hint: 'Pistões abertos (0) · 3º harmônico' },
        { id: 'sol', label: 'Sol', freq: 98.00,  valves: [1, 2],    partial: 'high', hint: 'Pistões 1 + 2 · Registro médio' },
        { id: 'la',  label: 'Lá',  freq: 110.00, valves: [2],       partial: 'high', hint: 'Pistão 2 · Registro médio' },
        { id: 'si',  label: 'Si',  freq: 123.47, valves: [1, 2, 3], partial: 'high', hint: 'Pistões 1 + 2 + 3 (ou Si♭ = 0)' }
      ]
    }
  };

  /* --- TROMBONE DE VARA (1ª a 7ª posição + parcial) --- */
  var TROMBONE_SPEC = {
    title: 'Trombone Tenor — Vara (1ª a 7ª Posição)',
    subtitle: 'Deslize a vara até a posição correta, escolha o registro e sopre.',
    partials: [
      { id: 'low',  label: 'Grave (Dó–Fá)' },
      { id: 'mid',  label: 'Médio (Sol–Lá)' },
      { id: 'high', label: 'Agudo (Si)' }
    ],
    notes: [
      { id: 'do',  label: 'Dó',  freq: 130.81, position: 6, partial: 'low',  hint: '6ª posição da vara · Registro grave' },
      { id: 're',  label: 'Ré',  freq: 146.83, position: 4, partial: 'low',  hint: '4ª posição da vara · Registro grave' },
      { id: 'mi',  label: 'Mi',  freq: 164.81, position: 2, partial: 'low',  hint: '2ª posição da vara · Registro grave' },
      { id: 'fa',  label: 'Fá',  freq: 174.61, position: 1, partial: 'low',  hint: '1ª posição (vara recolhida) · Grave' },
      { id: 'sol', label: 'Sol', freq: 196.00, position: 4, partial: 'mid',  hint: '4ª posição da vara · Registro médio' },
      { id: 'la',  label: 'Lá',  freq: 220.00, position: 2, partial: 'mid',  hint: '2ª posição da vara · Registro médio' },
      { id: 'si',  label: 'Si',  freq: 246.94, position: 4, partial: 'high', hint: '4ª posição da vara · Registro agudo (Si♮)' }
    ]
  };

  /* --- MADEIRAS (chaves/orifícios interativos) --- */
  var WOODWIND_SPECS = {
    flauta: {
      title: 'Flauta Transversal (Sistema Boehm)',
      subtitle: 'Feche as chaves (Mão Esquerda e Direita) e clique em Soprar.',
      bodyTheme: 'silver',
      keys: [
        { id: 'T',  label: 'Pol',  hand: 'L', kind: 'thumb', title: 'Polegar Esquerdo (Si♮)' },
        { id: 'L1', label: 'E1',   hand: 'L', kind: 'main',  title: 'Indicador Esquerdo' },
        { id: 'L2', label: 'E2',   hand: 'L', kind: 'main',  title: 'Médio Esquerdo' },
        { id: 'L3', label: 'E3',   hand: 'L', kind: 'main',  title: 'Anelar Esquerdo' },
        { id: 'R1', label: 'D1',   hand: 'R', kind: 'main',  title: 'Indicador Direito' },
        { id: 'R2', label: 'D2',   hand: 'R', kind: 'main',  title: 'Médio Direito' },
        { id: 'R3', label: 'D3',   hand: 'R', kind: 'main',  title: 'Anelar Direito' },
        { id: 'Rp', label: 'D4',   hand: 'R', kind: 'pinky', title: 'Mindinho Direito (Mi♭ / Pé de Dó)' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 261.63, keys: ['T', 'L1', 'L2', 'L3', 'R1', 'R2', 'R3', 'Rp'], hint: 'Pol + E1·E2·E3 + D1·D2·D3 + Pé Dó (D4)' },
        { id: 're',  label: 'Ré',  freq: 293.66, keys: ['T', 'L1', 'L2', 'L3', 'R1', 'R2', 'R3'],       hint: 'Pol + E1·E2·E3 + D1·D2·D3 (sem D4)' },
        { id: 'mi',  label: 'Mi',  freq: 329.63, keys: ['T', 'L1', 'L2', 'L3', 'R1', 'R2', 'Rp'],       hint: 'Pol + E1·E2·E3 + D1·D2 + chave Mi♭ (D4)' },
        { id: 'fa',  label: 'Fá',  freq: 349.23, keys: ['T', 'L1', 'L2', 'L3', 'R1', 'Rp'],             hint: 'Pol + E1·E2·E3 + D1 + chave Mi♭ (D4)' },
        { id: 'sol', label: 'Sol', freq: 392.00, keys: ['T', 'L1', 'L2', 'L3', 'Rp'],                   hint: 'Pol + E1·E2·E3 + chave Mi♭ (D4)' },
        { id: 'la',  label: 'Lá',  freq: 440.00, keys: ['T', 'L1', 'L2', 'Rp'],                         hint: 'Pol + E1·E2 + chave Mi♭ (D4)' },
        { id: 'si',  label: 'Si',  freq: 493.88, keys: ['T', 'L1', 'Rp'],                               hint: 'Pol + E1 + chave Mi♭ (D4)' }
      ]
    },
    clarinete: {
      title: 'Clarinete (Si♭ · Sistema Boehm)',
      subtitle: 'Dedilhado real do registro base (Chalumeau / Garganta) — Dó4 a Si4.',
      bodyTheme: 'ebony',
      keys: [
        { id: 'R',  label: 'Reg',  hand: 'L', kind: 'side',  title: 'Chave de Registro (12ª)' },
        { id: 'T',  label: 'Pol',  hand: 'L', kind: 'thumb', title: 'Polegar Esquerdo (orifício traseiro)' },
        { id: 'A',  label: 'Ch A', hand: 'L', kind: 'side',  title: 'Chave de Lá (indicador esquerdo)' },
        { id: 'L1', label: 'E1',   hand: 'L', kind: 'main',  title: 'Indicador Esquerdo' },
        { id: 'L2', label: 'E2',   hand: 'L', kind: 'main',  title: 'Médio Esquerdo' },
        { id: 'L3', label: 'E3',   hand: 'L', kind: 'main',  title: 'Anelar Esquerdo' },
        { id: 'R1', label: 'D1',   hand: 'R', kind: 'main',  title: 'Indicador Direito' },
        { id: 'R2', label: 'D2',   hand: 'R', kind: 'main',  title: 'Médio Direito' },
        { id: 'R3', label: 'D3',   hand: 'R', kind: 'main',  title: 'Anelar Direito' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 261.63, keys: ['T', 'L1', 'L2', 'L3'],                               hint: 'Polegar + E1·E2·E3' },
        { id: 're',  label: 'Ré',  freq: 293.66, keys: ['T', 'L1', 'L2'],                                     hint: 'Polegar + E1·E2' },
        { id: 'mi',  label: 'Mi',  freq: 329.63, keys: ['T', 'L1'],                                           hint: 'Polegar + E1' },
        { id: 'fa',  label: 'Fá',  freq: 349.23, keys: ['T'],                                                 hint: 'Apenas Polegar traseiro' },
        { id: 'sol', label: 'Sol', freq: 392.00, keys: [],                                                    hint: 'Sol solto (todos os orifícios abertos)' },
        { id: 'la',  label: 'Lá',  freq: 440.00, keys: ['A'],                                                 hint: 'Chave de Lá (indicador esquerdo)' },
        { id: 'si',  label: 'Si',  freq: 493.88, keys: ['R', 'T', 'L1', 'L2', 'L3', 'R1', 'R2', 'R3'],        hint: 'Registro + Pol + E1·E2·E3 + D1·D2·D3 (Clarion)' }
      ]
    },
    saxofone: {
      title: 'Saxofone Alto (Mi♭ · Sistema Boehm)',
      subtitle: 'Feche as madrepérolas da Mão Esquerda e Direita e sopre.',
      bodyTheme: 'brass',
      keys: [
        { id: 'L1', label: 'E1',   hand: 'L', kind: 'main',  title: 'Indicador Esquerdo' },
        { id: 'L2', label: 'E2',   hand: 'L', kind: 'main',  title: 'Médio Esquerdo' },
        { id: 'L3', label: 'E3',   hand: 'L', kind: 'main',  title: 'Anelar Esquerdo' },
        { id: 'R1', label: 'D1',   hand: 'R', kind: 'main',  title: 'Indicador Direito' },
        { id: 'R2', label: 'D2',   hand: 'R', kind: 'main',  title: 'Médio Direito' },
        { id: 'R3', label: 'D3',   hand: 'R', kind: 'main',  title: 'Anelar Direito' },
        { id: 'Rp', label: 'Ch C', hand: 'R', kind: 'pinky', title: 'Mindinho Direito (chave Dó grave)' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 261.63, keys: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3', 'Rp'], hint: 'E1·E2·E3 + D1·D2·D3 + chave Dó (D4)' },
        { id: 're',  label: 'Ré',  freq: 293.66, keys: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'],       hint: 'E1·E2·E3 + D1·D2·D3' },
        { id: 'mi',  label: 'Mi',  freq: 329.63, keys: ['L1', 'L2', 'L3', 'R1', 'R2'],             hint: 'E1·E2·E3 + D1·D2' },
        { id: 'fa',  label: 'Fá',  freq: 349.23, keys: ['L1', 'L2', 'L3', 'R1'],                   hint: 'E1·E2·E3 + D1' },
        { id: 'sol', label: 'Sol', freq: 392.00, keys: ['L1', 'L2', 'L3'],                         hint: 'E1·E2·E3' },
        { id: 'la',  label: 'Lá',  freq: 440.00, keys: ['L1', 'L2'],                               hint: 'E1·E2' },
        { id: 'si',  label: 'Si',  freq: 493.88, keys: ['L1'],                                     hint: 'Apenas E1' }
      ]
    },
    oboe: {
      title: 'Oboé (Sistema Conservatório)',
      subtitle: 'Feche as chaves do Oboé (incluindo o Fá de forquilha / chave Fá).',
      bodyTheme: 'ebony',
      keys: [
        { id: 'L1', label: 'E1',   hand: 'L', kind: 'main',  title: 'Indicador Esquerdo' },
        { id: 'L2', label: 'E2',   hand: 'L', kind: 'main',  title: 'Médio Esquerdo' },
        { id: 'L3', label: 'E3',   hand: 'L', kind: 'main',  title: 'Anelar Esquerdo' },
        { id: 'R1', label: 'D1',   hand: 'R', kind: 'main',  title: 'Indicador Direito' },
        { id: 'R2', label: 'D2',   hand: 'R', kind: 'main',  title: 'Médio Direito' },
        { id: 'R3', label: 'D3',   hand: 'R', kind: 'main',  title: 'Anelar Direito' },
        { id: 'Rp', label: 'Ch C', hand: 'R', kind: 'pinky', title: 'Mindinho Direito (Dó grave)' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 261.63, keys: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3', 'Rp'], hint: 'E1·E2·E3 + D1·D2·D3 + chave Dó grave' },
        { id: 're',  label: 'Ré',  freq: 293.66, keys: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'],       hint: 'E1·E2·E3 + D1·D2·D3' },
        { id: 'mi',  label: 'Mi',  freq: 329.63, keys: ['L1', 'L2', 'L3', 'R1', 'R2'],             hint: 'E1·E2·E3 + D1·D2' },
        { id: 'fa',  label: 'Fá',  freq: 349.23, keys: ['L1', 'L2', 'L3', 'R1', 'R3'],             hint: 'E1·E2·E3 + D1 + D3 (Fá de forquilha)' },
        { id: 'sol', label: 'Sol', freq: 392.00, keys: ['L1', 'L2', 'L3'],                         hint: 'E1·E2·E3' },
        { id: 'la',  label: 'Lá',  freq: 440.00, keys: ['L1', 'L2'],                               hint: 'E1·E2' },
        { id: 'si',  label: 'Si',  freq: 493.88, keys: ['L1'],                                     hint: 'Apenas E1' }
      ]
    },
    fagote: {
      title: 'Fagote (Sistema Alemão / Heckel)',
      subtitle: 'Dedilhado base em Clave de Fá (Dó3 a Si3 — Polegar + Mão Esquerda/Direita).',
      bodyTheme: 'rosewood',
      keys: [
        { id: 'T',  label: 'Pol',  hand: 'L', kind: 'thumb', title: 'Chave de Sussurro (Polegar Esquerdo)' },
        { id: 'L1', label: 'E1',   hand: 'L', kind: 'main',  title: 'Indicador Esquerdo' },
        { id: 'L2', label: 'E2',   hand: 'L', kind: 'main',  title: 'Médio Esquerdo' },
        { id: 'L3', label: 'E3',   hand: 'L', kind: 'main',  title: 'Anelar Esquerdo' },
        { id: 'R1', label: 'D1',   hand: 'R', kind: 'main',  title: 'Indicador Direito' },
        { id: 'R2', label: 'D2',   hand: 'R', kind: 'main',  title: 'Médio Direito' },
        { id: 'R3', label: 'D3',   hand: 'R', kind: 'main',  title: 'Anelar Direito' }
      ],
      notes: [
        { id: 'do',  label: 'Dó',  freq: 130.81, keys: ['T', 'L1', 'L2', 'L3'],                   hint: 'Sussurro (Pol) + E1·E2·E3' },
        { id: 're',  label: 'Ré',  freq: 146.83, keys: ['T', 'L1', 'L2'],                         hint: 'Sussurro (Pol) + E1·E2' },
        { id: 'mi',  label: 'Mi',  freq: 164.81, keys: ['T', 'L1'],                               hint: 'Sussurro (Pol) + E1' },
        { id: 'fa',  label: 'Fá',  freq: 174.61, keys: ['T'],                                     hint: 'Apenas chave de Sussurro (Pol)' },
        { id: 'sol', label: 'Sol', freq: 196.00, keys: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'],      hint: 'E1 (meio-furo)·E2·E3 + D1·D2·D3' },
        { id: 'la',  label: 'Lá',  freq: 220.00, keys: ['L1', 'L2', 'L3', 'R1', 'R2'],            hint: 'E1·E2·E3 + D1·D2' },
        { id: 'si',  label: 'Si',  freq: 246.94, keys: ['L1', 'L2', 'L3', 'R1'],                  hint: 'E1·E2·E3 + D1' }
      ]
    }
  };

  /* --- ÓRGÃO ELETRÔNICO CCB (Teclado 1 oitava completa) --- */
  var ORGAN_KEYS = [
    { id: 'do',   label: 'Dó',  finger: '1', freq: 261.63, black: false },
    { id: 'do#',  label: 'Dó♯', finger: '2', freq: 277.18, black: true, afterWhite: 0 },
    { id: 're',   label: 'Ré',  finger: '2', freq: 293.66, black: false },
    { id: 're#',  label: 'Mi♭', finger: '3', freq: 311.13, black: true, afterWhite: 1 },
    { id: 'mi',   label: 'Mi',  finger: '3', freq: 329.63, black: false },
    { id: 'fa',   label: 'Fá',  finger: '1', freq: 349.23, black: false },
    { id: 'fa#',  label: 'Fá♯', finger: '2', freq: 369.99, black: true, afterWhite: 3 },
    { id: 'sol',  label: 'Sol', finger: '2', freq: 392.00, black: false },
    { id: 'sol#', label: 'Lá♭', finger: '3', freq: 415.30, black: true, afterWhite: 4 },
    { id: 'la',   label: 'Lá',  finger: '3', freq: 440.00, black: false },
    { id: 'la#',  label: 'Si♭', finger: '4', freq: 466.16, black: true, afterWhite: 5 },
    { id: 'si',   label: 'Si',  finger: '4', freq: 493.88, black: false }
  ];

  /* --- DEDILHADO REAL DE VIOLONCELO (1ª posição: dedos 0, 1, 2, 3, 4 conforme a corda) --- */
  var CELLO_FINGER_LABELS = {
    do:  ['0 (Solta)', '1º (Ré)',  '3º (Mi)',  '4º (Fá)',  '4º ext (Sol)'],
    sol: ['0 (Solta)', '1º (Lá)',  '3º (Si)',  '4º (Dó)',  '4º ext (Ré)'],
    re:  ['0 (Solta)', '1º (Mi)',  '2º (Fá)',  '4º (Sol)', '4º ext (Lá)'],
    la:  ['0 (Solta)', '1º (Si)',  '2º (Dó)',  '4º (Ré)',  '4º ext (Mi)']
  };

  /* Estado interno do instrumento digital atual */
  var state = {
    instrumentId: 'violino',
    mode: 'learn',                 // 'learn' | 'challenge'
    challengeSubMode: 'fingering', // 'fingering' (Dedilhado Livre) | 'ear' (Desafio de Ouvido)
    stringsViewMode: 'chromatic',  // 'chromatic' (♭·♮·♯) | 'natural' (só naturais)
    stringsAccidental: 'flat',     // 'flat' (♭) | 'sharp' (♯)
    activeValves: {},              // { 1: bool, 2: bool, 3: bool }
    activePartial: 'low',
    slidePosition: 1,              // 1..7 (trombone)
    activeKeys: {},                // { T: bool, L1: bool, ... }
    hintNoteId: null,
    callbacks: null
  };

  /* Mapa cromático de 12 semitons (MIDI % 12) */
  var CHROMA_META = [
    { id: 'do',   natural: true,  flat: 'Dó',  sharp: 'Dó'  }, // 0
    { id: 'do#',  natural: false, flat: 'Ré♭', sharp: 'Dó♯' }, // 1
    { id: 're',   natural: true,  flat: 'Ré',  sharp: 'Ré'  }, // 2
    { id: 're#',  natural: false, flat: 'Mi♭', sharp: 'Ré♯' }, // 3
    { id: 'mi',   natural: true,  flat: 'Mi',  sharp: 'Mi'  }, // 4
    { id: 'fa',   natural: true,  flat: 'Fá',  sharp: 'Fá'  }, // 5
    { id: 'fa#',  natural: false, flat: 'Sol♭',sharp: 'Fá♯' }, // 6
    { id: 'sol',  natural: true,  flat: 'Sol', sharp: 'Sol' }, // 7
    { id: 'sol#', natural: false, flat: 'Lá♭', sharp: 'Sol♯'}, // 8
    { id: 'la',   natural: true,  flat: 'Lá',  sharp: 'Lá'  }, // 9
    { id: 'la#',  natural: false, flat: 'Si♭', sharp: 'Lá♯' }, // 10
    { id: 'si',   natural: true,  flat: 'Si',  sharp: 'Si'  }  // 11
  ];

  /* Cordas soltas (MIDI base) e definição de dedos por semitom (1ª posição real) */
  var STRING_INSTRUMENT_CONFIG = {
    violino: {
      openStrings: [
        { key: 'sol', midi: 55, freq: 196.00 }, // G3
        { key: 're',  midi: 62, freq: 293.66 }, // D4
        { key: 'la',  midi: 69, freq: 440.00 }, // A4
        { key: 'mi',  midi: 76, freq: 659.25 }  // E5
      ],
      /* 8 semitons da 1ª posição (da esquerda 4º dedo = 7 até a direita Solta = 0) */
      semitones: [
        { st: 7, colTitle: '4º',   fingerTag: '4º',   fingerInfo: '4º dedo',       isTape: true  },
        { st: 6, colTitle: '3º/4º',fingerTag: '3º/4º',fingerInfo: '3º alto ou 4º baixo', isTape: false },
        { st: 5, colTitle: '3º',   fingerTag: '3º',   fingerInfo: '3º dedo',       isTape: true  },
        { st: 4, colTitle: '2º♯',  fingerTag: '2º',   fingerInfo: '2º dedo alto',  isTape: true  },
        { st: 3, colTitle: '2º♭',  fingerTag: '2º♭',  fingerInfo: '2º dedo baixo', isTape: false },
        { st: 2, colTitle: '1º',   fingerTag: '1º',   fingerInfo: '1º dedo',       isTape: true  },
        { st: 1, colTitle: '1º♭',  fingerTag: '1º♭',  fingerInfo: '1º dedo baixo', isTape: false },
        { st: 0, colTitle: 'Solta',fingerTag: 'Solta',fingerInfo: 'corda solta',   isNut: true   }
      ]
    },
    viola: {
      openStrings: [
        { key: 'do',  midi: 48, freq: 130.81 }, // C3
        { key: 'sol', midi: 55, freq: 196.00 }, // G3
        { key: 're',  midi: 62, freq: 293.66 }, // D4
        { key: 'la',  midi: 69, freq: 440.00 }  // A4
      ],
      semitones: [
        { st: 7, colTitle: '4º',   fingerTag: '4º',   fingerInfo: '4º dedo',       isTape: true  },
        { st: 6, colTitle: '3º/4º',fingerTag: '3º/4º',fingerInfo: '3º alto ou 4º baixo', isTape: false },
        { st: 5, colTitle: '3º',   fingerTag: '3º',   fingerInfo: '3º dedo',       isTape: true  },
        { st: 4, colTitle: '2º♯',  fingerTag: '2º',   fingerInfo: '2º dedo alto',  isTape: true  },
        { st: 3, colTitle: '2º♭',  fingerTag: '2º♭',  fingerInfo: '2º dedo baixo', isTape: false },
        { st: 2, colTitle: '1º',   fingerTag: '1º',   fingerInfo: '1º dedo',       isTape: true  },
        { st: 1, colTitle: '1º♭',  fingerTag: '1º♭',  fingerInfo: '1º dedo baixo', isTape: false },
        { st: 0, colTitle: 'Solta',fingerTag: 'Solta',fingerInfo: 'corda solta',   isNut: true   }
      ]
    },
    violoncelo: {
      openStrings: [
        { key: 'do',  midi: 36, freq: 65.41  }, // C2
        { key: 'sol', midi: 43, freq: 98.00  }, // G2
        { key: 're',  midi: 50, freq: 146.83 }, // D3
        { key: 'la',  midi: 57, freq: 220.00 }  // A3
      ],
      /* 1ª posição real do violoncelo (1 dedo por semitom + extensão) */
      semitones: [
        { st: 5, colTitle: '4º',   fingerTag: '4º',   fingerInfo: '4º dedo',       isTape: true  },
        { st: 4, colTitle: '3º',   fingerTag: '3º',   fingerInfo: '3º dedo',       isTape: true  },
        { st: 3, colTitle: '2º',   fingerTag: '2º',   fingerInfo: '2º dedo',       isTape: true  },
        { st: 2, colTitle: '1º',   fingerTag: '1º',   fingerInfo: '1º dedo',       isTape: true  },
        { st: 1, colTitle: '1º♭',  fingerTag: '1º♭',  fingerInfo: '1º recuado',    isTape: false },
        { st: 0, colTitle: 'Solta',fingerTag: 'Solta',fingerInfo: 'corda solta',   isNut: true   }
      ]
    }
  };

  function getSpecType(inst) {
    if (!inst) return 'strings';
    if (inst.tipo === 'corda') return 'strings';
    if (BRASS_VALVE_SPECS[inst.id]) return 'brass-valves';
    if (inst.id === 'trombone') return 'trombone';
    if (WOODWIND_SPECS[inst.id]) return 'woodwind';
    if (inst.id === 'orgao') return 'organ';
    return 'voice';
  }

  function arraysEqualSorted(a, b) {
    var sa = a.slice().sort().join(',');
    var sb = b.slice().sort().join(',');
    return sa === sb;
  }

  function getSelectedValvesArray() {
    var arr = [];
    if (state.activeValves[1]) arr.push(1);
    if (state.activeValves[2]) arr.push(2);
    if (state.activeValves[3]) arr.push(3);
    return arr;
  }

  function getSelectedKeysArray() {
    var arr = [];
    Object.keys(state.activeKeys).forEach(function (k) {
      if (state.activeKeys[k]) arr.push(k);
    });
    return arr;
  }

  function resolveCurrentDigitalNote(inst) {
    var type = getSpecType(inst);
    if (type === 'brass-valves') {
      var spec = BRASS_VALVE_SPECS[inst.id];
      var sel = getSelectedValvesArray();
      var match = spec.notes.find(function (n) {
        return n.partial === state.activePartial && arraysEqualSorted(n.valves, sel);
      });
      return match || null;
    }
    if (type === 'trombone') {
      var tMatch = TROMBONE_SPEC.notes.find(function (n) {
        return n.partial === state.activePartial && n.position === state.slidePosition;
      });
      return tMatch || null;
    }
    if (type === 'woodwind') {
      var wSpec = WOODWIND_SPECS[inst.id];
      var wSel = getSelectedKeysArray();
      var wMatch = wSpec.notes.find(function (n) {
        return arraysEqualSorted(n.keys, wSel);
      });
      return wMatch || null;
    }
    return null;
  }

  function getFingeringHintForNote(inst, noteId) {
    if (!inst || !noteId) return '';
    var type = getSpecType(inst);
    if (type === 'brass-valves') {
      var b = BRASS_VALVE_SPECS[inst.id].notes.find(function (n) { return n.id === noteId; });
      return b ? b.hint : '';
    }
    if (type === 'trombone') {
      var t = TROMBONE_SPEC.notes.find(function (n) { return n.id === noteId; });
      return t ? t.hint : '';
    }
    if (type === 'woodwind') {
      var w = WOODWIND_SPECS[inst.id].notes.find(function (n) { return n.id === noteId; });
      return w ? w.hint : '';
    }
    if (type === 'organ') {
      var o = ORGAN_KEYS.find(function (n) { return n.id === noteId; });
      return o ? ('Tecla ' + o.label + ' (Dedo ' + o.finger + ')') : '';
    }
    return '';
  }

  /* Aplica o dedilhado de uma nota nos controles visuais (usado em Aprender Notas ou Dica) */
  function applyFingeringToState(inst, noteId) {
    var type = getSpecType(inst);
    state.activeValves = {};
    state.activeKeys = {};
    if (type === 'brass-valves') {
      var b = BRASS_VALVE_SPECS[inst.id].notes.find(function (n) { return n.id === noteId; });
      if (b) {
        state.activePartial = b.partial;
        b.valves.forEach(function (v) { state.activeValves[v] = true; });
      }
    } else if (type === 'trombone') {
      var t = TROMBONE_SPEC.notes.find(function (n) { return n.id === noteId; });
      if (t) {
        state.activePartial = t.partial;
        state.slidePosition = t.position;
      }
    } else if (type === 'woodwind') {
      var w = WOODWIND_SPECS[inst.id].notes.find(function (n) { return n.id === noteId; });
      if (w) {
        w.keys.forEach(function (k) { state.activeKeys[k] = true; });
      }
    }
  }

  /* =========================================================================
   * RENDERIZAÇÃO DA BARRA DO DESAFIO (TOPO DO CARD)
   * ========================================================================= */
  function ensureChallengeHeader(board) {
    var section = board.parentElement;
    if (!section) return null;
    var header = document.getElementById('digitalChallengeBar');
    if (!header) {
      header = document.createElement('div');
      header.id = 'digitalChallengeBar';
      header.className = 'digital-challenge-bar hidden';
      section.insertBefore(header, board);
    }
    return header;
  }

  function isFreePlayingMode() {
    return state.mode !== 'challenge' || state.challengeSubMode === 'fingering';
  }

  function renderChallengeHeader(board, inst, mode, target) {
    var header = ensureChallengeHeader(board);
    if (!header) return;
    if (mode !== 'challenge') {
      header.classList.add('hidden');
      header.innerHTML = '';
      return;
    }
    header.classList.remove('hidden');
    var isFree = state.challengeSubMode === 'fingering';

    if (isFree) {
      header.innerHTML =
        '<div class="dcb-top">' +
          '<div class="dcb-mode-pills" role="group" aria-label="Tipo de prática">' +
            '<button type="button" class="dcb-pill active" data-submode="fingering">🎵 Dedilhado Livre</button>' +
            '<button type="button" class="dcb-pill" data-submode="ear">👂 Desafio de Ouvido</button>' +
          '</div>' +
          '<span class="dcb-free-badge">Prática livre</span>' +
        '</div>';
    } else {
      var targetSub = 'Modo Ouvido: escute e toque a nota no instrumento digital';
      header.innerHTML =
        '<div class="dcb-top">' +
          '<div class="dcb-mode-pills" role="group" aria-label="Tipo de prática">' +
            '<button type="button" class="dcb-pill" data-submode="fingering">🎵 Dedilhado Livre</button>' +
            '<button type="button" class="dcb-pill active" data-submode="ear">👂 Desafio de Ouvido</button>' +
          '</div>' +
          '<div class="dcb-actions">' +
            '<button type="button" class="dcb-action-btn" id="dcbReplayBtn" title="Ouvir nota novamente">🔊 Ouvir</button>' +
            '<button type="button" class="dcb-action-btn" id="dcbHintBtn" title="Mostrar dedilhado desta nota">💡 Dica</button>' +
          '</div>' +
        '</div>' +
        '<div class="dcb-target-card">' +
          '<div class="dcb-target-badge" id="dcbTargetBadge">?</div>' +
          '<div class="dcb-target-info">' +
            '<span class="dcb-target-label">Descubra a nota pelo ouvido:</span>' +
            '<strong class="dcb-target-sub" id="dcbTargetSub">' + targetSub + '</strong>' +
          '</div>' +
        '</div>';
    }

    header.querySelectorAll('.dcb-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sub = btn.dataset.submode;
        if (sub && sub !== state.challengeSubMode) {
          state.challengeSubMode = sub;
          if (state.callbacks && state.callbacks.onSubModeChange) {
            state.callbacks.onSubModeChange(sub);
          } else {
            renderChallengeHeader(board, inst, mode, target);
          }
        }
      });
    });

    var replayBtn = document.getElementById('dcbReplayBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        if (state.callbacks && state.callbacks.replayTarget) state.callbacks.replayTarget();
      });
    }

    var hintBtn = document.getElementById('dcbHintBtn');
    if (hintBtn) {
      hintBtn.addEventListener('click', function () {
        if (!target) return;
        showHintForTarget(board, inst, target);
      });
    }
  }

  function showHintForTarget(board, inst, target) {
    if (!target || !inst) return;
    var type = getSpecType(inst);
    if (type === 'strings') {
      if (state.callbacks && state.callbacks.highlightTarget) {
        state.callbacks.highlightTarget(target);
      }
      return;
    }
    if (type === 'organ' || type === 'voice') {
      board.querySelectorAll('.di-hint-glow').forEach(function (el) { el.classList.remove('di-hint-glow'); });
      var keyEl = board.querySelector('[data-note-id="' + target.id + '"]');
      if (keyEl) {
        keyEl.classList.add('di-hint-glow');
        setTimeout(function () { keyEl.classList.remove('di-hint-glow'); }, 2200);
      }
      return;
    }
    /* Metais e Madeiras: acende a dica nos controles e exibe o texto */
    applyFingeringToState(inst, target.id);
    syncControlsDom(board, inst);
    var hintText = getFingeringHintForNote(inst, target.id);
    var subEl = document.getElementById('dcbTargetSub');
    if (subEl && hintText) {
      subEl.textContent = '💡 Dica: ' + hintText;
    }
  }

  /* =========================================================================
   * RENDERIZADORES ESPECÍFICOS POR FAMÍLIA DE INSTRUMENTO
   * ========================================================================= */

  /* 1. ESPELHO REALISTA DE CORDAS (Violino, Viola, Violoncelo — 1ª posição cromática ♭·♮·♯) */
  function renderStringsPad(board, inst, getNoteNameFn) {
    board.className = 'violin-board di-strings-board di-strings-' + inst.id;
    board.removeAttribute('style');

    var cfg = STRING_INSTRUMENT_CONFIG[inst.id];
    var isChromatic = state.stringsViewMode === 'chromatic' && !!cfg;
    var preferFlat = state.stringsAccidental !== 'sharp';

    /* Barra de opções do braço (Cromático ♭·♮·♯ vs Só Naturais + Bemóis/Sustenidos) */
    if (cfg) {
      var toolbar = document.createElement('div');
      toolbar.className = 'di-strings-toolbar';
      toolbar.innerHTML =
        '<div class="di-st-group" role="group" aria-label="Posições no braço">' +
          '<button type="button" class="di-st-pill' + (isChromatic ? ' active' : '') + '" data-st-view="chromatic">♭ · ♮ · ♯ Completo</button>' +
          '<button type="button" class="di-st-pill' + (!isChromatic ? ' active' : '') + '" data-st-view="natural">Só Naturais</button>' +
        '</div>' +
        (isChromatic
          ? '<div class="di-st-group" role="group" aria-label="Grafia dos acidentes">' +
              '<button type="button" class="di-st-pill' + (preferFlat ? ' active' : '') + '" data-st-acc="flat">Bemóis (♭)</button>' +
              '<button type="button" class="di-st-pill' + (!preferFlat ? ' active' : '') + '" data-st-acc="sharp">Sustenidos (♯)</button>' +
            '</div>'
          : '');
      toolbar.querySelectorAll('[data-st-view]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.stringsViewMode = b.dataset.stView;
          renderStringsPad(board, inst, getNoteNameFn);
        });
      });
      toolbar.querySelectorAll('[data-st-acc]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.stringsAccidental = b.dataset.stAcc;
          renderStringsPad(board, inst, getNoteNameFn);
        });
      });
      var lockBtn = document.getElementById('btnGemScreenLock');
      if (lockBtn) {
        toolbar.appendChild(lockBtn);
      }
      board.innerHTML = '';
      board.appendChild(toolbar);
    }

    var wrap = document.createElement('div');
    wrap.className = 'di-ebony-neck' + (isChromatic ? ' is-chromatic' : '');

    if (isChromatic && cfg) {
      var cols = cfg.semitones;
      var colCount = cols.length;
      var gridCols = '48px repeat(' + colCount + ', minmax(46px, 1fr))';

      /* Cabeçalho com posições de dedos e fitas guias */
      var headerRow = document.createElement('div');
      headerRow.className = 'di-neck-header di-neck-header-chroma';
      headerRow.style.gridTemplateColumns = gridCols;
      headerRow.innerHTML = '<div class="di-neck-corner">Corda</div>';
      cols.forEach(function (c) {
        var colH = document.createElement('div');
        colH.className = 'di-neck-pos' + (c.isNut ? ' is-nut' : '') + (c.isTape ? ' is-tape' : '');
        colH.textContent = c.colTitle;
        colH.title = c.fingerInfo;
        headerRow.appendChild(colH);
      });
      wrap.appendChild(headerRow);

      /* Linhas: 4 cordas reais (Sol, Ré, Lá, Mi no violino; Dó, Sol, Ré, Lá na viola/cello) */
      cfg.openStrings.forEach(function (sObj, sIdx) {
        var row = document.createElement('div');
        row.className = 'di-string-row di-string-row-chroma di-string-gauge-' + sIdx;
        row.style.gridTemplateColumns = gridCols;

        var sLabel = document.createElement('div');
        sLabel.className = 'di-string-name';
        sLabel.textContent = getNoteNameFn(sObj.key);
        row.appendChild(sLabel);

        var wire = document.createElement('div');
        wire.className = 'di-string-wire';
        row.appendChild(wire);

        cols.forEach(function (c) {
          var midi = sObj.midi + c.st;
          var chroma = CHROMA_META[((midi % 12) + 12) % 12];
          var freq = sObj.freq * Math.pow(2, c.st / 12);
          var noteLabel = chroma.natural ? chroma.flat : (preferFlat ? chroma.flat : chroma.sharp);
          var isNatural = chroma.natural;

          /* Mapeia posição compatível (0..4) para o desafio de ouvido nas notas naturais */
          var compatPos = c.st === 0 ? 0 : (c.st <= 2 ? 1 : (c.st <= 4 ? 2 : (c.st <= 6 ? 3 : 4)));

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'finger-cell di-fret-btn di-fret-chroma' +
            (c.isNut ? ' pos-0 is-open-string' : (isNatural ? ' is-natural-note' : ' is-accidental-note')) +
            (c.isTape ? ' on-tape' : '') +
            ' ' + (inst.cordaClasses[sObj.key] || '');
          btn.dataset.noteId = chroma.id;
          btn.dataset.freq = freq.toFixed(2);
          btn.dataset.exactFreq = '1';
          btn.dataset.stringKey = sObj.key;
          btn.dataset.position = String(compatPos);
          btn.dataset.displayLabel = noteLabel;
          btn.dataset.fingerInfo = c.fingerInfo;

          btn.setAttribute('aria-label', 'Nota ' + noteLabel + ', corda ' + getNoteNameFn(sObj.key) + ', ' + c.fingerInfo);
          btn.innerHTML =
            '<span class="finger-note">' + noteLabel + '</span>' +
            '<span class="di-fret-finger">' + c.fingerTag + '</span>';
          row.appendChild(btn);
        });

        wrap.appendChild(row);
      });

      /* Legenda sutil na base do braço */
      var legend = document.createElement('div');
      legend.className = 'di-neck-legend';
      legend.innerHTML =
        '<span><i class="di-leg-dot is-nat"></i> Natural (♮)</span>' +
        '<span><i class="di-leg-dot is-acc"></i> Bemol / Sustenido (♭/♯)</span>' +
        '<span><i class="di-leg-dot is-open"></i> Corda Solta (0)</span>' +
        '<span><i class="di-leg-tape"></i> Fita guia (1º·2º·3º·4º)</span>';
      wrap.appendChild(legend);

      board.appendChild(wrap);
      return;
    }

    /* Modo simplificado: Só Naturais (4º à esquerda → Solta à direita) */
    var cordas = inst.cordas || [];
    var fingerboard = inst.fingerboard || [];
    var freqBoard = inst.freqBoard || [];
    var isCello = inst.id === 'violoncelo';

    var headerRowN = document.createElement('div');
    headerRowN.className = 'di-neck-header';
    headerRowN.innerHTML = '<div class="di-neck-corner">Corda</div>';
    var fingerTitles = isCello
      ? ['Solta (0)', '1º Dedo', '2º/3º Dedo', '4º Dedo', 'Ext.']
      : ['Solta (0)', '1º Dedo', '2º Dedo', '3º Dedo', '4º Dedo'];
    for (var pos = 4; pos >= 0; pos--) {
      var colHN = document.createElement('div');
      colHN.className = 'di-neck-pos' + (pos === 0 ? ' is-nut' : '');
      colHN.textContent = fingerTitles[pos];
      headerRowN.appendChild(colHN);
    }
    wrap.appendChild(headerRowN);

    for (var s = 0; s < cordas.length; s++) {
      var stringKey = cordas[s];
      var rowN = document.createElement('div');
      rowN.className = 'di-string-row di-string-gauge-' + s;

      var sLabelN = document.createElement('div');
      sLabelN.className = 'di-string-name';
      sLabelN.textContent = getNoteNameFn(stringKey);
      rowN.appendChild(sLabelN);

      var wireN = document.createElement('div');
      wireN.className = 'di-string-wire';
      rowN.appendChild(wireN);

      for (var p = 4; p >= 0; p--) {
        var noteId = fingerboard[p][s];
        var freqN = freqBoard[p] ? freqBoard[p][s] : undefined;
        var btnN = document.createElement('button');
        btnN.type = 'button';
        btnN.className = 'finger-cell di-fret-btn pos-' + p + ' ' + (inst.cordaClasses[stringKey] || '');
        btnN.dataset.noteId = noteId;
        if (freqN) btnN.dataset.freq = String(freqN);
        btnN.dataset.stringKey = stringKey;
        btnN.dataset.position = String(p);

        var noteText = getNoteNameFn(noteId);
        var fingerTag = p === 0 ? 'Solta' : (p + 'º');
        if (isCello && CELLO_FINGER_LABELS[stringKey] && CELLO_FINGER_LABELS[stringKey][p]) {
          fingerTag = CELLO_FINGER_LABELS[stringKey][p].split(' ')[0];
        }

        btnN.setAttribute('aria-label', 'Nota ' + noteText + ', corda ' + getNoteNameFn(stringKey) + ', dedo ' + fingerTag);
        btnN.innerHTML =
          '<span class="di-fret-dot"></span>' +
          '<span class="finger-note">' + noteText + '</span>' +
          '<span class="di-fret-finger">' + fingerTag + '</span>';
        rowN.appendChild(btnN);
      }
      wrap.appendChild(rowN);
    }

    board.appendChild(wrap);
  }

  /* 2. METAIS DE PISTÕES (Trompete, Trompa, Tuba) */
  function renderBrassValvesPad(board, inst) {
    var spec = BRASS_VALVE_SPECS[inst.id];
    board.className = 'violin-board di-digital-stage di-brass-stage';
    board.removeAttribute('style');

    var learnStripHtml = '';
    if (isFreePlayingMode()) {
      learnStripHtml =
        '<div class="di-ref-strip" aria-label="Escolher nota para ver dedilhado">' +
          '<span class="di-ref-label">Ver dedilhado:</span>' +
          spec.notes.map(function (n) {
            return '<button type="button" class="di-ref-chip" data-ref-note="' + n.id + '">' + n.label + '</button>';
          }).join('') +
        '</div>';
    }

    var partialsHtml = spec.partials.map(function (p) {
      return '<button type="button" class="di-partial-btn' + (state.activePartial === p.id ? ' active' : '') +
        '" data-partial="' + p.id + '">' + p.label + '</button>';
    }).join('');

    var valveLabel = inst.id === 'trompa' ? 'Rotor' : 'Pistão';

    board.innerHTML =
      learnStripHtml +
      '<div class="di-instrument-chassis di-chassis-' + inst.id + '">' +
        '<div class="di-partial-row">' +
          '<span class="di-row-caption">Registro / Embocadura:</span>' +
          '<div class="di-partial-group">' + partialsHtml + '</div>' +
        '</div>' +
        '<div class="di-valves-rack" role="group" aria-label="Pistões do instrumento">' +
          [1, 2, 3].map(function (v) {
            var pressed = !!state.activeValves[v];
            return (
              '<button type="button" class="di-valve-btn' + (pressed ? ' pressed' : '') + '" data-valve="' + v + '" aria-pressed="' + pressed + '">' +
                '<span class="di-valve-cap"></span>' +
                '<span class="di-valve-stem"></span>' +
                '<span class="di-valve-body"><span class="di-valve-num">' + v + '</span></span>' +
                '<span class="di-valve-name">' + valveLabel + ' ' + v + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
        '<div class="di-live-readout" id="diLiveReadout"></div>' +
        '<div class="di-blow-row">' +
          '<button type="button" class="di-clear-btn" id="diClearFingeringBtn">Soltar tudo (0)</button>' +
          '<button type="button" class="di-blow-btn" id="diBlowBtn">🌬️ Soprar / Tocar</button>' +
        '</div>' +
      '</div>';

    bindBrassValvesEvents(board, inst, spec);
    syncControlsDom(board, inst);
  }

  function bindBrassValvesEvents(board, inst, spec) {
    board.querySelectorAll('.di-valve-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = parseInt(btn.dataset.valve, 10);
        state.activeValves[v] = !state.activeValves[v];
        syncControlsDom(board, inst);
      });
    });

    board.querySelectorAll('.di-partial-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activePartial = btn.dataset.partial;
        syncControlsDom(board, inst);
      });
    });

    var clearBtn = board.querySelector('#diClearFingeringBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.activeValves = {};
        syncControlsDom(board, inst);
      });
    }

    var blowBtn = board.querySelector('#diBlowBtn');
    if (blowBtn) {
      blowBtn.addEventListener('click', function () {
        triggerBlow(board, inst, blowBtn);
      });
    }

    board.querySelectorAll('.di-ref-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var nid = chip.dataset.refNote;
        applyFingeringToState(inst, nid);
        syncControlsDom(board, inst);
        var found = spec.notes.find(function (n) { return n.id === nid; });
        if (found && state.callbacks && state.callbacks.playNote) {
          state.callbacks.playNote(found.id, found.freq, null, null, false);
        }
      });
    });
  }

  /* 3. TROMBONE DE VARA (1ª a 7ª Posição) */
  function renderTrombonePad(board, inst) {
    var spec = TROMBONE_SPEC;
    board.className = 'violin-board di-digital-stage di-trombone-stage';
    board.removeAttribute('style');

    var learnStripHtml = '';
    if (isFreePlayingMode()) {
      learnStripHtml =
        '<div class="di-ref-strip" aria-label="Escolher nota para ver posição da vara">' +
          '<span class="di-ref-label">Ver posição:</span>' +
          spec.notes.map(function (n) {
            return '<button type="button" class="di-ref-chip" data-ref-note="' + n.id + '">' + n.label + '</button>';
          }).join('') +
        '</div>';
    }

    var partialsHtml = spec.partials.map(function (p) {
      return '<button type="button" class="di-partial-btn' + (state.activePartial === p.id ? ' active' : '') +
        '" data-partial="' + p.id + '">' + p.label + '</button>';
    }).join('');

    var posButtonsHtml = [1, 2, 3, 4, 5, 6, 7].map(function (p) {
      return '<button type="button" class="di-slide-pos-btn' + (state.slidePosition === p ? ' active' : '') +
        '" data-slide-pos="' + p + '">' + p + 'ª</button>';
    }).join('');

    board.innerHTML =
      learnStripHtml +
      '<div class="di-instrument-chassis di-chassis-trombone">' +
        '<div class="di-partial-row">' +
          '<span class="di-row-caption">Registro / Embocadura:</span>' +
          '<div class="di-partial-group">' + partialsHtml + '</div>' +
        '</div>' +
        '<div class="di-trombone-visual">' +
          '<div class="di-slide-rail">' +
            '<div class="di-slide-tube-fixed"></div>' +
            '<div class="di-slide-tube-moving" id="diTromboneTube"></div>' +
          '</div>' +
          '<input type="range" min="1" max="7" step="1" value="' + state.slidePosition + '" id="diTromboneSlider" class="di-slide-range" aria-label="Posição da vara do trombone">' +
          '<div class="di-slide-positions">' + posButtonsHtml + '</div>' +
        '</div>' +
        '<div class="di-live-readout" id="diLiveReadout"></div>' +
        '<div class="di-blow-row">' +
          '<button type="button" class="di-clear-btn" id="diResetSlideBtn">1ª Posição</button>' +
          '<button type="button" class="di-blow-btn" id="diBlowBtn">🌬️ Soprar / Tocar</button>' +
        '</div>' +
      '</div>';

    var slider = board.querySelector('#diTromboneSlider');
    if (slider) {
      slider.addEventListener('input', function () {
        state.slidePosition = parseInt(slider.value, 10) || 1;
        syncControlsDom(board, inst);
      });
    }

    board.querySelectorAll('.di-slide-pos-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.slidePosition = parseInt(btn.dataset.slidePos, 10) || 1;
        syncControlsDom(board, inst);
      });
    });

    board.querySelectorAll('.di-partial-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activePartial = btn.dataset.partial;
        syncControlsDom(board, inst);
      });
    });

    var resetBtn = board.querySelector('#diResetSlideBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.slidePosition = 1;
        syncControlsDom(board, inst);
      });
    }

    var blowBtn = board.querySelector('#diBlowBtn');
    if (blowBtn) {
      blowBtn.addEventListener('click', function () {
        triggerBlow(board, inst, blowBtn);
      });
    }

    board.querySelectorAll('.di-ref-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var nid = chip.dataset.refNote;
        applyFingeringToState(inst, nid);
        syncControlsDom(board, inst);
        var found = spec.notes.find(function (n) { return n.id === nid; });
        if (found && state.callbacks && state.callbacks.playNote) {
          state.callbacks.playNote(found.id, found.freq, null, null, false);
        }
      });
    });

    syncControlsDom(board, inst);
  }

  /* 4. MADEIRAS (Flauta Transversal, Clarinete, Saxofone, Oboé, Fagote) */
  function renderWoodwindPad(board, inst) {
    var spec = WOODWIND_SPECS[inst.id];
    board.className = 'violin-board di-digital-stage di-woodwind-stage';
    board.removeAttribute('style');

    var learnStripHtml = '';
    if (isFreePlayingMode()) {
      learnStripHtml =
        '<div class="di-ref-strip" aria-label="Escolher nota para ver dedilhado">' +
          '<span class="di-ref-label">Ver dedilhado:</span>' +
          spec.notes.map(function (n) {
            return '<button type="button" class="di-ref-chip" data-ref-note="' + n.id + '">' + n.label + '</button>';
          }).join('') +
        '</div>';
    }

    var leftKeys = spec.keys.filter(function (k) { return k.hand === 'L'; });
    var rightKeys = spec.keys.filter(function (k) { return k.hand === 'R'; });

    function renderKeyGroup(keys, handTitle) {
      return (
        '<div class="di-ww-hand">' +
          '<span class="di-ww-hand-label">' + handTitle + '</span>' +
          '<div class="di-ww-keys-row">' +
            keys.map(function (k) {
              var active = !!state.activeKeys[k.id];
              return (
                '<button type="button" class="di-ww-key di-ww-kind-' + k.kind + (active ? ' closed' : '') +
                  '" data-ww-key="' + k.id + '" title="' + k.title + '" aria-pressed="' + active + '">' +
                  '<span class="di-ww-hole"></span>' +
                  '<span class="di-ww-klabel">' + k.label + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    board.innerHTML =
      learnStripHtml +
      '<div class="di-instrument-chassis di-ww-body-' + spec.bodyTheme + '">' +
        '<div class="di-ww-tube">' +
          renderKeyGroup(leftKeys, 'Mão Esquerda') +
          '<div class="di-ww-joint" aria-hidden="true"></div>' +
          renderKeyGroup(rightKeys, 'Mão Direita') +
        '</div>' +
        '<div class="di-live-readout" id="diLiveReadout"></div>' +
        '<div class="di-blow-row">' +
          '<button type="button" class="di-clear-btn" id="diClearFingeringBtn">Abrir chaves</button>' +
          '<button type="button" class="di-blow-btn" id="diBlowBtn">🌬️ Soprar / Tocar</button>' +
        '</div>' +
      '</div>';

    board.querySelectorAll('.di-ww-key').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kid = btn.dataset.wwKey;
        state.activeKeys[kid] = !state.activeKeys[kid];
        syncControlsDom(board, inst);
      });
    });

    var clearBtn = board.querySelector('#diClearFingeringBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.activeKeys = {};
        syncControlsDom(board, inst);
      });
    }

    var blowBtn = board.querySelector('#diBlowBtn');
    if (blowBtn) {
      blowBtn.addEventListener('click', function () {
        triggerBlow(board, inst, blowBtn);
      });
    }

    board.querySelectorAll('.di-ref-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var nid = chip.dataset.refNote;
        applyFingeringToState(inst, nid);
        syncControlsDom(board, inst);
        var found = spec.notes.find(function (n) { return n.id === nid; });
        if (found && state.callbacks && state.callbacks.playNote) {
          state.callbacks.playNote(found.id, found.freq, null, null, false);
        }
      });
    });

    syncControlsDom(board, inst);
  }

  /* 5. ÓRGÃO ELETRÔNICO CCB (Teclado realista brancas + pretas) */
  function renderOrganPad(board, inst, getNoteNameFn) {
    board.className = 'violin-board di-digital-stage di-organ-stage';
    board.removeAttribute('style');

    var whites = ORGAN_KEYS.filter(function (k) { return !k.black; });
    var blacks = ORGAN_KEYS.filter(function (k) { return k.black; });

    var chassis = document.createElement('div');
    chassis.className = 'di-organ-chassis';

    var kb = document.createElement('div');
    kb.className = 'di-organ-keyboard';

    var whiteRow = document.createElement('div');
    whiteRow.className = 'di-organ-whites';

    whites.forEach(function (k) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'finger-cell di-organ-white';
      btn.dataset.noteId = k.id;
      btn.dataset.freq = String(k.freq);
      var lbl = getNoteNameFn ? getNoteNameFn(k.id) : k.label;
      btn.setAttribute('aria-label', 'Tecla ' + lbl + ', dedo ' + k.finger);
      btn.innerHTML =
        '<span class="di-organ-finger">' + k.finger + '</span>' +
        '<span class="finger-note di-organ-label">' + lbl + '</span>';
      whiteRow.appendChild(btn);
    });
    kb.appendChild(whiteRow);

    /* Teclas pretas posicionadas sobre as junções das brancas */
    var blackLayer = document.createElement('div');
    blackLayer.className = 'di-organ-blacks';
    var whitePct = 100 / whites.length;
    blacks.forEach(function (k) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'di-organ-black';
      btn.dataset.noteId = k.id;
      btn.dataset.freq = String(k.freq);
      btn.style.left = ((k.afterWhite + 1) * whitePct) + '%';
      btn.setAttribute('aria-label', 'Tecla ' + k.label);
      btn.innerHTML = '<span>' + k.label + '</span>';
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        btn.classList.add('playing');
        if (state.callbacks && state.callbacks.playNote) {
          state.callbacks.playNote(k.id, k.freq, null, null, false);
        }
      });
      btn.addEventListener('pointerup', function () { btn.classList.remove('playing'); });
      btn.addEventListener('pointerleave', function () { btn.classList.remove('playing'); });
      blackLayer.appendChild(btn);
    });
    kb.appendChild(blackLayer);

    chassis.appendChild(kb);
    board.appendChild(chassis);
  }

  /* 6. VOZ / SOLFEJO (Pads vocais) */
  function renderVoicePad(board, inst, getNoteNameFn) {
    board.className = 'violin-board di-digital-stage di-voice-stage';
    board.removeAttribute('style');

    var grid = document.createElement('div');
    grid.className = 'di-voice-grid';
    var notas = inst.notas || ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
    notas.forEach(function (noteId, idx) {
      var freq = inst.freqBoard && inst.freqBoard[idx] ? inst.freqBoard[idx][0] : 261.63;
      var lbl = getNoteNameFn ? getNoteNameFn(noteId) : (NOTE_DISPLAY[noteId] || noteId);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'finger-cell di-voice-pad';
      btn.dataset.noteId = noteId;
      btn.dataset.freq = String(freq);
      btn.setAttribute('aria-label', 'Solfejo ' + lbl);
      btn.innerHTML =
        '<span class="finger-note">' + lbl + '</span>' +
        '<span class="di-voice-sub">Solfejo</span>';
      grid.appendChild(btn);
    });
    board.appendChild(grid);
  }

  /* =========================================================================
   * SINCRONIZAÇÃO VISUAL & AÇÃO DE SOPRAR
   * ========================================================================= */
  function syncControlsDom(board, inst) {
    var type = getSpecType(inst);
    if (type === 'brass-valves') {
      board.querySelectorAll('.di-valve-btn').forEach(function (btn) {
        var v = parseInt(btn.dataset.valve, 10);
        var pressed = !!state.activeValves[v];
        btn.classList.toggle('pressed', pressed);
        btn.setAttribute('aria-pressed', String(pressed));
      });
      board.querySelectorAll('.di-partial-btn').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.partial === state.activePartial);
      });
    } else if (type === 'trombone') {
      var slider = board.querySelector('#diTromboneSlider');
      if (slider) slider.value = String(state.slidePosition);
      var tube = board.querySelector('#diTromboneTube');
      if (tube) {
        var pct = ((state.slidePosition - 1) / 6) * 62;
        tube.style.transform = 'translateX(' + pct.toFixed(1) + '%)';
      }
      board.querySelectorAll('.di-slide-pos-btn').forEach(function (btn) {
        btn.classList.toggle('active', parseInt(btn.dataset.slidePos, 10) === state.slidePosition);
      });
      board.querySelectorAll('.di-partial-btn').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.partial === state.activePartial);
      });
    } else if (type === 'woodwind') {
      board.querySelectorAll('.di-ww-key').forEach(function (btn) {
        var kid = btn.dataset.wwKey;
        var closed = !!state.activeKeys[kid];
        btn.classList.toggle('closed', closed);
        btn.setAttribute('aria-pressed', String(closed));
      });
    }

    var readout = board.querySelector('#diLiveReadout');
    if (readout) {
      var matched = resolveCurrentDigitalNote(inst);
      var isEarChallenge = !isFreePlayingMode();
      if (matched) {
        if (isEarChallenge) {
          readout.className = 'di-live-readout is-ready';
          readout.innerHTML = 'Posição pronta — clique em <strong>Soprar / Tocar</strong> para confirmar!';
        } else {
          readout.className = 'di-live-readout is-matched';
          readout.innerHTML = 'Nota formada: <strong>' + matched.label + '</strong> <span class="di-readout-hint">(' + matched.hint + ')</span>';
        }
      } else {
        readout.className = 'di-live-readout is-empty';
        readout.innerHTML = 'Ajuste o dedilhado e clique em <strong>Soprar / Tocar</strong>';
      }
    }
  }

  function triggerBlow(board, inst, blowBtn) {
    if (blowBtn) {
      blowBtn.classList.add('blowing');
      setTimeout(function () { blowBtn.classList.remove('blowing'); }, 260);
    }
    var matched = resolveCurrentDigitalNote(inst);
    if (!matched) {
      var readout = board.querySelector('#diLiveReadout');
      if (readout) {
        readout.className = 'di-live-readout is-invalid';
        readout.innerHTML = '⚠️ Esse dedilhado não forma uma nota natural desta oitava. Tente outra combinação!';
      }
      if (!isFreePlayingMode() && state.callbacks && state.callbacks.onInvalidFingering) {
        state.callbacks.onInvalidFingering();
      }
      return;
    }

    if (state.callbacks && state.callbacks.playNote) {
      state.callbacks.playNote(matched.id, matched.freq, null, null, !isFreePlayingMode());
    }
  }

  /* =========================================================================
   * API PÚBLICA
   * ========================================================================= */
  window.DigitalInstrumentPad = {
    getSpecType: getSpecType,
    getFingeringHintForNote: getFingeringHintForNote,
    getChallengeSubMode: function () { return state.challengeSubMode; },
    isFreePlayingMode: isFreePlayingMode,
    render: function (board, inst, options) {
      if (!board || !inst) return;
      options = options || {};
      var changedInstrument = state.instrumentId !== inst.id;
      state.instrumentId = inst.id;
      state.mode = options.mode || 'learn';
      state.callbacks = options.callbacks || state.callbacks;

      if (changedInstrument) {
        state.activeValves = {};
        state.activeKeys = {};
        state.activePartial = 'low';
        state.slidePosition = 1;
      }

      var type = getSpecType(inst);
      var titleEl = document.getElementById('instrumentTitle');
      if (titleEl) {
        if (type === 'brass-valves') titleEl.textContent = BRASS_VALVE_SPECS[inst.id].title;
        else if (type === 'trombone') titleEl.textContent = TROMBONE_SPEC.title;
        else if (type === 'woodwind') titleEl.textContent = WOODWIND_SPECS[inst.id].title;
        else if (type === 'organ') titleEl.textContent = 'Órgão Eletrônico CCB — Teclado (Dó a Si)';
        else titleEl.textContent = inst.descricao || inst.nome;
      }

      /* Preserva o botão de travar tela antes de limpar o board */
      var secHeader = document.querySelector('#violinSection .di-section-header');
      var lockBtnEl = document.getElementById('btnGemScreenLock');
      if (secHeader && lockBtnEl && lockBtnEl.parentNode !== secHeader) {
        secHeader.appendChild(lockBtnEl);
      }

      board.innerHTML = '';
      renderChallengeHeader(board, inst, state.mode, options.target || null);

      if (type === 'strings') {
        renderStringsPad(board, inst, options.getNoteName || function (id) { return NOTE_DISPLAY[id] || id; });
      } else if (type === 'brass-valves') {
        renderBrassValvesPad(board, inst);
      } else if (type === 'trombone') {
        renderTrombonePad(board, inst);
      } else if (type === 'woodwind') {
        renderWoodwindPad(board, inst);
      } else if (type === 'organ') {
        renderOrganPad(board, inst, options.getNoteName);
      } else {
        renderVoicePad(board, inst, options.getNoteName);
      }
    },
    updateChallengeTarget: function (board, inst, target) {
      if (!board || !inst) return;
      /* Limpa o dedilhado anterior ao sortear nova nota no desafio */
      state.activeValves = {};
      state.activeKeys = {};
      renderChallengeHeader(board, inst, state.mode, target);
      syncControlsDom(board, inst);
    },
    showCorrectFingeringFeedback: function (board, inst, target) {
      showHintForTarget(board, inst, target);
    }
  };
})();
