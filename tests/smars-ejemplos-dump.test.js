/**
 * Genera los estados de los cinco ejemplos SMARS nuevos y sus sketches.
 * Corre solo con SMARS_DUMP=1.
 *
 *   SMARS_DUMP=1 npx vitest run tests/smars-ejemplos-dump.test.js
 *
 * Escribe en examples/blockly-states/ardublock-examples/robots/ y en
 * .hermes/scratch/ los cinco pares estado + sketch. El ejemplo de motores DC
 * con shield se genera con tests/smars-dump.test.js.
 */
import { describe, it } from 'vitest';
import * as Blockly from 'blockly';
import fs from 'node:fs';
import path from 'node:path';
import '../frontend/js/blocks.js';
import { generateArduinoCode } from '../frontend/js/generator.js';

const DIR = 'examples/blockly-states/ardublock-examples/robots';
const SALIDA = '.hermes/scratch';

/** Último bloque de una cadena, para seguir encadenando después. */
function ultimo(b) {
  let cur = b;
  let siguiente = cur.getNextBlock ? cur.getNextBlock() : null;
  while (siguiente) {
    cur = siguiente;
    siguiente = cur.getNextBlock ? cur.getNextBlock() : null;
  }
  return cur;
}

function cadena(inicio, siguientes) {
  // Se encadena desde el final de la secuencia recibida, no desde su primer
  // bloque: las maniobras llegan como dos o más bloques ya unidos.
  let prev = ultimo(inicio);
  for (const b of siguientes) {
    prev.nextConnection.connect(b.previousConnection);
    // El bloque recibido puede ser una secuencia de dos o más: se sigue desde
    // su último, o la conexión siguiente rompe la unión interna.
    prev = ultimo(b);
  }
  return inicio;
}

function campo(ws, tipo, valores) {
  const b = ws.newBlock(tipo);
  for (const [k, v] of Object.entries(valores)) b.setFieldValue(String(v), k);
  return b;
}

function numero(ws, n) {
  return campo(ws, 'math_number', { NUM: n });
}

function leerVar(ws, nombre) {
  return campo(ws, 'variable_get', { NAME: nombre });
}

function comparar(ws, izq, op, der) {
  const b = ws.newBlock('logic_compare');
  b.setFieldValue(op, 'OP');
  b.getInput('A').connection.connect(izq.outputConnection);
  b.getInput('B').connection.connect(der.outputConnection);
  return b;
}

function y(ws, a, b) {
  const n = ws.newBlock('logic_operation');
  n.setFieldValue('AND', 'OP');
  n.getInput('A').connection.connect(a.outputConnection);
  n.getInput('B').connection.connect(b.outputConnection);
  return n;
}

/** controls_if con varias ramas y un else opcional. */
function si(ws, ramas, sino) {
  const b = ws.newBlock('controls_if');
  if (b.loadExtraState) {
    b.loadExtraState({ elseIfCount: Math.max(0, ramas.length - 1), hasElse: Boolean(sino) });
  }
  ramas.forEach((r, i) => {
    b.getInput('IF' + i).connection.connect(r.cond.outputConnection);
    b.getInput('DO' + i).connection.connect(r.cuerpo.previousConnection);
  });
  if (sino) b.getInput('ELSE').connection.connect(sino.previousConnection);
  return b;
}

function espera(ws, ms) {
  return campo(ws, 'delay_ms', { MS: ms });
}

// ── montajes ─────────────────────────────────────────────

function sensor(ws, nombre, trig, echo) {
  return campo(ws, 'ultrasonic_create', { NAME: nombre, TRIG: trig, ECHO: echo });
}

function leerSensor(ws, nombre) {
  return campo(ws, 'ultrasonic_read', { NAME: nombre });
}

function pasoAPaso(ws) {
  // Los create se encadenan al setup: tienen conexiones y el validador exige
  // esa ubicación. La declaración global la emite igual el generador.
  return [
    campo(ws, 'stepper_create', { NAME: 'pasoIzq', STEPS: 2048, P1: 8, P2: 9, P3: 10, P4: 11 }),
    campo(ws, 'stepper_create', { NAME: 'pasoDer', STEPS: 2048, P1: 4, P2: 5, P3: 6, P4: 7 }),
    campo(ws, 'stepper_speed', { NAME: 'pasoIzq', RPM: 12 }),
    campo(ws, 'stepper_speed', { NAME: 'pasoDer', RPM: 12 }),
  ];
}

