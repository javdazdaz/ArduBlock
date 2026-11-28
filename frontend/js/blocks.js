/**
 * ArduBlock — Definición de Bloques Arduino
 *
 * Define los bloques visuales específicos de Arduino:
 * setup/loop, pines digitales/analógicos, Serial, delays.
 */

import './suppress-warnings.js';  // must be first — suppresses library noise
import * as Blockly from 'blockly';
import { registerFieldAngle } from '@blockly/field-angle';
import { initLanguage } from './i18n.js';
import { blocks as procBlocks, unregisterProcedureBlocks, registerProcedureSerializer,
         ObservableParameterModel, ObservableProcedureModel }
  from '@blockly/block-shareable-procedures';

// Inicializar idioma antes de definir bloques — Blockly.Msg debe estar poblado
// o message0/tooltip con Blockly.Msg.KEY quedan undefined y Blockly lanza
// "args0 must have a corresponding message (message0)"
initLanguage();

// Registrar field_angle antes de definir bloques que lo usan
registerFieldAngle();

// Reemplazar bloques de procedimientos built-in por los shareables
try { unregisterProcedureBlocks(); } catch(e) {
  console.warn('[ArduBlock] unregisterProcedureBlocks:', e.message);
}
Blockly.common.defineBlocks(procBlocks);
try { registerProcedureSerializer(); } catch(e) {
  console.warn('[ArduBlock] registerProcedureSerializer:', e.message);
}

// ─── App Inventor: paleta de colores compartida ───
// Todos los bloques built-in de Blockly que App Inventor también
// usa heredan sus colores del tema (main.js → setBlockStyle para
// los 7 estilos: loop, logic, math, text, list, variable, procedure).
// Solo redefinimos controls_if y sus hijos porque usan
// style:"logic_blocks" built-in pero deben ir en Control (ámbar).
// Borramos las definiciones built-in antes para evitar el warning
// "Block definition X overwrites previous definition".
['controls_if', 'controls_if_if', 'controls_if_elseif', 'controls_if_else']
  .forEach(t => delete Blockly.Blocks[t]);
Blockly.common.defineBlocksWithJsonArray([
  {
    type: 'controls_if',
    message0: '%{BKY_CONTROLS_IF_MSG_IF} %1',
    args0: [{ type: 'input_value', name: 'IF0', check: 'Boolean' }],
    message1: '%{BKY_CONTROLS_IF_MSG_THEN} %1',
    args1: [{ type: 'input_statement', name: 'DO0' }],
    previousStatement: null, nextStatement: null,
    style: 'loop_blocks',
    helpUrl: '%{BKY_CONTROLS_IF_HELPURL}',
    suppressPrefixSuffix: true,
    mutator: 'controls_if_mutator',
    extensions: ['controls_if_tooltip']
  },
  {
    type: 'controls_if_if',
    message0: '%{BKY_CONTROLS_IF_IF_TITLE_IF}',
    nextStatement: null, enableContextMenu: false,
    style: 'loop_blocks',
    tooltip: '%{BKY_CONTROLS_IF_IF_TOOLTIP}'
  },
  {
    type: 'controls_if_elseif',
    message0: '%{BKY_CONTROLS_IF_ELSEIF_TITLE_ELSEIF}',
    previousStatement: null, nextStatement: null, enableContextMenu: false,
    style: 'loop_blocks',
    tooltip: '%{BKY_CONTROLS_IF_ELSEIF_TOOLTIP}'
  },
  {
    type: 'controls_if_else',
    message0: '%{BKY_CONTROLS_IF_ELSE_TITLE_ELSE}',
    previousStatement: null, enableContextMenu: false,
    style: 'loop_blocks',
    tooltip: '%{BKY_CONTROLS_IF_ELSE_TOOLTIP}'
  }
]);

// ═══ Tipado de parámetros en procedimientos ═══
// ObservableParameterModel no soporta tipos: getTypes() → [],
// setTypes() lanza error. Implementamos TypedParameterModel
// con dropdown de tipo igual que variable_declare.

const ARDUINO_TYPES = [
  ['int', 'int'], ['float', 'float'], ['char', 'char'],
  ['String', 'String'], ['bool', 'bool'], ['byte', 'byte'],
  ['long', 'long'], ['unsigned int', 'unsigned int'],
  ['unsigned long', 'unsigned long'], ['double', 'double']
];

