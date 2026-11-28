/**
 * ArduBlock — Generador de Código C++ para Arduino
 */

import * as Blockly from 'blockly';
import { oledDriverCode, oledAnimCode } from './blocks/oled.js';
import { animacionesPropias, desdeBase64, toCArray } from './oled-animations.js';

const cppGenerator = new Blockly.Generator('CPP');
export { cppGenerator };

cppGenerator.nameDB_ = new Blockly.Names('_');

cppGenerator.ORDER_ATOMIC         = 0;
cppGenerator.ORDER_UNARY          = 2;
cppGenerator.ORDER_MULTIPLICATIVE = 3;
cppGenerator.ORDER_ADDITIVE       = 4;
cppGenerator.ORDER_RELATIONAL     = 5;
cppGenerator.ORDER_EQUALITY       = 6;
cppGenerator.ORDER_LOGICAL_AND    = 7;
cppGenerator.ORDER_LOGICAL_OR     = 8;
cppGenerator.ORDER_ASSIGNMENT     = 1.1;
cppGenerator.ORDER_NONE           = 99;

cppGenerator.INDENT = '  ';

cppGenerator.init = function(_workspace) {};

cppGenerator.scrub_ = function(block, code, thisOnly) {
  const nextBlock = block.getNextBlock();
  if (nextBlock && !thisOnly) {
    return code + '\n' + cppGenerator.blockToCode(nextBlock);
  }
  return code;
};

import { registerGenerators as regEstructura } from './blocks/estructura.js';
import { registerGenerators as regDigital }    from './blocks/digital.js';
import { registerGenerators as regAnaloga }    from './blocks/analoga.js';
import { registerGenerators as regAvanzada }   from './blocks/avanzada.js';
import { registerGenerators as regTiempo }     from './blocks/tiempo.js';
import { registerGenerators as regSerial }     from './blocks/serial.js';
import { registerGenerators as regServo }      from './blocks/servo.js';
import { registerGenerators as regLcd }        from './blocks/lcd.js';
import { registerGenerators as regSensores, buildAdc }   from './blocks/sensores.js';
import { registerGenerators as regMotor }      from './blocks/motor.js';
import { registerGenerators as regMatematicas } from './blocks/matematicas.js';
import { registerGenerators as regVariables }  from './blocks/variables.js';
import { registerGenerators as regArrays }     from './blocks/arrays.js';
import { registerGenerators as regBucles }     from './blocks/bucles.js';
import { registerGenerators as regAfmotor }    from './blocks/afmotor.js';
import { registerGenerators as regLedmatrix,
         MATRIX_FRAMES, MATRIX_ANIMATIONS,
         ANIMACIONES_DIFERIDAS } from './blocks/ledmatrix.js';
import { registerGenerators as regMax7219,
         MAX7219_FRAMES } from './blocks/max7219.js';
import { registerGenerators as regMatrixdirect } from './blocks/matrixdirect.js';
import { registerGenerators as regOled } from './blocks/oled.js';
import { registerGenerators as regText } from './blocks/text.js';
import { registerGenerators as regWifi, buildWebServer } from './blocks/wifi.js';
import { registerGenerators as regWebsocket, buildWebSocket } from './blocks/websocket.js';
import { registerGenerators as regSalidas, buildSalidas } from './blocks/salidas.js';
import { registerGenerators as regAudio, buildAudio } from './blocks/audio.js';

regEstructura(cppGenerator);
regDigital(cppGenerator);
regAnaloga(cppGenerator);
regAvanzada(cppGenerator);
regTiempo(cppGenerator);
regSerial(cppGenerator);
regServo(cppGenerator);
regLcd(cppGenerator);
regSensores(cppGenerator);
regMotor(cppGenerator);
regMatematicas(cppGenerator);
regVariables(cppGenerator);
regText(cppGenerator);
regArrays(cppGenerator);
regBucles(cppGenerator);
regAfmotor(cppGenerator);
regLedmatrix(cppGenerator);
regMax7219(cppGenerator);
regMatrixdirect(cppGenerator);
regOled(cppGenerator);
regWifi(cppGenerator);
regWebsocket(cppGenerator);
regSalidas(cppGenerator);
regAudio(cppGenerator);

// ═══ Alias de nombres anteriores al split basic/advanced ═══
// tone_output, tone_duration, no_tone_output, pulse_in y attach_interrupt
// siguen definidos como bloques y aparecen en el validador, y los proyectos
// guardados antes del split los usan. Sin generador propio, Blockly lanzaba
// "does not know how to generate code" al abrirlos.
const _aliasGeneradores = {
  tone_output: 'tone_output_basic',
  tone_duration: 'tone_duration_basic',
  pulse_in: 'pulse_in_basic',
  attach_interrupt: 'attach_interrupt_basic',
};
for (const [viejo, nuevo] of Object.entries(_aliasGeneradores)) {
  if (!cppGenerator.forBlock[viejo] && cppGenerator.forBlock[nuevo]) {
    cppGenerator.forBlock[viejo] = cppGenerator.forBlock[nuevo];
  }
}

// no_tone_output guarda el pin en un campo, no en un input: el generador
// _advanced no le sirve.
cppGenerator.forBlock['no_tone_output'] = function(block) {
  const pin = block.getFieldValue('PIN') || '8';
  return 'noTone(' + pin + ');\n';
};

// tone_duration mezcla un pin fijo con frecuencia y duración variables: no
// encaja ni en el generador _basic (lee los tres como campos) ni en el
// _advanced (lee el pin como input).
cppGenerator.forBlock['tone_duration'] = function(block) {
  const pin  = block.getFieldValue('PIN') || '8';
  const freq = cppGenerator.valueToCode(block, 'FREQ', cppGenerator.ORDER_ATOMIC) || '440';
  const dur  = cppGenerator.valueToCode(block, 'DURATION', cppGenerator.ORDER_ATOMIC) || '500';
  return 'tone(' + pin + ', ' + freq + ', ' + dur + ');\n';
};

// ═══ Generadores built-in de Blockly ═══════════

// ── controls_for (for loop con índices) ───────
cppGenerator.forBlock['controls_for'] = function(block) {
  const varName = cppGenerator.nameDB_.getName(
    block.getFieldValue('VAR'), 'VARIABLE'
  );
  const from = cppGenerator.valueToCode(block, 'FROM',
    cppGenerator.ORDER_NONE) || '0';
  const to = cppGenerator.valueToCode(block, 'TO',
    cppGenerator.ORDER_NONE) || '0';
  const by = cppGenerator.valueToCode(block, 'BY',
    cppGenerator.ORDER_NONE) || '1';
  const branch = cppGenerator.statementToCode(block, 'DO');

  let code = 'for (int ' + varName + ' = ' + from + '; '
           + varName + ' <= ' + to + '; '
           + varName + ' += ' + by + ') {\n';
  code += branch || '  //\n';
  code += '}\n';
  return code;
};