function servos(ws) {
  const izq = campo(ws, 'servo_create', { NAME: 'servoIzq', PIN: 9 });
  const der = campo(ws, 'servo_create', { NAME: 'servoDer', PIN: 10 });
  cadena(izq, [der]);
  return { izq, der };
}

// ── maniobras con paso a paso ────────────────────────────

function pasos(ws, nombre, cuenta) {
  return campo(ws, 'stepper_step', { NAME: nombre, COUNT: cuenta });
}

function avanzar(ws, cuenta) {
  return cadena(pasos(ws, 'pasoIzq', cuenta), [pasos(ws, 'pasoDer', -cuenta)]);
}

function retroceder(ws, cuenta) {
  return cadena(pasos(ws, 'pasoIzq', -cuenta), [pasos(ws, 'pasoDer', cuenta)]);
}

function girarDerecha(ws, cuenta) {
  return cadena(pasos(ws, 'pasoIzq', cuenta), [pasos(ws, 'pasoDer', cuenta)]);
}

function girarIzquierda(ws, cuenta) {
  return cadena(pasos(ws, 'pasoIzq', -cuenta), [pasos(ws, 'pasoDer', -cuenta)]);
}

// ── maniobras con servos ─────────────────────────────────

function servo(ws, izq, der) {
  return cadena(
    campo(ws, 'servo_write', { NAME: 'servoIzq', ANGLE: izq }),
    [campo(ws, 'servo_write', { NAME: 'servoDer', ANGLE: der })]
  );
}

const SERVO = {
  avance: [45, 135],
  retroceso: [135, 45],
  giroDerecha: [45, 45],
  giroIzquierda: [135, 135],
  parar: [90, 90],
};

function conServos(ws, maniobra) {
  const [a, b] = SERVO[maniobra];
  return servo(ws, a, b);
}

// ── armado ───────────────────────────────────────────────

function base(ws) {
  const setup = ws.newBlock('arduino_setup');
  const loop = ws.newBlock('arduino_loop');
  const serial = campo(ws, 'serial_begin', { BAUD: 115200 });
  return { setup, loop, serial };
}

function medirEn(ws, nombre, variable) {
  const set = campo(ws, 'variable_set', { NAME: variable });
  set.getInput('VALUE').connection.connect(leerSensor(ws, nombre).outputConnection);
  return set;
}

function imprimir(ws, variable) {
  const b = campo(ws, 'serial_println', {});
  b.getInput('TEXT').connection.connect(leerVar(ws, variable).outputConnection);
  return b;
}

/** 1. Paso a paso, evasión fija. */
function ejemploPasoAPaso(ws) {
  const { setup, loop, serial } = base(ws);
  const velocidades = pasoAPaso(ws);
  const us = sensor(ws, 'us', 15, 14);
  campo(ws, 'variable_global', { NAME: 'dist', TYPE: 'int' });

  cadena(serial, [...velocidades, us, espera(ws, 500)]);
  setup.getInput('BODY').connection.connect(serial.previousConnection);

  const medir = medirEn(ws, 'us', 'dist');
  const evadir = cadena(retroceder(ws, 500), [
    espera(ws, 200), girarDerecha(ws, 500), espera(ws, 200), avanzar(ws, 1024),
  ]);
  const decision = si(ws,
    [{ cond: comparar(ws, leerVar(ws, 'dist'), 'LT', numero(ws, 20)), cuerpo: evadir }],
    avanzar(ws, 1024));

  cadena(medir, [imprimir(ws, 'dist'), decision]);
  loop.getInput('BODY').connection.connect(medir.previousConnection);
  return { setup, loop };
}

