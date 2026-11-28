/**
 * Genera el estado del ejemplo AlexaCasa y su sketch. Corre solo con ALEXA_DUMP=1.
 *
 *   ALEXA_DUMP=1 npx vitest run tests/alexa-dump.test.js
 *
 * Escribe:
 *   examples/blockly-states/ardublock-examples/web/AlexaWebSocket.json
 *   .hermes/scratch/alexa.ino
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

describe('dump AlexaWebSocket', () => {
  it.runIf(Boolean(process.env.ALEXA_DUMP))('escribe el estado y el sketch', () => {
    const ws = new Blockly.Workspace();
    const setup = ws.newBlock('arduino_setup');
    const loop = ws.newBlock('arduino_loop');
    setup.initSvg?.(); loop.initSvg?.();

    // ── setup ──
    const serial = ws.newBlock('serial_begin');
    const ap = ws.newBlock('wifi_access_point');
    const ip = ws.newBlock('serial_println');
    const web = ws.newBlock('webserver_begin');
    const pagina = ws.newBlock('webserver_serve_file');
    const wsBegin = ws.newBlock('websocket_begin');
    const adc = ws.newBlock('adc_resolucion');
    const dht = ws.newBlock('dht_create');
    const luz1 = ws.newBlock('salida_declarar');
    const luz2 = ws.newBlock('salida_declarar');

    serial.setFieldValue('115200', 'BAUD');
    ap.setFieldValue('MiArduino', 'SSID');
    ap.setFieldValue('12345678', 'PASS');
    pagina.setFieldValue('alexa.html', 'FILE');
    wsBegin.setFieldValue('80', 'PORT');
    adc.setFieldValue('14', 'BITS');
    dht.setFieldValue('dht', 'NAME');
    dht.setFieldValue('2', 'PIN');
    dht.setFieldValue('DHT11', 'TYPE');
    luz1.setFieldValue('luz1', 'NAME'); luz1.setFieldValue('4', 'PIN');
    luz2.setFieldValue('luz2', 'NAME'); luz2.setFieldValue('5', 'PIN');
    const pinLlama = ws.newBlock('pin_mode_basic');
    pinLlama.setFieldValue('3', 'PIN');
    pinLlama.setFieldValue('INPUT_PULLUP', 'MODE');

    const ipValor = ws.newBlock('wifi_ip');
    ip.getInput('TEXT').connection.connect(ipValor.outputConnection);

    setup.getInput('BODY').connection.connect(serial.previousConnection);
    encadenar(serial, [ap, ip, web, pagina, wsBegin, adc, dht, luz1, luz2, pinLlama]);

    // ── loop: cada 2 s publica sensores y salidas ──
    const cada = ws.newBlock('cada_ms');
    cada.setFieldValue('2000', 'MS');
    const espera = ws.newBlock('delay_ms');
    espera.setFieldValue('10', 'MS');
    loop.getInput('BODY').connection.connect(cada.previousConnection);
    cada.nextConnection.connect(espera.previousConnection);

    const join = ws.newBlock('text_join');
    join.loadExtraState({ itemCount: 8 });
    const etiquetas = ['t=', ';d=', ';h=', ';l='];
    for (let i = 0; i < 4; i++) {
      const txt = ws.newBlock('text');
      txt.setFieldValue(etiquetas[i], 'TEXT');
      join.getInput('ADD' + (i * 2)).connection.connect(txt.outputConnection);
    }
    const lm = ws.newBlock('lm35_temp');
    lm.setFieldValue('0', 'PIN');
    join.getInput('ADD1').connection.connect(lm.outputConnection);
    const dhtT = ws.newBlock('dht_temp');
    dhtT.setFieldValue('dht', 'NAME');
    join.getInput('ADD3').connection.connect(dhtT.outputConnection);
    const dhtH = ws.newBlock('dht_humidity');
    dhtH.setFieldValue('dht', 'NAME');
    join.getInput('ADD5').connection.connect(dhtH.outputConnection);
    // ── fotoresistencia en A5, divisor de 100 kΩ ──
    const ldr = ws.newBlock('analog_read_basic');
    ldr.setFieldValue('5', 'PIN');
    join.getInput('ADD7').connection.connect(ldr.outputConnection);

    const enviarSensores = ws.newBlock('websocket_send');
    enviarSensores.getInput('VALUE').connection.connect(join.outputConnection);
    const estadoSalidas = ws.newBlock('salidas_estado_texto');
    const enviarSalidas = ws.newBlock('websocket_send');
    enviarSalidas.getInput('VALUE').connection.connect(estadoSalidas.outputConnection);

    // ── sensor de llama en el pin 3, comparado con FALSE ──
    const si = ws.newBlock('controls_if');
    if (si.loadExtraState) si.loadExtraState({ elseIfCount: 0, hasElse: true });
    const sensor = ws.newBlock('hw201_detecta');
    sensor.setFieldValue('LOW', 'POLARIDAD');
    const pin3 = ws.newBlock('math_number');
    pin3.setFieldValue('3', 'NUM');
    sensor.getInput('PIN').connection.connect(pin3.outputConnection);
    const conLlama = ws.newBlock('websocket_send');
    const t1 = ws.newBlock('text'); t1.setFieldValue('llama=1', 'TEXT');
    conLlama.getInput('VALUE').connection.connect(t1.outputConnection);
    const sinLlama = ws.newBlock('websocket_send');
    const t0 = ws.newBlock('text'); t0.setFieldValue('llama=0', 'TEXT');
    sinLlama.getInput('VALUE').connection.connect(t0.outputConnection);
    si.getInput('IF0').connection.connect(sensor.outputConnection);
    si.getInput('DO0').connection.connect(conLlama.previousConnection);
    si.getInput('ELSE').connection.connect(sinLlama.previousConnection);

    cada.getInput('DO').connection.connect(enviarSensores.previousConnection);
    enviarSensores.nextConnection.connect(enviarSalidas.previousConnection);
    enviarSalidas.nextConnection.connect(si.previousConnection);

    // ── órdenes del navegador ──
    const onMsg = ws.newBlock('websocket_on_message');
    const atender = ws.newBlock('salida_atender_mensaje');
    const responderEstado = ws.newBlock('websocket_send');
    const estado2 = ws.newBlock('salidas_estado_texto');
    responderEstado.getInput('VALUE').connection.connect(estado2.outputConnection);
    onMsg.getInput('DO').connection.connect(atender.previousConnection);
    atender.nextConnection.connect(responderEstado.previousConnection);

    // Posiciones como los ejemplos del repo.
    setup.moveBy(20, 20);
    loop.moveBy(20, 620);
    onMsg.moveBy(420, 20);

    // ids legibles, en el orden del árbol: setup, loop y el bloque suelto.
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

    fs.writeFileSync(
      path.resolve('examples/blockly-states/ardublock-examples/web/AlexaWebSocket.json'),
      JSON.stringify(final, null, 2) + '\n'
    );

    window._tabManager = {
      getTabs: () => [{ filename: 'alexa.html', content: fs.readFileSync('examples/web/alexa.html', 'utf8') }]
    };
    const sketch = generateArduinoCode(ws);
    fs.mkdirSync('.hermes/scratch', { recursive: true });
    fs.writeFileSync('.hermes/scratch/alexa.ino', sketch);
    console.log('estado y sketch escritos; bloques:', ws.getAllBlocks(false).length);
  });
});
