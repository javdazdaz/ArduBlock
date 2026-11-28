import * as Blockly from 'blockly';
import '../i18n.js';  // side-effect: puebla Blockly.Msg
/**
 * ArduBlock — Bloques: sensores
 */

export const blocks = [
{
    "type": "dht_create",
    "message0": Blockly.Msg.MSG_DHT_CREATE,
    "args0": [
      { "type": "field_input", "name": "NAME", "text": "dht" },
      { "type": "field_number", "name": "PIN", "value": 7, "min": 0, "max": 54 },
      { "type": "field_dropdown", "name": "TYPE", "options": [["DHT11", "DHT11"], ["DHT22", "DHT22"]] }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_DHT_CREATE,
    "helpUrl": ""
  },
{
    "type": "dht_create_advanced",
    "message0": Blockly.Msg.MSG_DHT_CREATE,
    "args0": [
      { "type": "field_input", "name": "NAME", "text": "dht" },
      { "type": "input_value", "name": "PIN", "check": "Number" },
      { "type": "field_dropdown", "name": "TYPE", "options": [["DHT11", "DHT11"], ["DHT22", "DHT22"]] }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_DHT_CREATE_ADVANCED,
    "helpUrl": ""
  },
{
    "type": "dht_temp",
    "message0": Blockly.Msg.MSG_DHT_TEMP,
    "args0": [
      { "type": "field_input", "name": "NAME", "text": "dht" }
    ],
    "output": "Number",
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_DHT_TEMP,
    "helpUrl": ""
  },
{
    "type": "dht_humidity",
    "message0": Blockly.Msg.MSG_DHT_HUMIDITY,
    "args0": [
      { "type": "field_input", "name": "NAME", "text": "dht" }
    ],
    "output": "Number",
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_DHT_HUMIDITY,
    "helpUrl": ""
  },
{
    "type": "ultrasonic_create",
    "message0": Blockly.Msg.MSG_ULTRASONIC_CREATE,
    "args0": [
      { "type": "field_input", "name": "NAME", "text": "us" },
      { "type": "field_number", "name": "TRIG", "value": 9, "min": 0, "max": 54 },
      { "type": "field_number", "name": "ECHO", "value": 10, "min": 0, "max": 54 }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_ULTRASONIC_CREATE,
    "helpUrl": ""
  },
{
    "type": "ultrasonic_create_advanced",
    "message0": Blockly.Msg.MSG_ULTRASONIC_CREATE,
    "args0": [
      { "type": "field_input", "name": "NAME", "text": "us" },
      { "type": "input_value", "name": "TRIG", "check": "Number" },
      { "type": "input_value", "name": "ECHO", "check": "Number" }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_ULTRASONIC_CREATE_ADVANCED,
    "helpUrl": ""
  },
{
    "type": "ultrasonic_read",
    "message0": Blockly.Msg.MSG_ULTRASONIC_READ,
    "args0": [
      { "type": "field_input", "name": "NAME", "text": "us" }
    ],
    "output": "Number",
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_ULTRASONIC_READ,
    "helpUrl": ""
  },
{
    "type": "hw201_detecta",
    "message0": Blockly.Msg.MSG_HW201_DETECTA,
    "args0": [
      { "type": "input_value", "name": "PIN", "check": "Number" },
      { "type": "field_dropdown", "name": "POLARIDAD",
        "options": [
          [Blockly.Msg.MSG_HW201_POL_BAJA, "LOW"],
          [Blockly.Msg.MSG_HW201_POL_ALTA, "HIGH"]
        ]
      }
    ],
    "output": "Boolean",
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_HW201_DETECTA,
    "helpUrl": ""
  },
{
    "type": "hw201_libre",
    "message0": Blockly.Msg.MSG_HW201_LIBRE,
    "args0": [
      { "type": "input_value", "name": "PIN", "check": "Number" },
      { "type": "field_dropdown", "name": "POLARIDAD",
        "options": [
          [Blockly.Msg.MSG_HW201_POL_BAJA, "LOW"],
          [Blockly.Msg.MSG_HW201_POL_ALTA, "HIGH"]
        ]
      }
    ],
    "output": "Boolean",
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_HW201_LIBRE,
    "helpUrl": ""
  },
{
    "type": "hw201_esperar_detecta",
    "message0": Blockly.Msg.MSG_HW201_ESPERAR_DETECTA,
    "args0": [
      { "type": "input_value", "name": "PIN", "check": "Number" },
      { "type": "field_dropdown", "name": "POLARIDAD",
        "options": [
          [Blockly.Msg.MSG_HW201_POL_BAJA, "LOW"],
          [Blockly.Msg.MSG_HW201_POL_ALTA, "HIGH"]
        ]
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_HW201_ESPERAR_DETECTA,
    "helpUrl": ""
  },
{
    "type": "hw201_esperar_libre",
    "message0": Blockly.Msg.MSG_HW201_ESPERAR_LIBRE,
    "args0": [
      { "type": "input_value", "name": "PIN", "check": "Number" },
      { "type": "field_dropdown", "name": "POLARIDAD",
        "options": [
          [Blockly.Msg.MSG_HW201_POL_BAJA, "LOW"],
          [Blockly.Msg.MSG_HW201_POL_ALTA, "HIGH"]
        ]
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_HW201_ESPERAR_LIBRE,
    "helpUrl": ""
  },
{
    "type": "lm35_temp",
    "message0": Blockly.Msg.MSG_LM35_TEMP,
    "args0": [
      { "type": "field_dropdown", "name": "PIN",
        "options": [["A0", "0"], ["A1", "1"], ["A2", "2"], ["A3", "3"], ["A4", "4"], ["A5", "5"]]
      }
    ],
    "output": "Number",
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_LM35_TEMP,
    "helpUrl": ""
  },
{
    "type": "adc_resolucion",
    "message0": Blockly.Msg.MSG_ADC_RESOLUCION,
    "args0": [
      { "type": "field_dropdown", "name": "BITS",
        "options": [["14", "14"], ["12", "12"], ["10", "10"]]
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 80,
    "tooltip": Blockly.Msg.TOOLTIP_ADC_RESOLUCION,
    "helpUrl": ""
  }
];

export function registerGenerators(cppGenerator) {
// ── HW-201: sensor de obstáculos ───────────────
// El pinMode lo inyecta generateArduinoCode al inicio de setup: el bloque
// puede estar dentro del loop y ahí no se configura el pin.
cppGenerator._hw201Pins = [];
const ORDEN_IGUALDAD = cppGenerator.ORDER_EQUALITY !== undefined
  ? cppGenerator.ORDER_EQUALITY
  : cppGenerator.ORDER_ATOMIC;
function hw201Pin(block) {
  const pin = cppGenerator.valueToCode(block, 'PIN', cppGenerator.ORDER_ATOMIC) || '2';
  if (!cppGenerator._hw201Pins.includes(pin)) cppGenerator._hw201Pins.push(pin);
  return pin;
}
// El nivel se escribe como valor lógico: TRUE o FALSE, no HIGH ni LOW.
function hw201Nivel(block) {
  return (block.getFieldValue('POLARIDAD') || 'LOW') === 'HIGH' ? 'true' : 'false';
}
cppGenerator.forBlock['hw201_detecta'] = function(block) {
  return ['digitalRead(' + hw201Pin(block) + ') == ' + hw201Nivel(block), ORDEN_IGUALDAD];
};
cppGenerator.forBlock['hw201_libre'] = function(block) {
  return ['digitalRead(' + hw201Pin(block) + ') != ' + hw201Nivel(block), ORDEN_IGUALDAD];
};
cppGenerator.forBlock['hw201_esperar_detecta'] = function(block) {
  const pin = hw201Pin(block);
  return 'while (digitalRead(' + pin + ') != ' + hw201Nivel(block) + ') {\n  delay(10);\n}\n';
};
cppGenerator.forBlock['hw201_esperar_libre'] = function(block) {
  const pin = hw201Pin(block);
  return 'while (digitalRead(' + pin + ') == ' + hw201Nivel(block) + ') {\n  delay(10);\n}\n';
};
// ── lm35_temp ──────────────────────────────────
// La conversión vive en _lm35_c(); el bloque solo pide la lectura del pin.
cppGenerator.forBlock['lm35_temp'] = function(block) {
  cppGenerator._adcUsed = true;
  const pin = block.getFieldValue('PIN') || '0';
  return ['_lm35_c(A' + pin + ')', cppGenerator.ORDER_ATOMIC];
};
// ── adc_resolucion ─────────────────────────────
// No emite nada: fija la resolución que buildAdc() escribe en el sketch.
cppGenerator.forBlock['adc_resolucion'] = function(block) {
  cppGenerator._adcUsed = true;
  const bits = parseInt(block.getFieldValue('BITS'), 10);
  cppGenerator._adcBits = (bits === 12 || bits === 14) ? bits : 10;
  return '';
};
// ── dht_create ─────────────────────────────────
cppGenerator._dhtInstances = [];
cppGenerator.forBlock['dht_create'] = function(block) {
  const name = block.getFieldValue('NAME') || 'dht';
  const pin  = block.getFieldValue('PIN');
  const type = block.getFieldValue('TYPE');
  cppGenerator._dhtInstances.push({ name, pin, type });
  return name + '.begin();\n';
};
// ── dht_create_advanced (N3) ──────────────────
cppGenerator.forBlock['dht_create_advanced'] = function(block) {
  const name = block.getFieldValue('NAME') || 'dht';
  const pin  = cppGenerator.valueToCode(block, 'PIN', cppGenerator.ORDER_ATOMIC) || '7';
  const type = block.getFieldValue('TYPE');
  cppGenerator._dhtInstances.push({ name, pin, type });
  return name + '.begin();\n';
};
// ── dht_temp ───────────────────────────────────
cppGenerator.forBlock['dht_temp'] = function(block) {
  const name = block.getFieldValue('NAME') || 'dht';
  return [name + '.readTemperature()', cppGenerator.ORDER_ATOMIC];
};
// ── dht_humidity ───────────────────────────────
cppGenerator.forBlock['dht_humidity'] = function(block) {
  const name = block.getFieldValue('NAME') || 'dht';
  return [name + '.readHumidity()', cppGenerator.ORDER_ATOMIC];
};
// ── ultrasonic_create ──────────────────────────
cppGenerator._usInstances = [];
cppGenerator.forBlock['ultrasonic_create'] = function(block) {
  const name = block.getFieldValue('NAME') || 'us';
  const trig = block.getFieldValue('TRIG');
  const echo = block.getFieldValue('ECHO');
  if (!cppGenerator._usInstances.some(i => i.name === name)) {
    cppGenerator._usInstances.push({ name, trig, echo });
  }
  return 'pinMode(' + trig + ', OUTPUT);\n' +
         'pinMode(' + echo + ', INPUT);\n';
};
// ── ultrasonic_create_advanced (N3) ────────────
cppGenerator.forBlock['ultrasonic_create_advanced'] = function(block) {
  const name = block.getFieldValue('NAME') || 'us';
  const trig = cppGenerator.valueToCode(block, 'TRIG', cppGenerator.ORDER_ATOMIC) || '9';
  const echo = cppGenerator.valueToCode(block, 'ECHO', cppGenerator.ORDER_ATOMIC) || '10';
  if (!cppGenerator._usInstances.some(i => i.name === name)) {
    cppGenerator._usInstances.push({ name, trig, echo });
  }
  return 'pinMode(' + trig + ', OUTPUT);\n' +
         'pinMode(' + echo + ', INPUT);\n';
};
// ── ultrasonic_read ────────────────────────────
cppGenerator.forBlock['ultrasonic_read'] = function(block) {
  const name = block.getFieldValue('NAME') || 'us';
  // Buscar la instancia para obtener trig/echo
  const inst = cppGenerator._usInstances.find(i => i.name === name);
  if (!inst) return ['0', cppGenerator.ORDER_ATOMIC];
  return [name + '_read()', cppGenerator.ORDER_ATOMIC];
};
}

// ═══ C++ de la lectura del LM35 ═══════════════════════
//
// _adcIniciar() fija la resolución y mide la tensión real de referencia. En el
// R4 el ADC llega a 14 bits y AVCC no es exactamente 5 V; en el AVR queda en
// 10 bits y 5 V, que es lo único que el core permite.
export function buildAdc(bits) {
  const b = (bits === 12 || bits === 14) ? bits : 10;

  const globals =
`// ── LM35: resolución del ADC y tensión de referencia ──
int _adcBits = ${b};
float _adcVref = 5.0;
`;

  const helpers =
`void _adcIniciar() {
#if defined(ARDUINO_ARCH_RENESAS)
  analogReadResolution(_adcBits);
  _adcVref = analogReference();
#endif
}

// LM35: 10 mV por °C. Promedia ocho lecturas para bajar el ruido del ADC.
float _lm35_c(uint8_t pin) {
  long suma = 0;
  for (int i = 0; i < 8; i++) { suma += analogRead(pin); delay(2); }
  return (suma / 8.0) * _adcVref / ((1 << _adcBits) - 1) * 100.0;
}
`;

  return { globals, helpers };
}