// ── math_number ──────────────────────────────
cppGenerator.forBlock['math_number'] = function(block) {
  const num = Number(block.getFieldValue('NUM'));
  const code = String(num);
  return [code, cppGenerator.ORDER_ATOMIC];
};

// ── math_arithmetic ──────────────────────────
cppGenerator.forBlock['math_arithmetic'] = function(block) {
  const op = block.getFieldValue('OP');
  const orderMap = {
    'ADD': cppGenerator.ORDER_ADDITIVE,
    'MINUS': cppGenerator.ORDER_ADDITIVE,
    'MULTIPLY': cppGenerator.ORDER_MULTIPLICATIVE,
    'DIVIDE': cppGenerator.ORDER_MULTIPLICATIVE,
    'POWER': cppGenerator.ORDER_UNARY  // pow() is a function call
  };
  const opSymbolMap = {
    'ADD': ' + ', 'MINUS': ' - ', 'MULTIPLY': ' * ',
    'DIVIDE': ' / ', 'POWER': ' ^ '
  };
  const order = orderMap[op];
  const lhs = cppGenerator.valueToCode(block, 'A', order);
  const rhs = cppGenerator.valueToCode(block, 'B', order);

  if (op === 'POWER') {
    // Arduino doesn't have ^ for power. Use pow().
    return ['pow(' + lhs + ', ' + rhs + ')', cppGenerator.ORDER_ATOMIC];
  }

  return [lhs + opSymbolMap[op] + rhs, order];
};

// ── math_number_property ─────────────────────
cppGenerator.forBlock['math_number_property'] = function(block) {
  const num = cppGenerator.valueToCode(block, 'NUMBER_TO_CHECK', cppGenerator.ORDER_MULTIPLICATIVE);
  const prop = block.getFieldValue('PROPERTY');
  switch (prop) {
    case 'EVEN':  return [num + ' % 2 == 0', cppGenerator.ORDER_EQUALITY];
    case 'ODD':   return [num + ' % 2 == 1', cppGenerator.ORDER_EQUALITY];
    case 'PRIME':
      cppGenerator._needsIsPrime = true;
      return ['isPrime(' + num + ')', cppGenerator.ORDER_ATOMIC];
    case 'WHOLE': return [num + ' == (int)(' + num + ')', cppGenerator.ORDER_EQUALITY];
    case 'POSITIVE': return [num + ' > 0', cppGenerator.ORDER_RELATIONAL];
    case 'NEGATIVE': return [num + ' < 0', cppGenerator.ORDER_RELATIONAL];
    case 'DIVISIBLE_BY': {
      const div = cppGenerator.valueToCode(block, 'DIVISOR', cppGenerator.ORDER_MULTIPLICATIVE);
      return [num + ' % ' + div + ' == 0', cppGenerator.ORDER_EQUALITY];
    }
  }
  return ['0', cppGenerator.ORDER_ATOMIC];
};

// ── logic_boolean ────────────────────────────
cppGenerator.forBlock['logic_boolean'] = function(block) {
  return [block.getFieldValue('BOOL') === 'TRUE' ? 'true' : 'false',
          cppGenerator.ORDER_ATOMIC];
};

// ── logic_compare ────────────────────────────
cppGenerator.forBlock['logic_compare'] = function(block) {
  const op = block.getFieldValue('OP');
  const opMap = {
    'EQ': ' == ', 'NEQ': ' != ', 'LT': ' < ',
    'LTE': ' <= ', 'GT': ' > ', 'GTE': ' >= '
  };
  const order = (op === 'EQ' || op === 'NEQ')
    ? cppGenerator.ORDER_EQUALITY
    : cppGenerator.ORDER_RELATIONAL;
  const lhs = cppGenerator.valueToCode(block, 'A', order);
  const rhs = cppGenerator.valueToCode(block, 'B', order);
  return [lhs + opMap[op] + rhs, order];
};

// ── logic_operation ──────────────────────────
cppGenerator.forBlock['logic_operation'] = function(block) {
  const op = block.getFieldValue('OP');
  const order = (op === 'AND')
    ? cppGenerator.ORDER_LOGICAL_AND
    : cppGenerator.ORDER_LOGICAL_OR;
  const lhs = cppGenerator.valueToCode(block, 'A', order);
  const rhs = cppGenerator.valueToCode(block, 'B', order);
  return [lhs + (op === 'AND' ? ' && ' : ' || ') + rhs, order];
};

// ── logic_negate ─────────────────────────────
cppGenerator.forBlock['logic_negate'] = function(block) {
  const val = cppGenerator.valueToCode(block, 'BOOL', cppGenerator.ORDER_UNARY);
  return ['!' + val, cppGenerator.ORDER_UNARY];
};

// ── controls_if ──────────────────────────────
cppGenerator.forBlock['controls_if'] = function(block) {
  let code = '';
  let n = 0;
  let cond, branch;

  do {
    cond = cppGenerator.valueToCode(block, 'IF' + n, cppGenerator.ORDER_NONE);
    branch = cppGenerator.statementToCode(block, 'DO' + n);
    if (!cond) cond = 'false';

    code += (n === 0 ? 'if (' : ' else if (') + cond + ') {\n';
    code += branch || '  //\n';
    code += '}';
    n++;
  } while (block.getInput('IF' + n));

  if (block.getInput('ELSE') || n === 0) {
    branch = cppGenerator.statementToCode(block, 'ELSE');
    code += ' else {\n' + (branch || '  //\n') + '}';
  }

  return code + '\n';
};

// ── controls_repeat_ext (for loop) ───────────
cppGenerator.forBlock['controls_repeat_ext'] = function(block) {
  const times = cppGenerator.valueToCode(block, 'TIMES', cppGenerator.ORDER_NONE) || '1';
  const branch = cppGenerator.statementToCode(block, 'DO');
  const loopVar = cppGenerator.nameDB_.getDistinctName('i', 'VARIABLE');
  let code = 'for (int ' + loopVar + ' = 0; ' + loopVar + ' < ' + times + '; ' + loopVar + '++) {\n';
  code += branch || '  //\n';
  code += '}\n';
  return code;
};

// ── controls_whileUntil ──────────────────────
cppGenerator.forBlock['controls_whileUntil'] = function(block) {
  const mode = block.getFieldValue('MODE');
  const cond = cppGenerator.valueToCode(block, 'BOOL', cppGenerator.ORDER_NONE) || 'false';
  const branch = cppGenerator.statementToCode(block, 'DO');

  if (mode === 'UNTIL') {
    // until → while (!cond)
    let code = 'while (!(' + cond + ')) {\n';
    code += branch || '  //\n';
    code += '}\n';
    return code;
  }

  let code = 'while (' + cond + ') {\n';
  code += branch || '  //\n';
  code += '}\n';
  return code;
};

