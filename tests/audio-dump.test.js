/**
 * Vuelca el sketch de la familia sonido del R4 para compilarlo con arduino-cli.
 * Corre solo con AUDIO_DUMP=1.
 *
 *   AUDIO_DUMP=1 npx vitest run tests/audio-dump.test.js
 *
 * Escribe .hermes/scratch/audio.ino
 */
import { describe, it } from 'vitest';
import * as Blockly from 'blockly';
import fs from 'node:fs';
import path from 'node:path';
import '../frontend/js/blocks.js';
import { generateArduinoCode } from '../frontend/js/generator.js';

function encadenar(inicio, siguientes) {
  let prev = inicio;
  for (const b of siguientes) {
    prev.nextConnection.connect(b.previousConnection);
    prev = b;
  }
}

describe('dump sonido del R4', () => {
  it.runIf(Boolean(process.env.AUDIO_DUMP))('escribe el sketch', () => {
    const ws = new Blockly.Workspace();
    const setup = ws.newBlock('arduino_setup');
    const loop = ws.newBlock('arduino_loop');

    // ── setup ──
    const serial = ws.newBlock('serial_begin');
    serial.setFieldValue('115200', 'BAUD');
    const df = ws.newBlock('dfplayer_create');
    df.setFieldValue('2', 'RX');
    df.setFieldValue('11', 'TX');
    const wsBegin = ws.newBlock('websocket_begin');
    const luz = ws.newBlock('salida_declarar');
    luz.setFieldValue('luz', 'NAME');
    luz.setFieldValue('8', 'PIN');
    setup.getInput('BODY').connection.connect(serial.previousConnection);
    encadenar(serial, [df, wsBegin, luz]);

    // ── loop ──
    const vol = ws.newBlock('dfplayer_volume');
    vol.setFieldValue('25', 'VOLUME');
    const play = ws.newBlock('dfplayer_play');
    play.setFieldValue('3', 'TRACK');
    const fijar = ws.newBlock('salida_fijar');
    fijar.setFieldValue('luz', 'NAME');
    fijar.setFieldValue('1', 'ESTADO');
    const tono = ws.newBlock('dac_tone');
    tono.setFieldValue('880', 'FREQ');
    const silencio = ws.newBlock('dac_silencio');
    loop.getInput('BODY').connection.connect(vol.previousConnection);
    encadenar(vol, [play, fijar, tono, silencio]);

    const sketch = generateArduinoCode(ws);

    const destino = path.join(process.cwd(), '.hermes', 'scratch', 'audio');
    fs.mkdirSync(destino, { recursive: true });
    fs.writeFileSync(path.join(destino, 'audio.ino'), sketch);
    console.log('sketch en', path.join(destino, 'audio.ino'));
    ws.dispose();
  });
});
