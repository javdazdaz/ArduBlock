import * as Blockly from 'blockly';
import '../i18n.js';  // side-effect: puebla Blockly.Msg

/**
 * ArduBlock — Bloques: sonido en el UNO R4
 *
 * Dos salidas distintas, con una diferencia que el bloque no puede esconder:
 * el DFPlayer Mini reproduce los MP3 de su tarjeta por su propio amplificador,
 * y el DAC de A0 genera una senoide para un buzzer pasivo.
 *
 * El DFPlayer necesita una UART aparte. En el R4 solo sirven como RX de
 * SoftwareSerial D0, D1, D2, D3, D8, D14, D15 y A1 a A5: D10 no recibe y con
 * el `SoftwareSerial(10, 11)` del ejemplo del módulo el sketch compila y no
 * responde.
 *
 * El C++ de las instancias y sus funciones lo emite `buildAudio()`, que llama
 * `generateArduinoCode()`; los bloques de sentencia solo emiten la llamada.
 */

// Pines que el R4 acepta como RX de SoftwareSerial, según el ejemplo de la
// librería en el core renesas_uno. D0 y D1 quedan fuera: son el Serial del USB.
const PINES_RX = [
  ['2', '2'],
  ['3', '3'],
  ['8', '8'],
  ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5']
];

const PINES_TX = [
  ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7'],
  ['8', '8'], ['9', '9'], ['10', '10'], ['11', '11'],
  ['12', '12'], ['13', '13'],
  ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5']
];