// ── controls_flow_statements (break / continue) ─
cppGenerator.forBlock['controls_flow_statements'] = function(block) {
  const flow = block.getFieldValue('FLOW');
  return (flow === 'CONTINUE' ? 'continue;' : 'break;') + '\n';
};

// ── logic_ternary (condición ? a : b) ────────
cppGenerator.forBlock['logic_ternary'] = function(block) {
  const cond = cppGenerator.valueToCode(block, 'IF', cppGenerator.ORDER_NONE) || 'false';
  const then = cppGenerator.valueToCode(block, 'THEN', cppGenerator.ORDER_NONE) || '0';
  const otherwise = cppGenerator.valueToCode(block, 'ELSE', cppGenerator.ORDER_NONE) || '0';
  // Paréntesis propios: el operador condicional tiene precedencia baja en C++.
  return ['(' + cond + ' ? ' + then + ' : ' + otherwise + ')', cppGenerator.ORDER_ATOMIC];
};

// ── variables_get ────────────────────────────
cppGenerator.forBlock['variables_get'] = function(block) {
  // Usar nombre amigable, no el interno ofuscado de Blockly
  const name = block.getField('VAR')?.getText() || block.getFieldValue('VAR');
  return [name, cppGenerator.ORDER_ATOMIC];
};

// ── variables_set ────────────────────────────
cppGenerator.forBlock['variables_set'] = function(block) {
  const name = block.getField('VAR')?.getText() || block.getFieldValue('VAR');
  const value = cppGenerator.valueToCode(block, 'VALUE', cppGenerator.ORDER_ASSIGNMENT);
  return name + ' = ' + value + ';\n';
};

// ── text (string literal) ────────────────────
cppGenerator.forBlock['text'] = function(block) {
  const text = block.getFieldValue('TEXT');
  return ['"' + text.replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"',
          cppGenerator.ORDER_ATOMIC];
};

// ── text_join ────────────────────────────────
cppGenerator.forBlock['text_join'] = function(block) {
  const n = block.itemCount_;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const val = cppGenerator.valueToCode(block, 'ADD' + i, cppGenerator.ORDER_ADDITIVE);
    parts.push('String(' + val + ')');
  }
  return [parts.join(' + '), cppGenerator.ORDER_ADDITIVE];
};

// ── text_print (lo mapeamos a Serial.println) ─
cppGenerator.forBlock['text_print'] = function(block) {
  const text = cppGenerator.valueToCode(block, 'TEXT', cppGenerator.ORDER_NONE) || '""';
  return 'Serial.println(' + text + ');\n';
};

// ── text_length ──────────────────────────────
cppGenerator.forBlock['text_length'] = function(block) {
  const val = cppGenerator.valueToCode(block, 'VALUE', cppGenerator.ORDER_ATOMIC);
  return [val + '.length()', cppGenerator.ORDER_ATOMIC];
};

// ── math_modulo ──────────────────────────────
cppGenerator.forBlock['math_modulo'] = function(block) {
  const lhs = cppGenerator.valueToCode(block, 'DIVIDEND', cppGenerator.ORDER_MULTIPLICATIVE);
  const rhs = cppGenerator.valueToCode(block, 'DIVISOR', cppGenerator.ORDER_MULTIPLICATIVE);
  return [lhs + ' % ' + rhs, cppGenerator.ORDER_MULTIPLICATIVE];
};

// ── math_random_int ──────────────────────────
cppGenerator.forBlock['math_random_int'] = function(block) {
  const from = cppGenerator.valueToCode(block, 'FROM', cppGenerator.ORDER_NONE);
  const to   = cppGenerator.valueToCode(block, 'TO', cppGenerator.ORDER_NONE);
  return ['random(' + from + ', ' + to + ' + 1)', cppGenerator.ORDER_ATOMIC];
};

// ── math_constrain ───────────────────────────
cppGenerator.forBlock['math_constrain'] = function(block) {
  const val = cppGenerator.valueToCode(block, 'VALUE', cppGenerator.ORDER_NONE);
  const low = cppGenerator.valueToCode(block, 'LOW', cppGenerator.ORDER_NONE);
  const high = cppGenerator.valueToCode(block, 'HIGH', cppGenerator.ORDER_NONE);
  return ['constrain(' + val + ', ' + low + ', ' + high + ')', cppGenerator.ORDER_ATOMIC];
};

// ── math_single (trig, sqrt etc) ─────────────
cppGenerator.forBlock['math_single'] = function(block) {
  const op = block.getFieldValue('OP');
  const arg = cppGenerator.valueToCode(block, 'NUM', cppGenerator.ORDER_NONE);
  const funcMap = {
    'ROOT': 'sqrt', 'ABS': 'abs', 'NEG': '-', 'LN': 'log',
    'LOG10': 'log10', 'EXP': 'exp', 'POW10': 'pow10',
    'SIN': 'sin', 'COS': 'cos', 'TAN': 'tan',
    'ASIN': 'asin', 'ACOS': 'acos', 'ATAN': 'atan'
  };
  // pow10() no existe en AVR libc — usar pow(10.0, x)
  if (op === 'POW10') {
    return ['pow(10.0, ' + arg + ')', cppGenerator.ORDER_ATOMIC];
  }
  const func = funcMap[op] || op.toLowerCase();
  if (func === '-') {
    return ['-' + arg, cppGenerator.ORDER_UNARY];
  }
  return [func + '(' + arg + ')', cppGenerator.ORDER_ATOMIC];
};


// ── Funciones (procedures) ─────────────────────
// Las definiciones se acumulan para emitirlas al
// principio del sketch (scope global, antes de setup).

cppGenerator.forBlock['procedures_defnoreturn'] = function(block) {
  const name = block.getFieldValue('NAME') || 'miFuncion';
  const body = cppGenerator.statementToCode(block, 'STACK') || '  //\n';

  let params = [];
  try {
    const model = block.getProcedureModel?.();
    if (model) {
      const procParams = model.getParameters?.() || [];
      params = procParams.map(p => {
        const pName = p.getName?.() || 'p';
        const types = p.getTypes?.() || [];
        const cppType = (types[0]) || 'int';
        return cppType + ' ' + pName;
      });
    }
  } catch (_) { /* sin modelo, sin params */ }

  cppGenerator._procedureDefs = cppGenerator._procedureDefs || [];
  cppGenerator._procedureDefs.push({
    name, params: params.join(', '), body, returnType: 'void'
  });
  return '';
};

