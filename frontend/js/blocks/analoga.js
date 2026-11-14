import * as Blockly from 'blockly';
import '../i18n.js';  // side-effect: puebla Blockly.Msg
/**
 * ArduBlock — Bloques: analoga
 */

export const blocks = [
{
    "type": "analog_write_advanced",
    "message0": Blockly.Msg.MSG_ANALOG_WRITE,
    "args0": [
      { "type": "input_value", "name": "PIN", "check": "Number" },
      { "type": "field_number", "name": "VALUE", "value": 128, "min": 0, "max": 255 }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 40,
    "tooltip": Blockly.Msg.TOOLTIP_ANALOG_WRITE_ADVANCED,
    "helpUrl": ""
  },
{
    "type": "analog_write_basic",
    "message0": Blockly.Msg.MSG_ANALOG_WRITE,
    "args0": [
      { "type": "field_dropdown", "name": "PIN",
        "options": [
          ["3", "3"], ["5", "5"], ["6", "6"], ["9", "9"],
          ["10", "10"], ["11", "11"]
        ]
      },
      { "type": "input_value", "name": "VALUE", "check": "Number" }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 40,
    "tooltip": Blockly.Msg.TOOLTIP_ANALOG_WRITE_BASIC,
    "helpUrl": ""
  },
{
    "type": "analog_read_basic",
    "message0": Blockly.Msg.MSG_ANALOG_READ,
    "args0": [
      { "type": "field_dropdown", "name": "PIN",
        "options": [
          ["A0", "0"], ["A1", "1"], ["A2", "2"], ["A3", "3"],
          ["A4", "4"], ["A5", "5"], ["A6", "6"], ["A7", "7"],
          ["A8", "8"], ["A9", "9"], ["A10", "10"], ["A11", "11"],
          ["A12", "12"], ["A13", "13"], ["A14", "14"], ["A15", "15"]
        ]
      }
    ],
    "output": "Number",
    "colour": 40,
    "tooltip": Blockly.Msg.TOOLTIP_ANALOG_READ_BASIC,
    "helpUrl": ""
  },
{
    "type": "analog_read_advanced",
    "message0": Blockly.Msg.MSG_ANALOG_READ,
    "args0": [
      { "type": "input_value", "name": "PIN", "check": "Number" }
    ],
    "output": "Number",
    "colour": 40,
    "tooltip": Blockly.Msg.TOOLTIP_ANALOG_READ_ADVANCED,
    "helpUrl": ""
  }
];

export function registerGenerators(cppGenerator) {
// ── analog_write_advanced (N3) ───────────────
cppGenerator.forBlock['analog_write_advanced'] = function(block) {
  const pin   = cppGenerator.valueToCode(block, 'PIN', cppGenerator.ORDER_ATOMIC) || '9';
  const value = block.getFieldValue('VALUE');
  return 'analogWrite(' + pin + ', ' + value + ');\n';
};
// ── analog_write_basic (N1) ───────────────────
cppGenerator.forBlock['analog_write_basic'] = function(block) {
  const pin   = block.getFieldValue('PIN');
  const value = cppGenerator.valueToCode(block, 'VALUE', cppGenerator.ORDER_ATOMIC) || '0';
  return 'analogWrite(' + pin + ', ' + value + ');\n';
};
// ── analog_read_basic (N1) ────────────────────
cppGenerator.forBlock['analog_read_basic'] = function(block) {
  const pin = block.getFieldValue('PIN');
  return ['analogRead(A' + pin + ')', cppGenerator.ORDER_ATOMIC];
};
// ── analog_read_advanced (N3) ─────────────────
cppGenerator.forBlock['analog_read_advanced'] = function(block) {
  const pin = cppGenerator.valueToCode(block, 'PIN', cppGenerator.ORDER_ATOMIC) || '0';
  return ['analogRead(A' + pin + ')', cppGenerator.ORDER_ATOMIC];
};
}
