import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import * as Blockly from 'blockly';
import fs from 'node:fs';
import path from 'node:path';
import '../frontend/js/blocks.js';
import { generateArduinoCode } from '../frontend/js/generator.js';
import { webExamples } from '../frontend/js/examples-web.js';

/**
 * AlexaCasa es el prototipo de asistente doméstico: una sola página con seis
 * aplicaciones en frames, LM35 y DHT11 graficados con uPlot y dos salidas por
 * WebSocket. El test fija tres capas: el estado deserializa, el sketch generado
 * lleva los bloques nuevos y la página trae las aplicaciones.
 */

const PAGINA = fs.readFileSync(
  path.resolve('examples/web/alexa.html'), 'utf8'
);
const ejemplo = webExamples.find(e => e.name === 'AlexaWebSocket');

describe('ejemplo AlexaWebSocket', () => {
  let ws;

  beforeEach(() => {
    window._tabManager = { getTabs: () => [{ filename: 'alexa.html', content: PAGINA }] };
    ws = new Blockly.Workspace();
  });

  afterEach(() => {
    delete window._tabManager;
    ws.dispose();
  });

  it('declara la página, la placa y la categoría', () => {
    expect(ejemplo).toBeTruthy();
    expect(ejemplo.recursoHtml).toBe('alexa.html');
    expect(ejemplo.board).toBe('arduino:renesas_uno:unor4wifi');
    expect(ejemplo.category).toBe('web');
    expect(ejemplo.comment.es).toContain('AlexaWebSocket');
    expect(ejemplo.comment.en).toContain('AlexaWebSocket');
  });

  it('el estado carga en Blockly sin lanzar', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    expect(ws.getAllBlocks(false).length).toBeGreaterThan(12);
  });

  it('el sketch lleva el DHT11, el LM35 y las dos salidas en 4 y 5', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('#include <DHT.h>');
    expect(sketch).toContain('DHT dht(2, DHT11);');
    expect(sketch).toContain('int _adcBits = 14;');
    expect(sketch).toContain('analogReadResolution(_adcBits);');
    expect(sketch).toContain('float _lm35_c(uint8_t pin)');
    expect(sketch).toContain('_lm35_c(A0)');
    expect(sketch).toContain('_Salida _salidas[2]');
    expect(sketch).toContain('{ "luz1", 4, false, false }');
    expect(sketch).toContain('{ "luz2", 5, false, false }');
    // Sin relé: el prototipo solo cablea las dos luces.
    expect(sketch).not.toContain('rele');
  });

  it('lee la fotoresistencia de A5 y la publica como valor crudo', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('String(";l=")');
    expect(sketch).toContain('String(analogRead(A5))');
    // La resolución de 14 bits fija el máximo con el que la página normaliza.
    expect(sketch).toContain('int _adcBits = 14;');
  });

  it('lee el sensor de llama en el pin 3 con comparación lógica', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('pinMode(3, INPUT_PULLUP);');
    expect(sketch).toContain('if (digitalRead(3) == false) {');
    expect(sketch).toContain('_wsSend(String("llama=1"));');
    expect(sketch).toContain('_wsSend(String("llama=0"));');
    // El sensor configura su pin una sola vez y con el modo del alumno.
    expect(sketch.match(/pinMode\(3,/g)).toHaveLength(1);
  });

  it('la página muestra la llama y la publica en el protocolo', () => {
    expect(PAGINA).toContain('id="v-llama"');
    expect(PAGINA).toContain("else if(k==='luz1'||k==='luz2'||k==='llama')");
    expect(PAGINA).toContain('<code>llama=1</code>');
    expect(PAGINA).toContain('Hay llama en el sensor.');
  });

  it('la página grafica la luz y la nombra en el protocolo', () => {
    expect(PAGINA).toContain('id="v-luz"');
    expect(PAGINA).toContain('id="g3"');
    expect(PAGINA).toContain("else if(k==='l')");
    expect(PAGINA).toContain('<code>l=12345</code>');
    expect(PAGINA).toContain('divisor de 100 kΩ');
    expect(PAGINA).toContain('La luz está en');
  });

  it('publica cada dos segundos sin detener el loop', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('static unsigned long _cada1 = 0;');
    expect(sketch).toContain('>= 2000UL');
    expect(sketch).toContain('_lm35_c(A0)');
    expect(sketch).toContain('dht.readTemperature()');
    expect(sketch).toContain('dht.readHumidity()');
    // El WebSocket se atiende entre vueltas: el loop no espera 2 s.
    expect(sketch).not.toContain('delay(2000)');
    expect(sketch).toContain('delay(10);');
  });

  it('la página va dentro del sketch con su shell de frames', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('Asistente de la casa');
    expect(sketch).toContain('tpl-inicio');
    expect(sketch).toContain('tpl-sensores');
    expect(sketch).toContain('tpl-luces');
    expect(sketch).toContain('tpl-juegos');
    expect(sketch).toContain('tpl-animaciones');
    expect(sketch).toContain('tpl-protocolo');
    expect(sketch.indexOf('Asistente de la casa')).toBeLessThan(sketch.indexOf('void setup()'));
  });

  it('la página trae uPlot y su hoja de estilos', () => {
    expect(PAGINA).toContain('id="lib-uplot"');
    expect(PAGINA).toContain('id="css-uplot"');
    expect(PAGINA).toContain('new U(');
    expect(PAGINA).toContain("getElementById('css-uplot').textContent");
    expect(PAGINA).toContain('.u-wrap');
  });

  it('el asistente habla y escucha, con salida escrita', () => {
    expect(PAGINA).toContain('webkitSpeechRecognition');
    expect(PAGINA).toContain('SpeechSynthesisUtterance');
    expect(PAGINA).toContain('localhost o por HTTPS');
    expect(PAGINA).toContain("parent.orden('luz1=1')");
  });

  it('solo usa un WebSocket en el puerto de la página', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);
    expect(sketch).toContain('WiFiServer server(80);');
    expect(sketch).not.toContain('_wsServer');
    expect(PAGINA).toContain("new WebSocket('ws://'+location.host+'/')");
  });
});

