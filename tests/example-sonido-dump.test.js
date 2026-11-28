import { it } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as Blockly from 'blockly';
import '../frontend/js/blocks.js';
import { generateArduinoCode } from '../frontend/js/generator.js';

/**
 * Genera el estado del ejemplo SonidoWebSocket y su sketch. Corre solo con
 * SONIDO_DUMP=1.
 *
 *   SONIDO_DUMP=1 npx vitest run tests/example-sonido-dump.test.js
 *   arduino-cli compile --fqbn arduino:renesas_uno:unor4wifi \
 *     --build-path /tmp/b-sonido .hermes/scratch/sonido
 *
 * Escribe:
 *   examples/blockly-states/ardublock-examples/audio/SonidoWebSocket.json
 *   .hermes/scratch/sonido/sonido.ino
 *
 * El estado se arma con ws.newBlock y se guarda con el serializador de
 * Blockly: el anidado de inputs y next no se escribe a mano. Después se
 * renombran los ids con tipo y número, y las posiciones se escriben en el JSON
 * porque sin SVG el workspace no mueve los bloques. El sketch se genera desde
 * el JSON guardado, así la compilación prueba lo que carga el ejemplo.
 */

const base = process.env.SONIDO_DUMP_DIR || '.hermes/scratch/sonido';
const RUTA_ESTADO = 'examples/blockly-states/ardublock-examples/audio/SonidoWebSocket.json';

