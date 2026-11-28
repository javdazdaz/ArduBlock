import { describe, expect, it } from 'vitest';
import * as Blockly from 'blockly';
import '../frontend/js/blocks.js';
import { buildToolboxForBoard } from '../frontend/js/blocks.js';
import { generateArduinoCode } from '../frontend/js/generator.js';

/**
 * Familia sonido del R4: el DFPlayer Mini y el DAC en A0.
 *
 * El barrido de block-toolbox-coverage comprueba que ningún bloque lanza; aquí
 * se fija el contenido del sketch: includes, instancias, pines del enlace
 * serie y la llamada de arranque dentro de setup.
 */

function workspace() {
  const ws = new Blockly.Workspace();
  const setup = ws.newBlock('arduino_setup');
  const loop = ws.newBlock('arduino_loop');
  return { ws, setup, loop };
}

function colgar(padre, bloque) {
  padre.getInput('BODY').connection.connect(bloque.previousConnection);
}

describe('sonido del R4: DFPlayer y DAC', () => {
  it('dfplayer_create declara el enlace con sus pines y el objeto del módulo', () => {
    const { ws, setup, loop } = workspace();
    const create = ws.newBlock('dfplayer_create');
    create.setFieldValue('3', 'RX');
    create.setFieldValue('10', 'TX');
    colgar(setup, create);
    colgar(loop, ws.newBlock('dfplayer_play'));

    const sketch = generateArduinoCode(ws);
    ws.dispose();

    expect(sketch).toContain('#include <SoftwareSerial.h>');
    expect(sketch).toContain('#include <DFRobotDFPlayerMini.h>');
    expect(sketch).toMatch(/SoftwareSerial _dfSerial\(3, 10\);/);
    expect(sketch).toContain('DFRobotDFPlayerMini _df;');
    expect(sketch).toContain('_dfPista(1);');
  });

  it('el arranque del módulo va al principio de setup, antes del código del alumno', () => {
    const { ws, setup, loop } = workspace();
    const create = ws.newBlock('dfplayer_create');
    colgar(setup, create);
    const volumen = ws.newBlock('dfplayer_volume');
    volumen.setFieldValue('30', 'VOLUME');
    colgar(loop, volumen);

    const sketch = generateArduinoCode(ws);
    ws.dispose();

    expect(sketch).toMatch(/void setup\(\) \{\n {2}_audioIniciar\(\);/);
    expect(sketch).toContain('_dfFijarVolumen(30);');
    expect(sketch).toContain('_dfSerial.begin(9600);');
    expect(sketch).toContain('_dfListo = _df.begin(_dfSerial);');
  });

  it('dac_tone emite la senoide en A0 sin arrastrar SoftwareSerial', () => {
    const { ws, loop } = workspace();
    const tono = ws.newBlock('dac_tone');
    tono.setFieldValue('880', 'FREQ');
    colgar(loop, tono);
    colgar(loop, ws.newBlock('dac_silencio'));

    const sketch = generateArduinoCode(ws);
    ws.dispose();

    expect(sketch).toContain('#include <analogWave.h>');
    expect(sketch).toMatch(/analogWave _ondaDac\(DAC\);/);
    expect(sketch).toContain('_dacTono(880);');
    expect(sketch).toContain('_dacSilencio();');
    expect(sketch).not.toContain('SoftwareSerial');
  });

  it('un solo _audioIniciar aunque convivan las dos familias', () => {
    const { ws, setup, loop } = workspace();
    colgar(setup, ws.newBlock('dfplayer_create'));
    colgar(loop, ws.newBlock('dac_tone'));

    const sketch = generateArduinoCode(ws);
    ws.dispose();

    expect(sketch.split('void _audioIniciar() {').length - 1).toBe(1);
    expect(sketch).toContain('analogWrite(DAC, 0);');
    expect(sketch).toContain('_dfSerial.begin(9600);');
  });

  it('el volumen cero se emite como cero, no como el valor por defecto', () => {
    const { ws, loop } = workspace();
    const volumen = ws.newBlock('dfplayer_volume');
    volumen.setFieldValue('0', 'VOLUME');
    colgar(loop, volumen);

    const sketch = generateArduinoCode(ws);
    ws.dispose();

    expect(sketch).toContain('_dfFijarVolumen(0);');
    expect(sketch).not.toContain('_dfFijarVolumen(20);');
  });

  it('la categoría aparece solo con placa R4', () => {
    const nombres = (fqbn) => buildToolboxForBoard(fqbn, 3).contents
      .map(c => c.name)
      .filter(Boolean);

    expect(nombres('arduino:renesas_uno:unor4wifi')).toContain('%{BKY_CAT_SONIDO_R4}');
    expect(nombres('arduino:renesas_uno:minima')).toContain('%{BKY_CAT_SONIDO_R4}');
    expect(nombres('arduino:avr:uno')).not.toContain('%{BKY_CAT_SONIDO_R4}');
  });

  it('en nivel 2 se ven el DAC y no los bloques del DFPlayer', () => {
    const categoria = buildToolboxForBoard('arduino:renesas_uno:unor4wifi', 2).contents
      .find(c => c.name === '%{BKY_CAT_SONIDO_R4}');
    const tipos = categoria.contents.map(b => b.type);

    expect(tipos).toContain('dac_tone');
    expect(tipos).not.toContain('dfplayer_play');
  });
});