describe('bloques LM35 y temporizador', () => {
  let ws;
  beforeEach(() => { ws = new Blockly.Workspace(); });
  afterEach(() => { ws.dispose(); });

  it('lm35_temp emite la conversión y la resolución elegida', () => {
    const setup = ws.newBlock('arduino_setup');
    const loop = ws.newBlock('arduino_loop');
    const adc = ws.newBlock('adc_resolucion');
    adc.setFieldValue('12', 'BITS');
    setup.getInput('BODY').connection.connect(adc.previousConnection);
    const enviar = ws.newBlock('serial_println');
    const lm = ws.newBlock('lm35_temp');
    lm.setFieldValue('2', 'PIN');
    enviar.getInput('TEXT').connection.connect(lm.outputConnection);
    loop.getInput('BODY').connection.connect(enviar.previousConnection);

    const sketch = generateArduinoCode(ws);
    expect(sketch).toContain('int _adcBits = 12;');
    expect(sketch).toContain('_lm35_c(A2)');
    expect(sketch).toContain('_adcIniciar();');
  });

  it('cada_ms numera sus marcas y respeta el intervalo', () => {
    const loop = ws.newBlock('arduino_loop');
    const cada = ws.newBlock('cada_ms');
    cada.setFieldValue('500', 'MS');
    loop.getInput('BODY').connection.connect(cada.previousConnection);
    const imprimir = ws.newBlock('serial_println');
    cada.getInput('DO').connection.connect(imprimir.previousConnection);

    const sketch = generateArduinoCode(ws);
    expect(sketch).toContain('static unsigned long _cada1 = 0;');
    expect(sketch).toContain('>= 500UL');
  });
});