cppGenerator.forBlock['procedures_defreturn'] = function(block) {
  const name = block.getFieldValue('NAME') || 'miFuncion';
  const body = cppGenerator.statementToCode(block, 'STACK') || '  //\n';
  const retVal = cppGenerator.valueToCode(block, 'RETURN', cppGenerator.ORDER_NONE) || '0';

  let params = [];
  try {
    const model = block.getProcedureModel?.();
    if (model) {
      const procParams = model.getParameters?.() || [];
      params = procParams.map(p => {
        const pName = p.getName?.() || 'p';
        const types = p.getTypes?.() || [];
        const cppType = (types[0]) || 'int';
        return cppType + ' ' + pName;
      });
    }
  } catch (_) { /* sin modelo, sin params */ }

  cppGenerator._procedureDefs = cppGenerator._procedureDefs || [];
  cppGenerator._procedureDefs.push({
    name,
    params: params.join(', '),
    body: body + '  return ' + retVal + ';\n',
    returnType: 'int'
  });
  return '';
};

cppGenerator.forBlock['procedures_callnoreturn'] = function(block) {
  const name = block.getFieldValue('NAME') || 'miFuncion';
  let args = [];
  try {
    const model = block.getProcedureModel?.();
    if (model) {
      const procParams = model.getParameters?.() || [];
      args = procParams.map((_, i) => {
        return cppGenerator.valueToCode(block, 'ARG' + i, cppGenerator.ORDER_NONE) || '0';
      });
    }
  } catch (_) { /* sin modelo, sin args */ }
  return name + '(' + args.join(', ') + ');\n';
};

cppGenerator.forBlock['procedures_callreturn'] = function(block) {
  const name = block.getFieldValue('NAME') || 'miFuncion';
  let args = [];
  try {
    const model = block.getProcedureModel?.();
    if (model) {
      const procParams = model.getParameters?.() || [];
      args = procParams.map((_, i) => {
        return cppGenerator.valueToCode(block, 'ARG' + i, cppGenerator.ORDER_NONE) || '0';
      });
    }
  } catch (_) { /* sin modelo, sin args */ }
  return [name + '(' + args.join(', ') + ')', cppGenerator.ORDER_ATOMIC];
};

// ── procedures_ifreturn (salida anticipada) ───
// Sirve en funciones void y con retorno: el bloque trae el input VALUE solo
// cuando el procedimiento declara retorno.
cppGenerator.forBlock['procedures_ifreturn'] = function(block) {
  const cond = cppGenerator.valueToCode(block, 'CONDITION', cppGenerator.ORDER_NONE) || 'false';
  const hasValue = Boolean(block.getInput('VALUE'));
  const retorno = hasValue
    ? 'return ' + (cppGenerator.valueToCode(block, 'VALUE', cppGenerator.ORDER_NONE) || '0') + ';'
    : 'return;';
  return 'if (' + cond + ') { ' + retorno + ' }\n';
};


/** Indenta con dos espacios cada línea que no lo esté ya. */
function indentar(codigo) {
  if (!codigo) return '';
  return codigo
    .split('\n')
    .map(linea => (linea && !linea.startsWith(' ') && !linea.startsWith('\t') ? '  ' + linea : linea))
    .join('\n');
}