export const blocks = [
{
    "type": "dac_tone",
    "message0": Blockly.Msg.MSG_DAC_TONE,
    "args0": [
      { "type": "field_number", "name": "FREQ", "value": 440, "min": 20, "max": 10000 }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 160,
    "tooltip": Blockly.Msg.TOOLTIP_DAC_TONE,
    "helpUrl": ""
  },
{
    "type": "dac_silencio",
    "message0": Blockly.Msg.MSG_DAC_SILENCIO,
    "args0": [],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 160,
    "tooltip": Blockly.Msg.TOOLTIP_DAC_SILENCIO,
    "helpUrl": ""
  },
{
    "type": "dfplayer_create",
    "message0": Blockly.Msg.MSG_DFPLAYER_CREATE,
    "args0": [
      { "type": "field_dropdown", "name": "RX", "options": PINES_RX },
      { "type": "field_dropdown", "name": "TX", "options": PINES_TX }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 160,
    "tooltip": Blockly.Msg.TOOLTIP_DFPLAYER_CREATE,
    "helpUrl": ""
  },
{
    "type": "dfplayer_play",
    "message0": Blockly.Msg.MSG_DFPLAYER_PLAY,
    "args0": [
      { "type": "field_number", "name": "TRACK", "value": 1, "min": 1, "max": 2999 }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 160,
    "tooltip": Blockly.Msg.TOOLTIP_DFPLAYER_PLAY,
    "helpUrl": ""
  },
{
    "type": "dfplayer_volume",
    "message0": Blockly.Msg.MSG_DFPLAYER_VOLUME,
    "args0": [
      { "type": "field_number", "name": "VOLUME", "value": 20, "min": 0, "max": 30 }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 160,
    "tooltip": Blockly.Msg.TOOLTIP_DFPLAYER_VOLUME,
    "helpUrl": ""
  },
{
    "type": "dfplayer_stop",
    "message0": Blockly.Msg.MSG_DFPLAYER_STOP,
    "args0": [],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 160,
    "tooltip": Blockly.Msg.TOOLTIP_DFPLAYER_STOP,
    "helpUrl": ""
  }
];

// ═══ C++ de las instancias y sus funciones ═══════════

export function buildAudio(opciones = {}) {
  const { dfplayer = false, dac = false, pines = null } = opciones;
  const rx = (pines && pines.rx) || '2';
  const tx = (pines && pines.tx) || '11';

  const includes = [];
  if (dac) includes.push('analogWave.h');
  if (dfplayer) includes.push('SoftwareSerial.h', 'DFRobotDFPlayerMini.h');

  let globals = '';

  if (dac) {
    globals +=
`// ── DAC en A0: senoide para un buzzer pasivo ──
analogWave _ondaDac(DAC);
bool _ondaDacLista = false;

void _dacSilencio() {
  if (_ondaDacLista) _ondaDac.stop();
  analogWrite(DAC, 0);
}

// Cambiar la frecuencia usa freq(): cada sine() pide un temporizador nuevo y
// no devuelve el anterior.
void _dacTono(int hz) {
  if (hz < 20 || hz > 10000) {
    _dacSilencio();
    return;
  }
  if (!_ondaDacLista) {
    _ondaDac.sine((float)hz);
    _ondaDac.amplitude(0.8);
    _ondaDacLista = true;
  } else {
    _ondaDac.freq((float)hz);
  }
  _ondaDac.start();
}

`;
  }

  if (dfplayer) {
    globals +=
`// ── DFPlayer Mini: enlace serie aparte y objeto del módulo ──
SoftwareSerial _dfSerial(${rx}, ${tx});
DFRobotDFPlayerMini _df;
bool _dfListo = false;
int _dfVolumen = 20;

void _dfPista(int pista) {
  if (_dfListo && pista > 0) _df.play(pista);
}

void _dfFijarVolumen(int volumen) {
  if (volumen < 0) volumen = 0;
  if (volumen > 30) volumen = 30;
  _dfVolumen = volumen;
  if (_dfListo) _df.volume(_dfVolumen);
}

void _dfParar() {
  if (_dfListo) _df.stop();
}

`;
  }

  // Sin módulo conectado, df.begin() espera 2 s antes de responder false: la
  // página y el WebSocket quedan congelados ese tiempo una sola vez, al arrancar.
  let cuerpo = '';
  if (dac) cuerpo += '  analogWrite(DAC, 0);\n';
  if (dfplayer) {
    cuerpo += '  _dfSerial.begin(9600);\n';
    cuerpo += '  _dfListo = _df.begin(_dfSerial);\n';
    cuerpo += '  if (_dfListo) _df.volume(_dfVolumen);\n';
  }

  const helpers =
`void _audioIniciar() {
${cuerpo}}

`;

  return { includes, globals, helpers };
}

export function registerGenerators(cppGenerator) {
// Un field_number devuelve un número, no texto: `valor || '20'` convierte el
// volumen 0 en 20. El respaldo va solo cuando el campo no trae valor.
function valorOCampo(valor, respaldo) {
  return (valor === null || valor === undefined || valor === '') ? respaldo : valor;
}
// ── dac_tone ──────────────────────────────────
cppGenerator.forBlock['dac_tone'] = function(block) {
  const hz = valorOCampo(block.getFieldValue('FREQ'), '440');
  return '_dacTono(' + hz + ');\n';
};
// ── dac_silencio ──────────────────────────────
cppGenerator.forBlock['dac_silencio'] = function(_block) {
  return '_dacSilencio();\n';
};
// ── dfplayer_create ───────────────────────────
// Declara la instancia: el objeto y su enlace los emite buildAudio().
cppGenerator.forBlock['dfplayer_create'] = function(block) {
  cppGenerator._dfUsed = true;
  if (!cppGenerator._dfPins) {
    cppGenerator._dfPins = {
      rx: valorOCampo(block.getFieldValue('RX'), '2'),
      tx: valorOCampo(block.getFieldValue('TX'), '11')
    };
  }
  return '';
};
// ── dfplayer_play ─────────────────────────────
cppGenerator.forBlock['dfplayer_play'] = function(block) {
  const pista = valorOCampo(block.getFieldValue('TRACK'), '1');
  return '_dfPista(' + pista + ');\n';
};
// ── dfplayer_volume ───────────────────────────
cppGenerator.forBlock['dfplayer_volume'] = function(block) {
  const volumen = valorOCampo(block.getFieldValue('VOLUME'), '20');
  return '_dfFijarVolumen(' + volumen + ');\n';
};
// ── dfplayer_stop ─────────────────────────────
cppGenerator.forBlock['dfplayer_stop'] = function(_block) {
  return '_dfParar();\n';
};
}
