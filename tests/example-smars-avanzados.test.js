/**
 * Ejemplos SMARS con paso a paso, servos y evasión avanzada.
 *
 * Tres capas: el estado deserializa, el sketch trae el montaje correcto y la
 * maniobra conserva el sentido de cada motor.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as Blockly from 'blockly';
import '../frontend/js/blocks.js';
import { generateArduinoCode } from '../frontend/js/generator.js';
import pasoAPaso from '../examples/blockly-states/ardublock-examples/robots/smars-paso-a-paso.json';
import servos from '../examples/blockly-states/ardublock-examples/robots/smars-servos.json';
import compara from '../examples/blockly-states/ardublock-examples/robots/smars-evasion-compara.json';
import alterna from '../examples/blockly-states/ardublock-examples/robots/smars-evasion-alterna.json';
import pared from '../examples/blockly-states/ardublock-examples/robots/smars-evasion-pared.json';
import { robotExamples } from '../frontend/js/examples-robots.js';

let ws;
beforeEach(() => { ws = new Blockly.Workspace(); });
afterEach(() => { ws.dispose(); });

function sketchDe(estado) {
  Blockly.serialization.workspaces.load(estado, ws);
  return generateArduinoCode(ws);
}

describe('SMARS con paso a paso', () => {
  it('declara los dos motores en sus pines y con 2048 pasos', () => {
    const sketch = sketchDe(pasoAPaso);
    expect(sketch).toContain('#include <Stepper.h>');
    expect(sketch).toContain('Stepper pasoIzq(2048, 8, 9, 10, 11);');
    expect(sketch).toContain('Stepper pasoDer(2048, 4, 5, 6, 7);');
  });

  it('avanza con sentidos opuestos y esquiva bajo 20 cm', () => {
    const sketch = sketchDe(pasoAPaso);
    expect(sketch).toContain('pasoIzq.step(1024);');
    expect(sketch).toContain('pasoDer.step(-1024);');
    expect(sketch).toContain('if (dist < 20) {');
    // Retroceso: el izquierdo va al revés y el derecho adelante.
    expect(sketch).toContain('pasoIzq.step(-500);');
    expect(sketch).toContain('pasoDer.step(500);');
  });

  it('el ultrasonido usa los pines del core', () => {
    const sketch = sketchDe(pasoAPaso);
    expect(sketch).toContain('digitalWrite(15, LOW);');
    expect(sketch).toContain('pulseIn(14, HIGH)');
  });
});

describe('SMARS con servos', () => {
  it('declara los dos servos y los conecta a 9 y 10', () => {
    const sketch = sketchDe(servos);
    expect(sketch).toContain('#include <Servo.h>');
    expect(sketch).toContain('Servo servoIzq;');
    expect(sketch).toContain('Servo servoDer;');
    expect(sketch).toContain('servoIzq.attach(9);');
    expect(sketch).toContain('servoDer.attach(10);');
  });

  it('avanza con 45 y 135 y detiene en 90', () => {
    const sketch = sketchDe(servos);
    expect(sketch).toContain('servoIzq.write(45);');
    expect(sketch).toContain('servoDer.write(135);');
    expect(sketch).toContain('servoIzq.write(90);');
    expect(sketch).toContain('servoDer.write(90);');
  });
});

describe('SMARS: gira al lado más libre', () => {
  it('declara los dos sensores en pines distintos', () => {
    const sketch = sketchDe(compara);
    expect(sketch).toContain('float usDer_read()');
    expect(sketch).toContain('float usIzq_read()');
    expect(sketch).toContain('digitalWrite(17, LOW);');
    expect(sketch).toContain('pulseIn(16, HIGH)');
  });

  it('avanza con los dos lados libres y compara cuando uno se cierra', () => {
    const sketch = sketchDe(compara);
    expect(sketch).toContain('if (dDer >= 25 && dIzq >= 25) {');
    expect(sketch).toContain('} else if (dDer > dIzq) {');
    expect(sketch).toContain('pasoIzq.step(-500);');
    expect(sketch).toContain('pasoDer.step(-500);');
  });
});

describe('SMARS: alterna el lado', () => {
  it('arranca la variable en 1 y la invierte después del giro', () => {
    const sketch = sketchDe(alterna);
    expect(sketch).toContain('lado = 1;');
    expect(sketch).toContain('if (lado == 1) {');
    expect(sketch).toContain('lado = 0 - lado;');
  });

  it('gira a la derecha y a la izquierda en ramas distintas', () => {
    const sketch = sketchDe(alterna);
    const rama = sketch.indexOf('if (lado == 1) {');
    expect(sketch.indexOf('pasoIzq.step(500);', rama)).toBeGreaterThan(rama);
    expect(sketch.indexOf('pasoIzq.step(-500);', rama)).toBeGreaterThan(rama);
  });
});

describe('SMARS: sigue la pared', () => {
  it('lee el frente y el lateral con sus pines', () => {
    const sketch = sketchDe(pared);
    expect(sketch).toContain('float usFrente_read()');
    expect(sketch).toContain('float usLado_read()');
    expect(sketch).toContain('digitalWrite(15, LOW);');
    expect(sketch).toContain('digitalWrite(17, LOW);');
  });

  it('mantiene la franja de 15 a 25 cm y gira con el frente cerrado', () => {
    const sketch = sketchDe(pared);
    expect(sketch).toContain('if (frente < 20) {');
    expect(sketch).toContain('} else if (ladoCm > 25) {');
    expect(sketch).toContain('} else if (ladoCm < 15) {');
  });
});

describe('menú de ejemplos', () => {
  it('la categoría de robots ofrece las seis entradas con su placa', () => {
    const robots = robotExamples.filter((e) => e.category === 'robots');
    expect(robots).toHaveLength(6);
    for (const entrada of robots) {
      expect(entrada.board).toBe('arduino:renesas_uno:unor4wifi');
      expect(entrada.comment.es.length).toBeGreaterThan(100);
      expect(entrada.comment.en.length).toBeGreaterThan(100);
    }
    expect(robots.map((e) => e.name)).toContain('SMARS con servos');
  });
});