class TypedParameterModel extends ObservableParameterModel {
  constructor(workspace, name, id, varId, paramType) {
    super(workspace, name, id, varId);
    this.paramType_ = paramType || 'int';
  }
  getTypes() { return [this.paramType_]; }
  setTypes(types) {
    this.paramType_ = (types && types[0]) || 'int';
    return this;
  }
  saveState() {
    const state = super.saveState();
    state.types = [this.paramType_];
    return state;
  }
  static loadState(state, workspace) {
    return new TypedParameterModel(
      workspace, state.name, state.id, undefined,
      (state.types && state.types[0]) || 'int'
    );
  }
}

// NOTA: procedures_mutatorarg con dropdown de tipo (TypedParameterModel)\n// queda pendiente para futura implementación.\n// Por ahora usamos el bloque estándar de Blockly.\n\n// ═══ Importar bloques por categoría ══════════════

import { blocks as estructuraBlocks } from './blocks/estructura.js';
import { blocks as digitalBlocks }    from './blocks/digital.js';
import { blocks as analogaBlocks }    from './blocks/analoga.js';
import { blocks as avanzadaBlocks }   from './blocks/avanzada.js';
import { blocks as tiempoBlocks }     from './blocks/tiempo.js';
import { blocks as serialBlocks }     from './blocks/serial.js';
import { blocks as servoBlocks }      from './blocks/servo.js';
import { blocks as lcdBlocks }        from './blocks/lcd.js';
import { blocks as sensoresBlocks }   from './blocks/sensores.js';
import { blocks as motorBlocks }      from './blocks/motor.js';
import { blocks as matematicasBlocks } from './blocks/matematicas.js';
import { blocks as variablesBlocks }  from './blocks/variables.js';
import { blocks as arraysBlocks }     from './blocks/arrays.js';
import { blocks as buclesBlocks }     from './blocks/bucles.js';
import { blocks as afmotorBlocks }    from './blocks/afmotor.js';
import { blocks as ledmatrixBlocks } from './blocks/ledmatrix.js';
import { blocks as max7219Blocks } from './blocks/max7219.js';
import { blocks as matrixdirectBlocks } from './blocks/matrixdirect.js';
import { blocks as oledBlocks } from './blocks/oled.js';
import { blocks as textBlocks } from './blocks/text.js';
import { blocks as wifiBlocks } from './blocks/wifi.js';
import { blocks as websocketBlocks } from './blocks/websocket.js';
import { blocks as salidasBlocks } from './blocks/salidas.js';
import { blocks as audioBlocks } from './blocks/audio.js';

// ═══ Registrar todos los bloques ═══════════════

const allBlocks = [
  ...estructuraBlocks,
  ...digitalBlocks,
  ...analogaBlocks,
  ...avanzadaBlocks,
  ...tiempoBlocks,
  ...serialBlocks,
  ...servoBlocks,
  ...lcdBlocks,
  ...sensoresBlocks,
  ...motorBlocks,
  ...matematicasBlocks,
  ...variablesBlocks,
  ...arraysBlocks,
  ...buclesBlocks,
  ...afmotorBlocks,
  ...ledmatrixBlocks,
  ...max7219Blocks,
  ...matrixdirectBlocks,
  ...oledBlocks,
  ...textBlocks,
  ...wifiBlocks,
  ...websocketBlocks,
  ...salidasBlocks,
  ...audioBlocks,
];

Blockly.common.defineBlocksWithJsonArray(allBlocks);

// ═══ Mapa de niveles por bloque ═══════════════
// Usado por la protección de nivel: detecta si un bloque
// cargado requiere un nivel superior al actual.
// key = block type, value = nivel mínimo (1,2,3)
function _buildBlockLevelMap(toolboxContents) {
  const map = {};
  function walk(items) {
    for (const item of items) {
      if (item.level && item.type) {
        // Bloque con nivel explícito: guardar el mínimo
        if (!map[item.type] || item.level < map[item.type]) {
          map[item.type] = item.level;
        }
      }
      if (item.contents) walk(item.contents);
    }
  }
  walk(toolboxContents);
  return map;
}