/** 2. Servos de rotación continua, evasión fija. */
function ejemploServos(ws) {
  const { setup, loop, serial } = base(ws);
  const m = servos(ws);
  const us = sensor(ws, 'us', 15, 14);
  campo(ws, 'variable_global', { NAME: 'dist', TYPE: 'int' });

  cadena(serial, [m.izq, m.der, us, espera(ws, 500)]);
  setup.getInput('BODY').connection.connect(serial.previousConnection);

  const medir = medirEn(ws, 'us', 'dist');
  const evadir = cadena(conServos(ws, 'retroceso'), [
    espera(ws, 300),
    conServos(ws, 'parar'),
    espera(ws, 150),
    conServos(ws, 'giroDerecha'),
    espera(ws, 350),
    conServos(ws, 'parar'),
    espera(ws, 150),
    conServos(ws, 'avance'),
    espera(ws, 400),
  ]);
  const seguir = cadena(conServos(ws, 'avance'), [espera(ws, 400)]);
  const decision = si(ws,
    [{ cond: comparar(ws, leerVar(ws, 'dist'), 'LT', numero(ws, 20)), cuerpo: evadir }],
    seguir);

  cadena(medir, [imprimir(ws, 'dist'), decision]);
  loop.getInput('BODY').connection.connect(medir.previousConnection);
  return { setup, loop };
}

/** 3. Dos sensores: gira al lado con más espacio. */
function ejemploCompara(ws) {
  const { setup, loop, serial } = base(ws);
  const velocidades = pasoAPaso(ws);
  const usDer = sensor(ws, 'usDer', 15, 14);
  const usIzq = sensor(ws, 'usIzq', 17, 16);
  campo(ws, 'variable_global', { NAME: 'dDer', TYPE: 'int' });
  campo(ws, 'variable_global', { NAME: 'dIzq', TYPE: 'int' });

  cadena(serial, [...velocidades, usDer, usIzq, espera(ws, 500)]);
  setup.getInput('BODY').connection.connect(serial.previousConnection);

  const mideDer = medirEn(ws, 'usDer', 'dDer');
  const mideIzq = medirEn(ws, 'usIzq', 'dIzq');

  const ambosLibres = y(ws,
    comparar(ws, leerVar(ws, 'dDer'), 'GTE', numero(ws, 25)),
    comparar(ws, leerVar(ws, 'dIzq'), 'GTE', numero(ws, 25)));

  const decision = si(ws, [
    { cond: ambosLibres, cuerpo: avanzar(ws, 1024) },
    {
      cond: comparar(ws, leerVar(ws, 'dDer'), 'GT', leerVar(ws, 'dIzq')),
      cuerpo: cadena(girarDerecha(ws, 500), [espera(ws, 200)]),
    },
  ], cadena(girarIzquierda(ws, 500), [espera(ws, 200)]));

  cadena(mideDer, [mideIzq, decision]);
  loop.getInput('BODY').connection.connect(mideDer.previousConnection);
  return { setup, loop };
}

/** 4. Alterna el lado del giro. */
function ejemploAlterna(ws) {
  const { setup, loop, serial } = base(ws);
  const velocidades = pasoAPaso(ws);
  const us = sensor(ws, 'us', 15, 14);
  campo(ws, 'variable_global', { NAME: 'dist', TYPE: 'int' });
  campo(ws, 'variable_global', { NAME: 'lado', TYPE: 'int' });

  const arranque = campo(ws, 'variable_set', { NAME: 'lado' });
  arranque.getInput('VALUE').connection.connect(numero(ws, 1).outputConnection);

  cadena(serial, [...velocidades, us, arranque, espera(ws, 500)]);
  setup.getInput('BODY').connection.connect(serial.previousConnection);

  const medir = medirEn(ws, 'us', 'dist');

  const girarSegunLado = si(ws, [{
    cond: comparar(ws, leerVar(ws, 'lado'), 'EQ', numero(ws, 1)),
    cuerpo: cadena(girarDerecha(ws, 500), [espera(ws, 200)]),
  }], cadena(girarIzquierda(ws, 500), [espera(ws, 200)]));

  const invertir = campo(ws, 'variable_set', { NAME: 'lado' });
  const resta = ws.newBlock('math_arithmetic');
  resta.setFieldValue('MINUS', 'OP');
  resta.getInput('A').connection.connect(numero(ws, 0).outputConnection);
  resta.getInput('B').connection.connect(leerVar(ws, 'lado').outputConnection);
  invertir.getInput('VALUE').connection.connect(resta.outputConnection);

  const evadir = cadena(girarSegunLado, [invertir]);
  const decision = si(ws,
    [{ cond: comparar(ws, leerVar(ws, 'dist'), 'LT', numero(ws, 20)), cuerpo: evadir }],
    avanzar(ws, 1024));

  cadena(medir, [imprimir(ws, 'dist'), decision]);
  loop.getInput('BODY').connection.connect(medir.previousConnection);
  return { setup, loop };
}