it.runIf(Boolean(process.env.SONIDO_DUMP))('escribe el estado y el sketch del ejemplo', () => {
  const ws = new Blockly.Workspace();

  const texto = t => { const b = ws.newBlock('text'); b.setFieldValue(t, 'TEXT'); return b; };
  const numero = n => { const b = ws.newBlock('math_number'); b.setFieldValue(String(n), 'NUM'); return b; };
  const obtener = nombre => { const b = ws.newBlock('variable_get'); b.setFieldValue(nombre, 'NAME'); return b; };
  const global = (nombre, tipo, valor) => {
    const b = ws.newBlock('variable_global');
    b.setFieldValue(nombre, 'NAME');
    b.setFieldValue(tipo, 'TYPE');
    b.getInput('VALUE').connection.connect(valor.outputConnection);
    return b;
  };
  const fijar = (nombre, valor) => {
    const b = ws.newBlock('variable_set');
    b.setFieldValue(nombre, 'NAME');
    b.getInput('VALUE').connection.connect(valor.outputConnection);
    return b;
  };
  const llamada = (tipo, campos = {}) => {
    const b = ws.newBlock(tipo);
    for (const [k, v] of Object.entries(campos)) b.setFieldValue(String(v), k);
    return b;
  };
  const encadenar = lista => {
    for (let i = 1; i < lista.length; i++) {
      lista[i - 1].nextConnection.connect(lista[i].previousConnection);
    }
    return lista[0];
  };

  // ── Estado del sonido, fuera de setup ───────────
  // La pista, el volumen y el tono que la página mueve se leen al responder.
  const globales = [
    global('pista', 'int', numero(1)),
    global('vol', 'int', numero(20)),
    global('tono', 'int', numero(0)),
  ];

  // ── setup(): red, página, WebSocket y arranque del sonido ──
  const setup = ws.newBlock('arduino_setup');
  const enSetup = encadenar([
    llamada('serial_begin', { BAUD: '115200' }),
    llamada('wifi_access_point', { SSID: 'MiArduino', PASS: '12345678' }),
    llamada('webserver_begin', { PORT: '80' }),
    llamada('webserver_serve_file', { FILE: 'sonido.html' }),
    llamada('websocket_begin', { PORT: '80' }),
    llamada('dfplayer_create', { RX: '2', TX: '11' }),
    llamada('dfplayer_volume', { VOLUME: '20' }),
    llamada('dfplayer_play', { TRACK: '1' }),
  ]);
  setup.getInput('BODY').connection.connect(enSetup.previousConnection);

  const loop = ws.newBlock('arduino_loop');

  // ── WebSocket: una rama por orden de la página ──
  // Los bloques de sonido llevan el valor en un campo y no en una entrada: la
  // página elige entre las órdenes que el árbol conoce.
  const ordenes = [
    { clave: 'pista1', pista: 1 },
    { clave: 'pista2', pista: 2 },
    { clave: 'pista3', pista: 3 },
    { clave: 'vol10', vol: 10 },
    { clave: 'vol15', vol: 15 },
    { clave: 'vol20', vol: 20 },
    { clave: 'vol25', vol: 25 },
    { clave: 'vol30', vol: 30 },
    { clave: 'tono440', hz: 440 },
    { clave: 'tono1000', hz: 1000 },
    { clave: 'silencio', silencio: true },
    { clave: 'parar', parar: true },
  ];

  const onmsg = ws.newBlock('websocket_on_message');
  const atender = ws.newBlock('controls_if');
  atender.loadExtraState({ elseIfCount: ordenes.length - 1, hasElse: false });

  ordenes.forEach((orden, i) => {
    const condicion = ws.newBlock('logic_compare');
    condicion.setFieldValue('EQ', 'OP');
    const mensaje = ws.newBlock('websocket_message');
    condicion.getInput('A').connection.connect(mensaje.outputConnection);
    condicion.getInput('B').connection.connect(texto(orden.clave).outputConnection);

    const cuerpo = [];
    if (orden.pista !== undefined) {
      cuerpo.push(fijar('pista', numero(orden.pista)));
      cuerpo.push(llamada('dfplayer_play', { TRACK: orden.pista }));
    }
    if (orden.vol !== undefined) {
      cuerpo.push(fijar('vol', numero(orden.vol)));
      cuerpo.push(llamada('dfplayer_volume', { VOLUME: orden.vol }));
    }
    if (orden.hz !== undefined) {
      cuerpo.push(fijar('tono', numero(orden.hz)));
      cuerpo.push(llamada('dac_tone', { FREQ: orden.hz }));
    }
    if (orden.silencio) {
      cuerpo.push(fijar('tono', numero(0)));
      cuerpo.push(llamada('dac_silencio'));
    }
    if (orden.parar) cuerpo.push(llamada('dfplayer_stop'));

    atender.getInput('IF' + i).connection.connect(condicion.outputConnection);
    atender.getInput('DO' + i).connection.connect(encadenar(cuerpo).previousConnection);
  });

  // Respuesta: pista=1;vol=20;tono=440;df=1
  const respuesta = ws.newBlock('text_join');
  respuesta.loadExtraState({ itemCount: 7 });
  [
    texto('pista='), obtener('pista'),
    texto(';vol='), obtener('vol'),
    texto(';tono='), obtener('tono'),
    texto(';df=1'),
  ].forEach((parte, i) => {
    respuesta.getInput('ADD' + i).connection.connect(parte.outputConnection);
  });
  const enviar = llamada('websocket_send');
  enviar.getInput('VALUE').connection.connect(respuesta.outputConnection);

  atender.nextConnection.connect(enviar.previousConnection);
  onmsg.getInput('DO').connection.connect(atender.previousConnection);

  // ── Guardar y renombrar los ids ─────────────────
  const estado = Blockly.serialization.workspaces.save(ws);
  ws.dispose();

  const contador = {};
  const renombrar = bloque => {
    contador[bloque.type] = (contador[bloque.type] || 0) + 1;
    bloque.id = bloque.type + '_' + contador[bloque.type];
    for (const entrada of Object.values(bloque.inputs || {})) {
      if (entrada.block) renombrar(entrada.block);
      if (entrada.shadow) renombrar(entrada.shadow);
    }
    if (bloque.next && bloque.next.block) renombrar(bloque.next.block);
  };
  const raices = estado.blocks.blocks;
  raices.forEach(renombrar);

  // Posiciones del repo: setup arriba, loop debajo y los sueltos al final.
  globales.forEach((_, i) => { raices[i].x = 20; raices[i].y = 980 + i * 140; });
  const porTipo = tipo => raices.find(b => b.type === tipo);
  porTipo('arduino_setup').x = 20; porTipo('arduino_setup').y = 20;
  porTipo('arduino_loop').x = 20; porTipo('arduino_loop').y = 540;
  porTipo('websocket_on_message').x = 620; porTipo('websocket_on_message').y = 20;

  writeFileSync(RUTA_ESTADO, JSON.stringify(estado, null, 2) + '\n');

  // ── Sketch desde el JSON guardado, con la página real ──
  const pagina = readFileSync('examples/web/sonido.html', 'utf8');
  window._tabManager = { getTabs: () => [{ filename: 'sonido.html', content: pagina }] };
  const guardado = JSON.parse(readFileSync(RUTA_ESTADO, 'utf8'));
  const wsSketch = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(guardado, wsSketch);
  const sketch = generateArduinoCode(wsSketch);
  wsSketch.dispose();
  delete window._tabManager;

  // El directorio del sketch se llama igual que el .ino.
  mkdirSync(base, { recursive: true });
  writeFileSync(base + '/sonido.ino', sketch);
  // eslint-disable-next-line no-console
  console.log('estado y sketch escritos; página de', pagina.length, 'bytes');
});