export function generateArduinoCode(workspace) {
  let setupBody = '';
  let loopBody = '';
  let globals = '';

  // Resetear estado de ISR + librerías (se llenan durante blockToCode)
  cppGenerator._isrBodies = [];
  cppGenerator._procedureDefs = [];
  cppGenerator._lcdInstances = [];
  cppGenerator._lcdI2cInstances = [];
  cppGenerator._dhtInstances = [];
  cppGenerator._usInstances = [];
  cppGenerator._stepperInstances = [];
  cppGenerator._afmotorDcInstances = [];
  cppGenerator._afmotorStepperInstances = [];
  cppGenerator._needsIsPrime = false;
  cppGenerator._serialReadLineUsed = false;
  cppGenerator._matrixUsed = false;
  cppGenerator._matrixFrameNames = null;
  cppGenerator._matrixAnimNames = null;
  cppGenerator._max7219Used = false;
  cppGenerator._max7219Configs = null;
  cppGenerator._max7219FrameNames = null;
  cppGenerator._directUsed = false;
  cppGenerator._directFrameNames = null;
  cppGenerator._wifiUsed = false;
  cppGenerator._webserverUsed = false;
  cppGenerator._webserverPort = 80;
  cppGenerator._webserverPage = null;
  cppGenerator._webRoutes = [];
  cppGenerator._webRespondUsed = false;
  cppGenerator._websocketUsed = false;
  cppGenerator._oledUsed = false;
  cppGenerator._oledText = false;
  cppGenerator._oledAnimBuiltin = null;
  cppGenerator._oledAnimCustom = null;
  cppGenerator._websocketPort = 81;
  cppGenerator._wsMessageBody = '';
  cppGenerator._salidasUsed = false;
  cppGenerator._salidaMensajeUsed = false;
  cppGenerator._salidaEstadoTextoUsed = false;
  cppGenerator._salidasDecl = [];
  cppGenerator._hw201Pins = [];
  cppGenerator._adcUsed = false;
  cppGenerator._adcBits = 10;
  cppGenerator._cadaN = 0;
  cppGenerator._dfUsed = false;
  cppGenerator._dfPins = null;
  cppGenerator._dacUsed = false;

  // ── Sensor ultrasónico: registrar las instancias antes de recorrer los
  // bloques. El helper lo pide el bloque de lectura, que puede estar en el
  // loop y procesarse antes que su bloque de creación.
  for (const b of workspace.getAllBlocks(false)) {
    if (b.type !== 'ultrasonic_create' && b.type !== 'ultrasonic_create_advanced') continue;
    const name = b.getFieldValue('NAME') || 'us';
    if (cppGenerator._usInstances.some(i => i.name === name)) continue;
    const trig = b.type === 'ultrasonic_create'
      ? b.getFieldValue('TRIG')
      : (cppGenerator.valueToCode(b, 'TRIG', cppGenerator.ORDER_ATOMIC) || '9');
    const echo = b.type === 'ultrasonic_create'
      ? b.getFieldValue('ECHO')
      : (cppGenerator.valueToCode(b, 'ECHO', cppGenerator.ORDER_ATOMIC) || '10');
    cppGenerator._usInstances.push({ name, trig, echo });
  }

  const topBlocks = workspace.getTopBlocks(true);

  // Código de bloques de sentencia que quedaron sueltos: corre al inicio del
  // setup, no fuera de las funciones, donde no compila.
  let setupSueltos = '';

  for (const block of topBlocks) {
    if (block.type === 'arduino_setup') {
      setupBody = cppGenerator.blockToCode(block);
    } else if (block.type === 'arduino_loop') {
      loopBody = cppGenerator.blockToCode(block);
    } else if (block.type.startsWith('procedures_def')) {
      // Las definiciones de funciones van antes de setup.
      globals += cppGenerator.blockToCode(block);
    } else if (block.type === 'variable_global') {
      // Las variables globales se declaran fuera de toda función: dentro de
      // setup el loop no las vería.
      globals += cppGenerator.blockToCode(block);
    } else {
      // Cualquier otro bloque suelto con código de sentencia (los `crear` de
      // librería, por ejemplo) se ejecuta al inicio de setup. Los bloques de
      // valor devuelven un array y se ignoran.
      const code = cppGenerator.blockToCode(block);
      if (typeof code === 'string') setupSueltos += code;
    }
  }

  // Detectar librerías usadas (para generar #include + objetos globales)
  const allBlocks = workspace.getAllBlocks(false);
  const servoNames = new Set();
  const lcdNames = new Set();
  const lcdI2cNames = new Set();
  const dhtNames = new Set();
  const stepperNames = new Set();
  const usNames = new Set();

  const instanciasPorTipo = {
    servo_create: servoNames,
    afmotor_servo_create: servoNames,
    lcd_create: lcdNames,
    lcd_i2c_create: lcdI2cNames,
    dht_create: dhtNames,
    stepper_create: stepperNames,
    ultrasonic_create: usNames,
  };

  for (const b of allBlocks) {
    // Las variantes _advanced declaran la misma instancia y sin el #include
    // el sketch no compila.
    const base = b.type.endsWith('_advanced') ? b.type.slice(0, -'_advanced'.length) : b.type;
    const destino = instanciasPorTipo[base];
    if (!destino) continue;
    const n = (b.getFieldValue('NAME') || '').trim();
    if (n) destino.add(n);
  }

  // ── WiFi (R4): detectar bloques por tipo (scan, igual que servo/lcd) ──
  for (const b of allBlocks) {
    if (b.type === 'wifi_connect' || b.type === 'wifi_access_point' || b.type === 'wifi_ip') {
      cppGenerator._wifiUsed = true;
    }
    if (b.type === 'webserver_begin' || b.type === 'webserver_serve' || b.type === 'webserver_serve_file' || b.type === 'webserver_on') {
      cppGenerator._webserverUsed = true;
    }
    if (b.type === 'websocket_begin' || b.type === 'websocket_on_message' || b.type === 'websocket_send' || b.type === 'websocket_message' || b.type === 'websocket_connected') {
      cppGenerator._websocketUsed = true;
      cppGenerator._wifiUsed = true;
    }
    if (b.type === 'webserver_begin') {
      const p = parseInt(b.getFieldValue('PORT'), 10);
      if (p > 0 && p <= 65535) cppGenerator._webserverPort = p;
    }
  }

  // ── Sonido del R4: DFPlayer y DAC ──
  // Los pines del enlace serie salen del bloque de creación; dos bloques
  // de creación producen un solo objeto y gana el primero.
  for (const b of allBlocks) {
    if (b.type.startsWith('dfplayer_')) {
      cppGenerator._dfUsed = true;
      if (b.type === 'dfplayer_create' && !cppGenerator._dfPins) {
        cppGenerator._dfPins = {
          rx: b.getFieldValue('RX') || '2',
          tx: b.getFieldValue('TX') || '11'
        };
      }
    }
    if (b.type === 'dac_tone' || b.type === 'dac_silencio') {
      cppGenerator._dacUsed = true;
    }
  }

  // ── Salidas nombradas: recolectar las declaraciones ──
  // La tabla sale en el orden del workspace; un nombre repetido conserva la
  // primera declaración, que es la que el validador señala como duplicada.
  const declaradas = [];
  const nombresDeclarados = new Set();
  for (const b of allBlocks) {
    if (b.type !== 'salida_declarar') continue;
    cppGenerator._salidasUsed = true;
    const nombre = (b.getFieldValue('NAME') || '').trim();
    if (!nombre || nombresDeclarados.has(nombre)) continue;
    nombresDeclarados.add(nombre);
    declaradas.push({
      nombre,
      pin: (b.getFieldValue('PIN') || '0').trim() || '0',
      activoBajo: b.getFieldValue('ACTIVO') === 'LOW'
    });
  }

  // ── Recolectar #include: bloque include_header + tabs .h del proyecto ──
  const userIncludes = [];

  // 1. Bloques include_header y library_include del workspace
  for (const b of allBlocks) {
    if (b.type === 'include_header') {
      const file = (b.getFieldValue('FILE') || '').trim();
      if (file) userIncludes.push(file);
    } else if (b.type === 'library_include') {
      const lib = (b.getFieldValue('LIB') || '').trim();
      if (lib) userIncludes.push(lib);
    }
  }

  // 2. Tabs .h/.hpp con contenido (desde TabManager).
  //    .html/.js/.css NO se #include: son datos para webserver_serve_file.
  if (window._tabManager) {
    const tabs = window._tabManager.getTabs();
    for (const tab of tabs) {
      if (tab.content && tab.content.trim() && tab.filename && /\.(h|hpp)$/i.test(tab.filename)) {
        userIncludes.push(tab.filename);
      }
    }
  }

  let sketch = '';

  // ── Includes del proyecto, antes que cualquier declaración ──
  // Un `AF_DCMotor motor1(1);` antes de su `#include` no compila: los
  // encabezados van primero, siempre.
  if (userIncludes.length > 0) {
    const seenIncludes = new Set();
    for (const file of userIncludes) {
      if (seenIncludes.has(file)) continue;
      seenIncludes.add(file);
      sketch += '#include "' + file + '"\n';
    }
    sketch += '\n';
  }

  // ── Sonido del R4: DAC en A0 y DFPlayer Mini ──
  // Aquí solo los encabezados. Las instancias y sus funciones van más abajo:
  // una función definida antes de un #include posterior deja los prototipos
  // que arma Arduino sin el tipo que usan (WiFiClient).
  const audio = (cppGenerator._dfUsed || cppGenerator._dacUsed)
    ? buildAudio({
      dfplayer: cppGenerator._dfUsed,
      dac: cppGenerator._dacUsed,
      pines: cppGenerator._dfPins
    })
    : null;
  if (audio) {
    for (const inc of audio.includes) {
      sketch += '#include <' + inc + '>' + '\n';
    }
  }

  // ── OLED SSD1315 (I2C crudo, sin librerías gráficas) ──
  // El driver va con el sketch: tabla de inicio, búfer por páginas y volcado
  // de las páginas sucias. Es el mismo protocolo del sketch Bad_Apple_Flash.
  if (cppGenerator._oledUsed) {
    sketch += '#include <Wire.h>\n\n';
    sketch += oledDriverCode({ texto: !!cppGenerator._oledText });

    // Animaciones creadas en el editor: la tabla viaja en el sketch, salvo las
    // que se guardaron como tabs .h porque no caben en el .ino.
    if (cppGenerator._oledAnimCustom) {
      let propia = null;
      try {
        const todas = animacionesPropias();
        propia = todas[cppGenerator._oledAnimCustom] || null;
        const enTabs = propia && Array.isArray(propia.arrays) && propia.arrays.length > 0;
        if (propia && propia.b64 && !enTabs) {
          sketch += toCArray(desdeBase64(propia.b64),
            'oled_anim_' + cppGenerator._oledAnimCustom,
            'animación propia ' + cppGenerator._oledAnimCustom);
          sketch += '\n';
        }
      } catch (_) { propia = null; }
    }

    if (cppGenerator._oledAnimBuiltin || cppGenerator._oledAnimCustom) {
      sketch += oledAnimCode();
    }
  }

  // ── Servo ──
  if (servoNames.size > 0) {
    sketch += '#include <Servo.h>\n';
    for (const name of servoNames) {
      sketch += 'Servo ' + name + ';\n';
    }
    sketch += '\n';
  }

  // ── LCD ──
  if (lcdNames.size > 0) {
    sketch += '#include <LiquidCrystal.h>\n';
    for (const inst of cppGenerator._lcdInstances) {
      sketch += 'LiquidCrystal ' + inst.name + '(' + inst.rs + ', ' + inst.en + ', '
                + inst.d4 + ', ' + inst.d5 + ', ' + inst.d6 + ', ' + inst.d7 + ');\n';
    }
    sketch += '\n';
  }

  // ── LCD I2C ──
  if (lcdI2cNames.size > 0) {
    sketch += '#include <LiquidCrystal_I2C.h>\n';
    for (const inst of cppGenerator._lcdI2cInstances) {
      sketch += 'LiquidCrystal_I2C ' + inst.name + '(' + inst.addr + ', ' + inst.cols + ', ' + inst.rows + ');\n';
    }
    sketch += '\n';
  }

  // ── DHT ──
  if (dhtNames.size > 0) {
    sketch += '#include <DHT.h>\n';
    for (const inst of cppGenerator._dhtInstances) {
      sketch += 'DHT ' + inst.name + '(' + inst.pin + ', ' + inst.type + ');\n';
    }
    sketch += '\n';
  }

  // ── Stepper ──
  if (stepperNames.size > 0) {
    sketch += '#include <Stepper.h>\n';
    for (const inst of cppGenerator._stepperInstances) {
      sketch += 'Stepper ' + inst.name + '(' + inst.steps + ', ' + inst.p1 + ', ' + inst.p2 + ', ' + inst.p3 + ', ' + inst.p4 + ');\n';
    }
    sketch += '\n';
  }

  // ── AFMotor DC ──
  if (cppGenerator._afmotorDcInstances.length > 0) {
    for (const inst of cppGenerator._afmotorDcInstances) {
      sketch += 'AF_DCMotor ' + inst.name + '(' + inst.channel + ');\n';
    }
    sketch += '\n';
  }

  // ── AFMotor Stepper ──
  if (cppGenerator._afmotorStepperInstances.length > 0) {
    for (const inst of cppGenerator._afmotorStepperInstances) {
      sketch += 'AF_Stepper ' + inst.name + '(' + inst.steps + ', ' + inst.channel + ');\n';
    }
    sketch += '\n';
  }

  // ── Matriz LED R4 ──
  if (cppGenerator._matrixUsed) {
    sketch += '#include "Arduino_LED_Matrix.h"\n';
    sketch += 'ArduinoLEDMatrix matrix;\n';

    // Emitir frames usados (predefinidos + custom de localStorage)
    const frameNames = cppGenerator._matrixFrameNames;
    if (frameNames && frameNames.size > 0) {
      sketch += '\n';
      // Cargar frames custom una sola vez
      let customFrames = null;
      for (const name of frameNames) {
        let frame = MATRIX_FRAMES[name];
        if (!frame) {
          if (!customFrames) {
            try { customFrames = JSON.parse(typeof localStorage !== 'undefined' ? (localStorage.getItem('ardublock:matrix-frames') || '{}') : '{}'); }
            catch (_) { customFrames = {}; }
          }
          frame = customFrames[name];
        }
        if (frame) {
          sketch += 'const uint32_t frame_' + name + '[] = { '
                  + '0x' + frame[0].toString(16) + ', '
                  + '0x' + frame[1].toString(16) + ', '
                  + '0x' + frame[2].toString(16) + ' };\n';
        }
      }
    }

    // Emitir animaciones usadas (predefinidas + custom de localStorage)
    const animNames = cppGenerator._matrixAnimNames;
    if (animNames && animNames.size > 0) {
      sketch += '\n';
      let customAnims = null;
      for (const name of animNames) {
        let anim = MATRIX_ANIMATIONS[name];

        // Animaciones diferidas: los cuadros llegan de un import aparte. Si el
        // sketch se genera antes de que lleguen, se emite el comentario, se
        // pide la tabla una vez y se vuelve a generar al resolver.
        if (!anim && ANIMACIONES_DIFERIDAS[name]) {
          anim = ANIMACIONES_DIFERIDAS[name].obtener();
          if (!anim) {
            sketch += '// ' + name + ': los cuadros se están cargando; el sketch se regenera al llegar.\n';
            ANIMACIONES_DIFERIDAS[name].cargar().then(() => {
              if (typeof window !== 'undefined' && typeof window.updateCode === 'function') {
                window.updateCode();
              }
            }).catch(() => {});
          }
        }

        if (!anim) {
          if (!customAnims) {
            try { customAnims = JSON.parse(typeof localStorage !== 'undefined' ? (localStorage.getItem('ardublock:matrix-animations') || '{}') : '{}'); }
            catch (_) { customAnims = {}; }
          }
          anim = customAnims[name];
        }
        if (anim) {
          sketch += 'const uint32_t anim_' + name + '[' + anim.length + '][4] = {\n';
          for (let i = 0; i < anim.length; i++) {
            const f = anim[i];
            sketch += '  { 0x' + f[0].toString(16) + ', '
                    + '0x' + f[1].toString(16) + ', '
                    + '0x' + f[2].toString(16) + ', '
                    + f[3] + ' }';
            if (i < anim.length - 1) sketch += ',';
            sketch += '\n';
          }
          sketch += '};\n';
        }
      }
    }

    sketch += '\n';
  }

  // ── Matriz LED MAX7219 ──
  if (cppGenerator._max7219Used) {
    sketch += '#include "LedControl.h"\n';

    // Objeto global: usar la primera config (solo soportamos una por sketch)
    const configs = cppGenerator._max7219Configs || [];
    const cfg = configs.length > 0 ? configs[0] : { din: 12, cs: 10, clk: 11, num: 1 };
    sketch += 'LedControl lc(' + cfg.din + ', ' + cfg.clk + ', ' + cfg.cs + ', ' + cfg.num + ');\n';

    // Emitir frames usados (predefinidos + custom de localStorage)
    const frameNames = cppGenerator._max7219FrameNames;
    if (frameNames && frameNames.size > 0) {
      sketch += '\n';
      let customFrames = null;
      for (const name of frameNames) {
        let frame = MAX7219_FRAMES[name];
        if (!frame) {
          if (!customFrames) {
            try { customFrames = JSON.parse(typeof localStorage !== 'undefined' ? (localStorage.getItem('ardublock:max7219-frames') || '{}') : '{}'); }
            catch (_) { customFrames = {}; }
          }
          frame = customFrames[name];
        }
        if (frame) {
          sketch += 'const byte frame_' + name + '[8] = { ';
          for (let i = 0; i < 8; i++) {
            sketch += '0x' + frame[i].toString(16);
            if (i < 7) sketch += ', ';
          }
          sketch += ' };\n';
        }
      }
    }

    sketch += '\n';
  }

  // ── Matriz LED Directa (sin driver, multiplexado) ──
  if (cppGenerator._directUsed) {
    const configs = cppGenerator._directConfigs || [];
    const cfg = configs.length > 0 ? configs[0] : {
      rows: ['10','11','12','13','14','15','16','17'],
      cols: ['2','3','4','5','6','7','8','9']
    };

    sketch += '// Matriz directa 8×8 — pines configurables\n';
    sketch += 'const byte _md_rows[8] = {' + cfg.rows.join(', ') + '};\n';
    sketch += 'const byte _md_cols[8] = {' + cfg.cols.join(', ') + '};\n\n';

    // Helper de multiplexado
    sketch += 'void _direct_show(const byte frame[8], int duration_ms) {\n';
    sketch += '  unsigned long _start = millis();\n';
    sketch += '  while (millis() - _start < duration_ms) {\n';
    sketch += '    for (int r = 0; r < 8; r++) {\n';
    sketch += '      digitalWrite(_md_rows[r], HIGH);  // activar fila\n';
    sketch += '      for (int c = 0; c < 8; c++) {\n';
    sketch += '        // LOW = LED encendido (cátodo común)\n';
    sketch += '        digitalWrite(_md_cols[c], (frame[r] & (1 << (7 - c))) ? LOW : HIGH);\n';
    sketch += '      }\n';
    sketch += '      delayMicroseconds(500);\n';
    sketch += '      digitalWrite(_md_rows[r], LOW);   // desactivar fila\n';
    sketch += '    }\n';
    sketch += '  }\n';
    sketch += '}\n\n';

    // Emitir frames usados
    const frameNames = cppGenerator._directFrameNames;
    if (frameNames && frameNames.size > 0) {
      let customFrames = null;
      for (const name of frameNames) {
        let frame = MAX7219_FRAMES[name];
        if (!frame) {
          if (!customFrames) {
            try { customFrames = JSON.parse(typeof localStorage !== 'undefined' ? (localStorage.getItem('ardublock:direct-frames') || '{}') : '{}'); }
            catch (_) { customFrames = {}; }
          }
          frame = customFrames[name];
        }
        if (frame) {
          sketch += 'const byte frame_' + name + '[8] = { ';
          for (let i = 0; i < 8; i++) {
            sketch += '0x' + frame[i].toString(16);
            if (i < 7) sketch += ', ';
          }
          sketch += ' };\n';
        }
      }
      sketch += '\n';
    }

    sketch += '\n';
  }

  // ── WiFi (R4) ──
  if (cppGenerator._wifiUsed || cppGenerator._webserverUsed) {
    sketch += '#include <WiFiS3.h>\n';
    if (cppGenerator._webserverUsed) {
      sketch += 'WiFiServer server(' + (cppGenerator._webserverPort || 80) + ');\n';
    }
    sketch += '\n';
  }

  // ── Servidor web unificado: helpers + loop de atención ──
  // Con WebSocket en el proyecto, las dos cosas comparten un solo puerto y un
  // solo WiFiServer: el módulo tiene cuatro sockets y dos servidores se pisan.
  const compartido = cppGenerator._webserverUsed && cppGenerator._websocketUsed;
  let webLoop = '';
  if (cppGenerator._webserverUsed) {
    const web = buildWebServer(cppGenerator._webserverPage, cppGenerator._webRoutes,
      {
        diag: cppGenerator._websocketUsed,
        salidas: cppGenerator._salidasUsed,
        websocket: compartido
      });
    sketch += web.helpers;
    webLoop = web.loop;
  }

  // ── WebSocket: globals + helpers + loop ──
  let wsLoop = '';
  if (cppGenerator._websocketUsed) {
    const ws = buildWebSocket(cppGenerator._websocketPort, cppGenerator._wsMessageBody,
      { compartido });
    sketch += ws.globals;
    sketch += ws.helpers;
    wsLoop = ws.loop;
  }

  // ── Sonido del R4: instancias, enlace serie y funciones ──
  if (audio) {
    sketch += audio.globals;
    sketch += audio.helpers;
  }

  // ── Salidas nombradas: tabla + funciones de estado ──
  if (cppGenerator._salidasUsed) {
    const sal = buildSalidas(declaradas, {
      mensajes: cppGenerator._salidaMensajeUsed,
      estadoTexto: cppGenerator._salidaEstadoTextoUsed
    });
    sketch += sal.globals;
    sketch += sal.helpers;
  }

  // ── LM35: resolución del ADC y conversión a °C ──
  if (cppGenerator._adcUsed) {
    const adc = buildAdc(cppGenerator._adcBits);
    sketch += adc.globals;
    sketch += adc.helpers;
  }

  // ── Ultrasonic helpers ──
  if (usNames.size > 0) {
    for (const inst of cppGenerator._usInstances) {
      sketch += '// Helper para sensor ultrasónico ' + inst.name + '\n';
      sketch += 'float ' + inst.name + '_read() {\n';
      sketch += '  digitalWrite(' + inst.trig + ', LOW);\n';
      sketch += '  delayMicroseconds(2);\n';
      sketch += '  digitalWrite(' + inst.trig + ', HIGH);\n';
      sketch += '  delayMicroseconds(10);\n';
      sketch += '  digitalWrite(' + inst.trig + ', LOW);\n';
      sketch += '  long duration = pulseIn(' + inst.echo + ', HIGH);\n';
      sketch += '  return duration * 0.034 / 2;\n';
      sketch += '}\n\n';
    }
  }

  // Helper: isPrime() para bloque math_number_property PRIME
  if (cppGenerator._needsIsPrime) {
    sketch += '// Helper — verifica si un número es primo\n';
    sketch += 'bool isPrime(long n) {\n';
    sketch += '  if (n < 2) return false;\n';
    sketch += '  for (long i = 2; i * i <= n; i++) {\n';
    sketch += '    if (n % i == 0) return false;\n';
    sketch += '  }\n';
    sketch += '  return true;\n';
    sketch += '}\n\n';
  }

  // Helper: _ardublock_readLine() — lee línea serial sin \r\n
  if (cppGenerator._serialReadLineUsed) {
    sketch += '// Helper — lee una línea del puerto serial sin \\r\\n\n';
    sketch += 'String _ardublock_readLine() {\n';
    sketch += '  String s = Serial.readStringUntil(\'\\n\');\n';
    sketch += '  s.replace("\\r", "");\n';
    sketch += '  s.replace("\\n", "");\n';
    sketch += '  return s;\n';
    sketch += '}\n\n';
    sketch += '// Helper — descarta buffer y lee la última línea fresca\n';
    sketch += 'String _ardublock_readLatest() {\n';
    sketch += '  while (Serial.available()) Serial.read();\n';
    sketch += '  return _ardublock_readLine();\n';
    sketch += '}\n\n';
  }

  // ── Includes de archivos .h del proyecto ──
  // Se emiten al principio del sketch; este bloque queda sin efecto y se
  // conserva solo como marca del lugar donde estaban antes.

  // Emitir ISR functions (de attach_interrupt)
  if (cppGenerator._isrBodies.length > 0) {
    // Deduplicar por nombre (si hay varios attach_interrupt al mismo pin)
    const seen = new Set();
    for (const isr of cppGenerator._isrBodies) {
      if (seen.has(isr.name)) continue;
      seen.add(isr.name);
      sketch += 'void ' + isr.name + '() {\n';
      sketch += isr.body;
      sketch += '}\n\n';
    }
  }

  // Emitir definiciones de funciones (procedures)
  if (cppGenerator._procedureDefs.length > 0) {
    const seen = new Set();
    for (const fn of cppGenerator._procedureDefs) {
      if (seen.has(fn.name)) continue;
      seen.add(fn.name);
      sketch += fn.returnType + ' ' + fn.name
             + (fn.params ? '(' + fn.params + ')' : '()')
             + ' {\n';
      sketch += fn.body;
      sketch += '}\n\n';
    }
  }

  // ── Sensor de obstáculos HW-201: configurar sus pines como entrada ──
  // El bloque puede vivir dentro del loop; el pinMode va en setup.
  if (cppGenerator._hw201Pins.length > 0) {
    // Un pin_mode_basic del alumno ya configura el pin, con su modo y en el
    // orden que eligió: inyectar otro pinMode antes solo agrega ruido.
    const configurados = new Set(
      workspace.getAllBlocks(false)
        .filter(b => b.type === 'pin_mode_basic')
        .map(b => String(b.getFieldValue('PIN')))
    );
    let init = '';
    for (const pin of [...new Set(cppGenerator._hw201Pins)]) {
      if (configurados.has(String(pin))) continue;
      init += '  pinMode(' + pin + ', INPUT);\n';
    }
    setupBody = init + setupBody;
  }

  // ── Salidas nombradas: configurar sus pines al inicio de setup ──
  // Va antes del código del alumno; si él escribe su propio pinMode después,
  // ese pinMode gana, que es el orden en que corre el sketch.
  if (declaradas.length > 0) {
    setupBody = '  _salidasIniciar();\n' + setupBody;
  }

  // ── LM35: fijar la resolución del ADC antes de la primera lectura ──
  if (cppGenerator._adcUsed) {
    setupBody = '  _adcIniciar();\n' + setupBody;
  }

  // ── Sonido: abrir el enlace del DFPlayer y dejar el DAC en cero ──
  if (cppGenerator._dfUsed || cppGenerator._dacUsed) {
    setupBody = '  _audioIniciar();\n' + setupBody;
  }

  // ── WebSocket con puerto propio: arrancar su servidor ──
  // Con servidor web en el proyecto comparten puerto y no hay segundo servidor.
  if (cppGenerator._websocketUsed && !compartido) {
    setupBody = '  _wsServer.begin();\n' + setupBody;
  }

  // ── Matriz LED R4: auto-inyectar begin() en setup ──
  if (cppGenerator._matrixUsed) {
    const beginStmt = '  matrix.begin();\n';
    if (setupBody && !setupBody.includes('matrix.begin()')) {
      setupBody = beginStmt + setupBody;
    } else if (!setupBody) {
      setupBody = beginStmt;
    }
  }

  // ── Matriz LED MAX7219: auto-inyectar init en setup ──
  if (cppGenerator._max7219Used && setupBody && !setupBody.includes('lc.shutdown')) {
    const configs = cppGenerator._max7219Configs || [];
    const num = configs.length > 0 ? configs[0].num : 1;
    let init = '';
    for (let i = 0; i < num; i++) {
      init += '  lc.shutdown(' + i + ', false);\n';
      init += '  lc.setIntensity(' + i + ', 8);\n';
    }
    init += '  lc.clearDisplay(0);\n';
    setupBody = init + setupBody;
  } else if (cppGenerator._max7219Used && !setupBody) {
    const configs = cppGenerator._max7219Configs || [];
    const num = configs.length > 0 ? configs[0].num : 1;
    let init = '';
    for (let i = 0; i < num; i++) {
      init += '  lc.shutdown(' + i + ', false);\n';
      init += '  lc.setIntensity(' + i + ', 8);\n';
    }
    init += '  lc.clearDisplay(0);\n';
    setupBody = init;
  }

  // ── Matriz LED Directa: auto-inyectar pinMode en setup ──
  if (cppGenerator._directUsed && setupBody && !setupBody.includes('_md_rows')) {
    const init = '  // matriz directa: configurar 16 pines como salida\n'
               + '  for (int _d = 0; _d < 8; _d++) {\n'
               + '    pinMode(_md_rows[_d], OUTPUT);\n'
               + '    pinMode(_md_cols[_d], OUTPUT);\n'
               + '    digitalWrite(_md_rows[_d], LOW);\n'
               + '    digitalWrite(_md_cols[_d], HIGH);\n'
               + '  }\n';
    setupBody = init + setupBody;
  } else if (cppGenerator._directUsed && !setupBody) {
    const init = '  // matriz directa: configurar 16 pines como salida\n'
               + '  for (int _d = 0; _d < 8; _d++) {\n'
               + '    pinMode(_md_rows[_d], OUTPUT);\n'
               + '    pinMode(_md_cols[_d], OUTPUT);\n'
               + '    digitalWrite(_md_rows[_d], LOW);\n'
               + '    digitalWrite(_md_cols[_d], HIGH);\n'
               + '  }\n';
    setupBody = init;
  }

  if (globals.trim()) {
    sketch += globals.trim() + '\n\n';
  }

  sketch += 'void setup() {\n';
  sketch += indentar(setupSueltos) + (setupBody || '  // sin configuración\n');
  sketch += '}\n\n';

  sketch += 'void loop() {\n';
  // El WebSocket se atiende antes: la lectura del pedido HTTP puede esperar
  // hasta un segundo y el navegador aborta el handshake si llega después.
  sketch += (wsLoop || '') + (webLoop || '') + (loopBody || '  // sin bucle\n');
  sketch += '}\n';

  return sketch;
}