// Precomputamos el mapa con toolbox completo (nivel 3)
const _FULL_TOOLBOX_TEMPLATE = [
  { kind: 'block', type: 'arduino_setup', level: 1 },
  { kind: 'block', type: 'arduino_loop', level: 1 },
  { kind: 'block', type: 'include_header', level: 3 },
  { kind: 'block', type: 'pin_mode_basic', level: 1 },
  { kind: 'block', type: 'pin_mode_advanced', level: 3 },
  { kind: 'block', type: 'digital_write_basic', level: 1 },
  { kind: 'block', type: 'digital_write_advanced', level: 3 },
  { kind: 'block', type: 'salida_declarar', level: 2 },
  { kind: 'block', type: 'salida_fijar', level: 2 },
  { kind: 'block', type: 'salida_alternar', level: 2 },
  { kind: 'block', type: 'salida_estado', level: 2 },
  { kind: 'block', type: 'salida_atender_mensaje', level: 3 },
  { kind: 'block', type: 'salidas_estado_texto', level: 3 },
  { kind: 'block', type: 'afmotor_dc_create', level: 3 },
  { kind: 'block', type: 'afmotor_dc_speed', level: 3 },
  { kind: 'block', type: 'afmotor_dc_speed_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_dc_run', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_create', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_speed', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_speed_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_step', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_onestep', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_release', level: 3 },
  { kind: 'block', type: 'afmotor_servo_create', level: 3 },
  { kind: 'block', type: 'afmotor_servo_attach', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write_us', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write_us_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_servo_read', level: 3 },
  { kind: 'block', type: 'afmotor_servo_detach', level: 3 },
  { kind: 'block', type: 'digital_read_basic', level: 1 },
  { kind: 'block', type: 'digital_read_advanced', level: 3 },
  { kind: 'block', type: 'analog_write_basic', level: 1 },
  { kind: 'block', type: 'analog_write_advanced', level: 3 },
  { kind: 'block', type: 'analog_read_basic', level: 2 },
  { kind: 'block', type: 'analog_read_advanced', level: 3 },
  { kind: 'block', type: 'pulse_in_basic', level: 1 },
  { kind: 'block', type: 'attach_interrupt_basic', level: 1 },
  { kind: 'block', type: 'delay_ms_basic', level: 1 },
  { kind: 'block', type: 'delay_ms', level: 2 },
  { kind: 'block', type: 'delay_ms_advanced', level: 3 },
  { kind: 'block', type: 'millis', level: 2 },
  { kind: 'block', type: 'cada_ms', level: 2 },
  { kind: 'block', type: 'tone_output_basic', level: 2 },
  { kind: 'block', type: 'tone_duration_basic', level: 1 },
  { kind: 'block', type: 'tone_output_advanced', level: 3 },
  { kind: 'block', type: 'dac_tone', level: 2 },
  { kind: 'block', type: 'dac_silencio', level: 2 },
  { kind: 'block', type: 'dfplayer_create', level: 3 },
  { kind: 'block', type: 'dfplayer_play', level: 3 },
  { kind: 'block', type: 'dfplayer_volume', level: 3 },
  { kind: 'block', type: 'dfplayer_stop', level: 3 },
  { kind: 'block', type: 'lcd_create', level: 3 },
  { kind: 'block', type: 'lcd_i2c_create', level: 3 },
  { kind: 'block', type: 'lcd_print', level: 3 },
  { kind: 'block', type: 'lcd_set_cursor', level: 3 },
  { kind: 'block', type: 'lcd_clear', level: 3 },
  { kind: 'block', type: 'oled_create', level: 3 },
  { kind: 'block', type: 'oled_clear', level: 2 },
  { kind: 'block', type: 'oled_show', level: 2 },
  { kind: 'block', type: 'oled_pixel', level: 3 },
  { kind: 'block', type: 'oled_text', level: 2 },
  { kind: 'block', type: 'oled_play_animation', level: 2 },
  { kind: 'block', type: 'dht_create', level: 3 },
  { kind: 'block', type: 'dht_temp', level: 3 },
  { kind: 'block', type: 'dht_humidity', level: 3 },
  { kind: 'block', type: 'lm35_temp', level: 2 },
  { kind: 'block', type: 'adc_resolucion', level: 3 },
  { kind: 'block', type: 'ultrasonic_create', level: 2 },
  { kind: 'block', type: 'ultrasonic_read', level: 2 },
  { kind: 'block', type: 'hw201_detecta', level: 3 },
  { kind: 'block', type: 'hw201_libre', level: 3 },
  { kind: 'block', type: 'hw201_esperar_detecta', level: 3 },
  { kind: 'block', type: 'hw201_esperar_libre', level: 3 },
  { kind: 'block', type: 'stepper_create', level: 3 },
  { kind: 'block', type: 'stepper_speed', level: 3 },
  { kind: 'block', type: 'stepper_step', level: 3 },
  { kind: 'block', type: 'servo_create', level: 2 },
  { kind: 'block', type: 'servo_write', level: 2 },
  { kind: 'block', type: 'servo_write_us', level: 3 },
  { kind: 'block', type: 'serial_begin', level: 2 },
  { kind: 'block', type: 'serial_print', level: 2 },
  { kind: 'block', type: 'serial_println', level: 1 },
  { kind: 'block', type: 'serial_available', level: 3 },
  { kind: 'block', type: 'serial_read', level: 3 },
  { kind: 'block', type: 'serial_parse_int', level: 3 },
  { kind: 'block', type: 'serial_parse_float', level: 3 },
  { kind: 'block', type: 'serial_read_string', level: 3 },
  { kind: 'block', type: 'serial_read_line', level: 3 },
  { kind: 'block', type: 'serial_read_latest', level: 3 },
  { kind: 'block', type: 'serial_write', level: 3 },
  { kind: 'block', type: 'controls_if', level: 2 },
  { kind: 'block', type: 'logic_compare', level: 2 },
  { kind: 'block', type: 'logic_operation', level: 3 },
  { kind: 'block', type: 'logic_negate', level: 3 },
  { kind: 'block', type: 'logic_boolean', level: 2 },
  { kind: 'block', type: 'controls_repeat_ext', level: 2 },
  { kind: 'block', type: 'controls_whileUntil', level: 2 },
  { kind: 'block', type: 'arduino_for_index', level: 3 },
  { kind: 'block', type: 'controls_for', level: 3 },
  { kind: 'block', type: 'math_number', level: 1 },
  { kind: 'block', type: 'math_arithmetic', level: 2 },
  { kind: 'block', type: 'math_single', level: 2 },
  { kind: 'block', type: 'math_modulo', level: 3 },
  { kind: 'block', type: 'math_random_int', level: 2 },
  { kind: 'block', type: 'math_constrain', level: 3 },
  { kind: 'block', type: 'map_value', level: 3 },
  { kind: 'block', type: 'math_number_property', level: 3 },
  { kind: 'block', type: 'variable_global', level: 3 },
  { kind: 'block', type: 'variable_declare', level: 3 },
  { kind: 'block', type: 'variable_set', level: 3 },
  { kind: 'block', type: 'variable_get', level: 3 },
  { kind: 'block', type: 'array_declare', level: 3 },
  { kind: 'block', type: 'array_get', level: 3 },
  { kind: 'block', type: 'array_set', level: 3 },
  { kind: 'block', type: 'array_length', level: 3 },
  { kind: 'block', type: 'text', level: 3 },
  { kind: 'block', type: 'text_join', level: 3 },
  { kind: 'block', type: 'text_print', level: 3 },
  { kind: 'block', type: 'text_length', level: 3 },
  { kind: 'block', type: 'text_to_number', level: 3 },
  { kind: 'block', type: 'procedures_defnoreturn', level: 3 },
  { kind: 'block', type: 'procedures_defreturn', level: 3 },
  { kind: 'block', type: 'procedures_callnoreturn', level: 3 },
  { kind: 'block', type: 'procedures_callreturn', level: 3 },
  { kind: 'block', type: 'procedures_ifreturn', level: 3 },
  { kind: 'block', type: 'logic_ternary', level: 3 },
  { kind: 'block', type: 'controls_flow_statements', level: 3 },
  { kind: 'block', type: 'matrix_init', level: 2 },
  { kind: 'block', type: 'matrix_show_icon', level: 2 },
  { kind: 'block', type: 'matrix_play_animation', level: 2 },
  { kind: 'block', type: 'matrix_clear', level: 2 },
  { kind: 'block', type: 'matrix_sequence_done', level: 3 },
  { kind: 'block', type: 'max7219_create', level: 2 },
  { kind: 'block', type: 'max7219_set_led', level: 2 },
  { kind: 'block', type: 'max7219_clear', level: 2 },
  { kind: 'block', type: 'max7219_set_brightness', level: 3 },
  { kind: 'block', type: 'max7219_draw_frame', level: 2 },
  { kind: 'block', type: 'matrixdirect_create', level: 2 },
  { kind: 'block', type: 'matrixdirect_show', level: 2 },
  { kind: 'block', type: 'matrixdirect_clear', level: 2 },
  { kind: 'block', type: 'wifi_connect', level: 3 },
  { kind: 'block', type: 'wifi_access_point', level: 3 },
  { kind: 'block', type: 'webserver_begin', level: 3 },
  { kind: 'block', type: 'webserver_serve', level: 3 },
  { kind: 'block', type: 'webserver_serve_file', level: 3 },
  { kind: 'block', type: 'webserver_on', level: 3 },
  { kind: 'block', type: 'webserver_respond', level: 3 },
  { kind: 'block', type: 'webserver_query', level: 3 },
  { kind: 'block', type: 'webserver_body', level: 3 },
  { kind: 'block', type: 'wifi_ip', level: 3 },
  { kind: 'block', type: 'wifi_connected', level: 3 },
  { kind: 'block', type: 'wifi_rssi', level: 3 },
  { kind: 'block', type: 'wifi_mac', level: 3 },
  { kind: 'block', type: 'websocket_begin', level: 3 },
  { kind: 'block', type: 'websocket_on_message', level: 3 },
  { kind: 'block', type: 'websocket_send', level: 3 },
  { kind: 'block', type: 'websocket_message', level: 3 },
  { kind: 'block', type: 'websocket_connected', level: 3 },
];

export const BLOCK_LEVELS = _buildBlockLevelMap(_FULL_TOOLBOX_TEMPLATE);

export function getBlockLevel(blockType) {
  return BLOCK_LEVELS[blockType] || 3; // desconocidos → nivel 3
}

// ═══ Toolbox dinámico por placa ═════════════════
import { getBoardConfig, getDefaultFqbn } from './board.js';

export function buildToolboxForBoard(fqbn, level, options = {}) {
  const board = getBoardConfig(fqbn || getDefaultFqbn());
  // Por ahora el toolbox es idéntico para todas las placas.
  // En el futuro se filtrarán bloques según capacidades (WiFi, BLE, etc.).

  // Nivel por defecto: Básico (1)
  const currentLevel = level || 1;

    const toolbox = {
    'kind': 'categoryToolbox',
    'contents': [
      // ── SECCIÓN 1: ESTRUCTURA (Arduino Reference) ──
      { 'kind': 'category', 'name': '%{BKY_CAT_SKETCH}', 'colour': '200', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'arduino_setup', 'level': 1 },
          { 'kind': 'block', 'type': 'arduino_loop', 'level': 1 },
          { 'kind': 'block', 'type': 'library_include', 'level': 3 },
          { 'kind': 'block', 'type': 'include_header', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_CONTROL}', 'colour': '#cfac4b', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'controls_if', 'level': 2 },
          { 'kind': 'block', 'type': 'controls_repeat_ext', 'level': 2 },
          { 'kind': 'block', 'type': 'controls_whileUntil', 'level': 2 },
          { 'kind': 'block', 'type': 'arduino_for_index', 'level': 3 },
          { 'kind': 'block', 'type': 'controls_flow_statements', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_LOGICA}', 'colour': '#88b652', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'logic_compare', 'level': 2 },
          { 'kind': 'block', 'type': 'logic_boolean', 'level': 2 },
          { 'kind': 'block', 'type': 'logic_operation', 'level': 3 },
          { 'kind': 'block', 'type': 'logic_negate', 'level': 3 },
          { 'kind': 'block', 'type': 'logic_ternary', 'level': 3 }
        ]},
      { 'kind': 'sep' },
      // ── SECCIÓN 2: PINES ──
      { 'kind': 'category', 'name': '%{BKY_CAT_CONFIGURAR}', 'colour': '290', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'pin_mode_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'pin_mode_advanced', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_DIGITAL}', 'colour': '60', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'digital_write_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'digital_write_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'salida_declarar', 'level': 2 },
          { 'kind': 'block', 'type': 'salida_fijar', 'level': 2 },
          { 'kind': 'block', 'type': 'salida_alternar', 'level': 2 },
          { 'kind': 'block', 'type': 'salida_estado', 'level': 2 },
          { 'kind': 'block', 'type': 'analog_write_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'analog_write_advanced', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_ANALOGICO}', 'colour': '40', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'digital_read_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'digital_read_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'analog_read_basic', 'level': 2 },
          { 'kind': 'block', 'type': 'analog_read_advanced', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_TIEMPO}', 'colour': '270', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'delay_ms_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'delay_ms_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'delay_microseconds', 'level': 3 },
          { 'kind': 'block', 'type': 'millis', 'level': 2 },
          { 'kind': 'block', 'type': 'cada_ms', 'level': 2 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_MATEMATICAS}', 'colour': '#4f86c2', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'math_number', 'level': 1 },
          { 'kind': 'block', 'type': 'math_arithmetic', 'level': 2 },
          { 'kind': 'block', 'type': 'math_single', 'level': 2 },
          { 'kind': 'block', 'type': 'math_random_int', 'level': 2 },
          { 'kind': 'block', 'type': 'math_modulo', 'level': 3 },
          { 'kind': 'block', 'type': 'math_constrain', 'level': 3 },
          { 'kind': 'block', 'type': 'map_value', 'level': 3 },
          { 'kind': 'block', 'type': 'map_value_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'math_number_property', 'level': 3 },
          { 'kind': 'block', 'type': 'random_seed', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_MUSICA}', 'colour': '160', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'tone_output_basic', 'level': 2 },
          { 'kind': 'block', 'type': 'tone_duration_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'tone_output_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'tone_duration_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'no_tone_output_advanced', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_SONIDO_R4}', 'colour': '160', 'level': 2,
        'boardFilter': /^arduino:renesas_uno/,
        'contents': [
          { 'kind': 'block', 'type': 'dac_tone', 'level': 2 },
          { 'kind': 'block', 'type': 'dac_silencio', 'level': 2 },
          { 'kind': 'block', 'type': 'dfplayer_create', 'level': 3 },
          { 'kind': 'block', 'type': 'dfplayer_play', 'level': 3 },
          { 'kind': 'block', 'type': 'dfplayer_volume', 'level': 3 },
          { 'kind': 'block', 'type': 'dfplayer_stop', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_SERIAL}', 'colour': '20', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'serial_begin', 'level': 2 },
          { 'kind': 'block', 'type': 'serial_begin_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_print', 'level': 2 },
          { 'kind': 'block', 'type': 'serial_println', 'level': 1 },
          { 'kind': 'block', 'type': 'serial_available', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_read', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_parse_int', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_parse_float', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_read_string', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_read_line', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_read_latest', 'level': 3 },
          { 'kind': 'block', 'type': 'serial_write', 'level': 3 }
        ]},
      { 'kind': 'sep' },
      // ── SECCIÓN 3: VARIABLES (Arduino Reference) ──
      { 'kind': 'category', 'name': '%{BKY_CAT_VARIABLES}', 'colour': '#db743a', 'level': 3,
        'contents': [
          { 'kind': 'block', 'type': 'variable_global', 'level': 3 },
          { 'kind': 'block', 'type': 'variable_declare', 'level': 3 },
          { 'kind': 'block', 'type': 'variable_set', 'level': 3 },
          { 'kind': 'block', 'type': 'variable_get', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_ARREGLOS}', 'colour': '#58b5dc', 'level': 3,
        'contents': [
          { 'kind': 'block', 'type': 'array_declare', 'level': 3 },
          { 'kind': 'block', 'type': 'array_get', 'level': 3 },
          { 'kind': 'block', 'type': 'array_set', 'level': 3 },
          { 'kind': 'block', 'type': 'array_length', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_TEXTO}', 'colour': '#c24471', 'level': 3,
        'contents': [
          { 'kind': 'block', 'type': 'text', 'level': 3 },
          { 'kind': 'block', 'type': 'text_join', 'level': 3 },
          { 'kind': 'block', 'type': 'text_print', 'level': 3 },
          { 'kind': 'block', 'type': 'text_length', 'level': 3 },
          { 'kind': 'block', 'type': 'text_to_number', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_FUNCIONES}', 'colour': '#8f6997', 'custom': 'PROCEDURE', 'level': 3 },
      { 'kind': 'sep' },
      // ── SECCIÓN 4: COMPONENTES ──
      { 'kind': 'category', 'name': '%{BKY_CAT_AVANZADO}', 'colour': '180', 'level': 2,
        'contents': [
          { 'kind': 'block', 'type': 'pulse_in_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'pulse_in_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'attach_interrupt_basic', 'level': 1 },
          { 'kind': 'block', 'type': 'attach_interrupt_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'servo_create', 'level': 2 },
          { 'kind': 'block', 'type': 'servo_write', 'level': 2 },
          { 'kind': 'block', 'type': 'servo_write_us', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_create', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_speed', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_step', 'level': 3 },
          { 'kind': 'block', 'type': 'dht_create', 'level': 3 },
          { 'kind': 'block', 'type': 'dht_temp', 'level': 3 },
          { 'kind': 'block', 'type': 'dht_humidity', 'level': 3 },
          { 'kind': 'block', 'type': 'ultrasonic_create', 'level': 2 },
          { 'kind': 'block', 'type': 'ultrasonic_read', 'level': 2 },
          { 'kind': 'block', 'type': 'lcd_create', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_i2c_create', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_print', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_set_cursor', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_clear', 'level': 3 }
        ]},
            { 'kind': 'category', 'name': '%{BKY_CAT_SENSORES}', 'colour': '80', 'level': 2,
        'contents': [
          { 'kind': 'block', 'type': 'dht_create', 'level': 3 },
          { 'kind': 'block', 'type': 'dht_create_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'dht_temp', 'level': 3 },
          { 'kind': 'block', 'type': 'dht_humidity', 'level': 3 },
          { 'kind': 'block', 'type': 'lm35_temp', 'level': 2 },
          { 'kind': 'block', 'type': 'adc_resolucion', 'level': 3 },
          { 'kind': 'block', 'type': 'ultrasonic_create', 'level': 2 },
          { 'kind': 'block', 'type': 'ultrasonic_create_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'ultrasonic_read', 'level': 2 },
          { 'kind': 'block', 'type': 'hw201_detecta', 'level': 3 },
          { 'kind': 'block', 'type': 'hw201_libre', 'level': 3 },
          { 'kind': 'block', 'type': 'hw201_esperar_detecta', 'level': 3 },
          { 'kind': 'block', 'type': 'hw201_esperar_libre', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_PANTALLA}', 'colour': '340', 'level': 3,
        'contents': [
          { 'kind': 'block', 'type': 'lcd_create', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_create_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_i2c_create', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_i2c_create_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_print', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_set_cursor', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_set_cursor_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'lcd_clear', 'level': 3 },
          { 'kind': 'block', 'type': 'oled_create', 'level': 2 },
          { 'kind': 'block', 'type': 'oled_clear', 'level': 2 },
          { 'kind': 'block', 'type': 'oled_show', 'level': 2 },
          { 'kind': 'block', 'type': 'oled_pixel', 'level': 3 },
          { 'kind': 'block', 'type': 'oled_text', 'level': 2 },
          { 'kind': 'block', 'type': 'oled_play_animation', 'level': 2 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_SERVO}', 'colour': '300', 'level': 1,
        'contents': [
          { 'kind': 'block', 'type': 'servo_create', 'level': 2 },
          { 'kind': 'block', 'type': 'servo_create_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'servo_write', 'level': 2 },
          { 'kind': 'block', 'type': 'servo_write_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'servo_write_us', 'level': 3 },
          { 'kind': 'block', 'type': 'servo_write_us_advanced', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_MOTOR}', 'colour': '310', 'level': 3,
        'contents': [
          { 'kind': 'block', 'type': 'stepper_create', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_create_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_speed', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_speed_advanced', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_step', 'level': 3 },
          { 'kind': 'block', 'type': 'stepper_step_advanced', 'level': 3 }
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_AFMOTOR}', 'colour': '310', 'level': 3,
        'custom': 'CAT_AFMOTOR' },
      { 'kind': 'category', 'name': '%{BKY_CAT_MATRIXLED}', 'colour': '35', 'level': 2,
        'boardFilter': /^arduino:renesas_uno/,
        'contents': [
          { 'kind': 'block', 'type': 'matrix_init', 'level': 2 },
          { 'kind': 'block', 'type': 'matrix_show_icon', 'level': 2 },
          { 'kind': 'block', 'type': 'matrix_play_animation', 'level': 2 },
          { 'kind': 'block', 'type': 'matrix_clear', 'level': 2 },
          { 'kind': 'block', 'type': 'matrix_sequence_done', 'level': 3 },
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_MAX7219}', 'colour': '35', 'level': 2,
        'contents': [
          { 'kind': 'block', 'type': 'max7219_create', 'level': 2 },
          { 'kind': 'block', 'type': 'max7219_set_led', 'level': 2 },
          { 'kind': 'block', 'type': 'max7219_clear', 'level': 2 },
          { 'kind': 'block', 'type': 'max7219_set_brightness', 'level': 3 },
          { 'kind': 'block', 'type': 'max7219_draw_frame', 'level': 2 },
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_DIRECT}', 'colour': '35', 'level': 2,
        'contents': [
          { 'kind': 'block', 'type': 'matrixdirect_create', 'level': 2 },
          { 'kind': 'block', 'type': 'matrixdirect_show', 'level': 2 },
          { 'kind': 'block', 'type': 'matrixdirect_clear', 'level': 2 },
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_WIFI}', 'colour': '210', 'level': 3,
        'boardFilter': /^arduino:renesas_uno:unor4wifi/,
        'contents': [
          { 'kind': 'block', 'type': 'wifi_connect', 'level': 3 },
          { 'kind': 'block', 'type': 'wifi_access_point', 'level': 3 },
          { 'kind': 'block', 'type': 'webserver_begin', 'level': 3 },
          { 'kind': 'block', 'type': 'webserver_serve', 'level': 3 },
          { 'kind': 'block', 'type': 'webserver_serve_file', 'level': 3 },
          { 'kind': 'block', 'type': 'webserver_on', 'level': 3 },
          { 'kind': 'block', 'type': 'webserver_respond', 'level': 3 },
          { 'kind': 'block', 'type': 'webserver_query', 'level': 3 },
          { 'kind': 'block', 'type': 'webserver_body', 'level': 3 },
          { 'kind': 'block', 'type': 'wifi_ip', 'level': 3 },
          { 'kind': 'block', 'type': 'wifi_connected', 'level': 3 },
          { 'kind': 'block', 'type': 'wifi_rssi', 'level': 3 },
          { 'kind': 'block', 'type': 'wifi_mac', 'level': 3 },
        ]},
      { 'kind': 'category', 'name': '%{BKY_CAT_WEBSOCKET}', 'colour': '230', 'level': 3,
        'boardFilter': /^arduino:renesas_uno:unor4wifi/,
        'contents': [
          { 'kind': 'block', 'type': 'websocket_begin', 'level': 3 },
          { 'kind': 'block', 'type': 'websocket_on_message', 'level': 3 },
          { 'kind': 'block', 'type': 'websocket_send', 'level': 3 },
          { 'kind': 'block', 'type': 'websocket_message', 'level': 3 },
          { 'kind': 'block', 'type': 'websocket_connected', 'level': 3 },
          { 'kind': 'block', 'type': 'salida_atender_mensaje', 'level': 3 },
          { 'kind': 'block', 'type': 'salidas_estado_texto', 'level': 3 },
        ]},
      { 'kind': 'search', 'name': '%{BKY_CAT_BUSCAR}', 'contents': [] }
    ]
  };

  // ═══ Categoría del shield: solo con el include puesto ═════
  // Sin `library_include` con AFMotor_R4.h la categoría queda vacía y solo
  // agrega ruido al panel, así que se quita del toolbox.
  if (options.withAfmotor === false) {
    toolbox.contents = toolbox.contents.filter(cat => cat.custom !== 'CAT_AFMOTOR');
  }

  // ═══ Filtrar por placa ═════════════════════
  // Categorías con boardFilter: solo visibles si el FQBN coincide
  if (fqbn) {
    toolbox.contents = toolbox.contents.filter(cat => {
      if (cat.kind === 'sep' || cat.kind === 'search') return true;
      if (cat.boardFilter) {
        return cat.boardFilter.test(fqbn);
      }
      return true;
    });
  }

  // ═══ Filtrar por nivel ═════════════════════
  // Elimina categorías completas cuyo nivel > currentLevel,
  // y dentro de categorías visibles, oculta bloques de nivel superior.
  if (currentLevel < 3) {
    toolbox.contents = toolbox.contents
      .filter(cat => {
        // Sep preservar, search preservar
        if (cat.kind === 'sep' || cat.kind === 'search') return true;
        // Categoría: mantener si tiene nivel <= currentLevel o no tiene nivel
        return !cat.level || cat.level <= currentLevel;
      })
      .map(cat => {
        if (cat.contents && Array.isArray(cat.contents)) {
          cat.contents = cat.contents.filter(block => {
            return !block.level || block.level <= currentLevel;
          });
        }
        return cat;
      });

    // Limpiar categorías vacías
    toolbox.contents = toolbox.contents.filter(cat => {
      if (cat.kind === 'sep' || cat.kind === 'search') return true;
      if (cat.contents && cat.contents.length === 0) return false;
      return true;
    });
  }

  return toolbox;
}

// Dummy export para evitar que Vite haga tree-shaking del side-effect
export const _arduinoBlocksDefined = true;

