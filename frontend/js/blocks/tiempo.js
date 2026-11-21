import * as Blockly from 'blockly';
import '../i18n.js';  // side-effect: puebla Blockly.Msg
/**
 * ArduBlock — Bloques: tiempo
 */

export const blocks = [
{
    "type": "delay_ms",
    "message0": Blockly.Msg.MSG_DELAY_MS,
    "args0": [
      { "type": "field_number", "name": "MS", "value": 1000, "min": 0 }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 270,
    "tooltip": Blockly.Msg.TOOLTIP_DELAY_MS,
    "helpUrl": ""
  },
{
    "type": "delay_ms_basic",
    "message0": Blockly.Msg.MSG_DELAY_MS,
    "args0": [
      { "type": "field_dropdown", "name": "MS",
        "options": [
          ["100 ms", "100"],
          ["250 ms", "250"],
          ["500 ms", "500"],
          ["1000 ms (1 s)", "1000"],
          ["2000 ms (2 s)", "2000"],
          ["5000 ms (5 s)", "5000"]
        ]
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 270,
    "tooltip": Blockly.Msg.TOOLTIP_DELAY_MS_BASIC,
    "helpUrl": ""
  },
{
    "type": "delay_ms_advanced",
    "message0": Blockly.Msg.MSG_DELAY_MS,
    "args0": [
      { "type": "input_value", "name": "MS", "check": "Number" }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 270,
    "tooltip": Blockly.Msg.TOOLTIP_DELAY_MS_ADVANCED,
    "helpUrl": ""
  },
{
    "type": "millis",
    "message0": Blockly.Msg.MSG_MILLIS,
    "output": "Number",
    "colour": 270,
    "tooltip": Blockly.Msg.TOOLTIP_MILLIS,
    "helpUrl": ""
  },
{
    "type": "delay_microseconds",
    "message0": Blockly.Msg.MSG_DELAY_US,
    "args0": [
      { "type": "field_number", "name": "US", "value": 10, "min": 0 }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 270,
    "tooltip": Blockly.Msg.TOOLTIP_DELAY_US,
    "helpUrl": ""
  },
{
    "type": "cada_ms",
    "message0": Blockly.Msg.MSG_CADA_MS,
    "args0": [
      { "type": "field_number", "name": "MS", "value": 1000, "min": 10 }
    ],
    "message1": Blockly.Msg.MSG_CADA_MS_DO,
    "args1": [
      { "type": "input_statement", "name": "DO" }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 270,
    "tooltip": Blockly.Msg.TOOLTIP_CADA_MS,
    "helpUrl": ""
  }
];

export function registerGenerators(cppGenerator) {
// ── delay_ms ─────────────────────────────────
cppGenerator.forBlock['delay_ms'] = function(block) {
  const ms = block.getFieldValue('MS');
  return 'delay(' + ms + ');\n';
};
// ── delay_ms_basic (N1) ───────────────────────
cppGenerator.forBlock['delay_ms_basic'] = function(block) {
  const ms = block.getFieldValue('MS');
  return 'delay(' + ms + ');\n';
};
// ── delay_ms_advanced (N3) ────────────────────
cppGenerator.forBlock['delay_ms_advanced'] = function(block) {
  const ms = cppGenerator.valueToCode(block, 'MS', cppGenerator.ORDER_ATOMIC) || '0';
  return 'delay(' + ms + ');\n';
};
// ── millis ───────────────────────────────────
cppGenerator.forBlock['millis'] = function(_block) {
  return ['millis()', cppGenerator.ORDER_ATOMIC];
};
// ── cada_ms ───────────────────────────────────
// El temporizador es estático y propio del bloque: el loop sigue corriendo y el
// WebSocket se atiende entre vueltas, cosa que un delay() de 2 s no permite.
cppGenerator.forBlock['cada_ms'] = function(block) {
  const ms = parseInt(block.getFieldValue('MS'), 10) || 1000;
  const cuerpo = cppGenerator.statementToCode(block, 'DO') || '  // sin acciones\n';
  cppGenerator._cadaN = (cppGenerator._cadaN || 0) + 1;
  const marca = '_cada' + cppGenerator._cadaN;
  return 'static unsigned long ' + marca + ' = 0;\n' +
         'if (millis() - ' + marca + ' >= ' + ms + 'UL) {\n' +
         '  ' + marca + ' = millis();\n' +
         cuerpo +
         '}\n';
};
// ── delay_microseconds ───────────────────────
cppGenerator.forBlock['delay_microseconds'] = function(block) {
  const us = block.getFieldValue('US');
  return 'delayMicroseconds(' + us + ');\n';
};
}