/** 5. Sigue la pared a 15-25 cm del lateral. */
function ejemploSiguePared(ws) {
  const { setup, loop, serial } = base(ws);
  const velocidades = pasoAPaso(ws);
  const usFrente = sensor(ws, 'usFrente', 15, 14);
  const usLado = sensor(ws, 'usLado', 17, 16);
  campo(ws, 'variable_global', { NAME: 'frente', TYPE: 'int' });
  campo(ws, 'variable_global', { NAME: 'ladoCm', TYPE: 'int' });

  cadena(serial, [...velocidades, usFrente, usLado, espera(ws, 500)]);
  setup.getInput('BODY').connection.connect(serial.previousConnection);

  const mideFrente = medirEn(ws, 'usFrente', 'frente');
  const mideLado = medirEn(ws, 'usLado', 'ladoCm');

  const decision = si(ws, [
    {
      cond: comparar(ws, leerVar(ws, 'frente'), 'LT', numero(ws, 20)),
      cuerpo: cadena(girarIzquierda(ws, 500), [espera(ws, 300)]),
    },
    {
      cond: comparar(ws, leerVar(ws, 'ladoCm'), 'GT', numero(ws, 25)),
      cuerpo: cadena(girarDerecha(ws, 300), [espera(ws, 200)]),
    },
    {
      cond: comparar(ws, leerVar(ws, 'ladoCm'), 'LT', numero(ws, 15)),
      cuerpo: cadena(girarIzquierda(ws, 300), [espera(ws, 200)]),
    },
  ], avanzar(ws, 1024));

  cadena(mideFrente, [mideLado, decision]);
  loop.getInput('BODY').connection.connect(mideFrente.previousConnection);
  return { setup, loop };
}

const EJEMPLOS = [
  ['smars-paso-a-paso', ejemploPasoAPaso],
  ['smars-servos', ejemploServos],
  ['smars-evasion-compara', ejemploCompara],
  ['smars-evasion-alterna', ejemploAlterna],
  ['smars-evasion-pared', ejemploSiguePared],
];

describe('dump de los ejemplos SMARS', () => {
  it.runIf(Boolean(process.env.SMARS_DUMP))('escribe los cinco estados y sus sketches', () => {
    fs.mkdirSync(SALIDA, { recursive: true });
    for (const [nombre, armar] of EJEMPLOS) {
      const ws = new Blockly.Workspace();
      const { setup, loop } = armar(ws);
      setup.moveBy(20, 20);
      loop.moveBy(20, 460);

      const final = Blockly.serialization.workspaces.save(ws);
      let n = 0;
      const renombrar = (b) => {
        b.id = 'b' + (++n);
        if (b.inputs) {
          for (const clave of Object.keys(b.inputs)) {
            const v = b.inputs[clave];
            if (v.block) renombrar(v.block);
            if (v.shadow) renombrar(v.shadow);
          }
        }
        if (b.next) renombrar(b.next.block);
      };
      final.blocks.blocks.forEach(renombrar);
      fs.writeFileSync(path.join(DIR, nombre + '.json'), JSON.stringify(final, null, 2) + '\n');

      const sketch = generateArduinoCode(ws);
      fs.writeFileSync(path.join(SALIDA, nombre + '.ino'), sketch);
      console.log(nombre, '->', ws.getAllBlocks(false).length, 'bloques');
      ws.dispose();
    }
  });
});
