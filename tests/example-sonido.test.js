import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import * as Blockly from 'blockly';
import '../frontend/js/blocks.js';
import { generateArduinoCode } from '../frontend/js/generator.js';
import { webExamples } from '../frontend/js/examples-web.js';
import { sources } from '../frontend/js/examples-sources.js';
import { initExamples } from '../frontend/js/examples.js';

/**
 * El ejemplo SonidoWebSocket tiene que cargar todo: los bloques del DFPlayer y
 * del DAC, la página del panel de sitios web y la placa R4. La prueba
 * deserializa el estado real en un workspace sin render, genera el sketch con
 * la página como tab y comprueba la entrada del menú Ejemplos.
 */

const PAGINA = '<!doctype html><html><head><title>PRUEBA SONIDO</title></head><body></body></html>';

const ejemplo = webExamples.find(e => e.name === 'SonidoWebSocket');

describe('ejemplo SonidoWebSocket', () => {
  let ws;

  beforeEach(() => {
    window._tabManager = {
      getTabs: () => [{ filename: 'sonido.html', content: PAGINA }]
    };
    ws = new Blockly.Workspace();
  });

  afterEach(() => {
    delete window._tabManager;
    ws.dispose();
  });

  it('el ejemplo declara la página, la placa y el comentario con el cableado', () => {
    expect(ejemplo).toBeTruthy();
    expect(ejemplo.source).toBe('ardublock-examples');
    expect(ejemplo.category).toBe('audio');
    expect(ejemplo.recursoHtml).toBe('sonido.html');
    expect(ejemplo.board).toBe('arduino:renesas_uno:unor4wifi');
    expect(ejemplo.state).toBeTruthy();

    for (const idioma of ['es', 'en']) {
      const texto = ejemplo.comment[idioma];
      expect(texto).toContain('SonidoWebSocket');
      expect(texto).toContain('A0');
      expect(texto).toContain('GND');
      expect(texto).toContain('5V');
      expect(texto).toContain('D2');
      expect(texto).toContain('D11');
      expect(texto).toContain('1k');
      expect(texto).toContain('SPK1');
      expect(texto).toContain('SPK2');
    }
  });

  it('el estado carga en Blockly sin lanzar', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const bloques = ws.getAllBlocks(false);
    expect(bloques.length).toBe(97);
    const tipos = new Set(bloques.map(b => b.type));
    expect(tipos.has('dfplayer_create')).toBe(true);
    expect(tipos.has('dfplayer_play')).toBe(true);
    expect(tipos.has('dfplayer_volume')).toBe(true);
    expect(tipos.has('dfplayer_stop')).toBe(true);
    expect(tipos.has('dac_tone')).toBe(true);
    expect(tipos.has('dac_silencio')).toBe(true);
  });

  it('el sketch trae la red, la página y las tres librerías del sonido', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('#include <WiFiS3.h>');
    expect(sketch).toContain('#include <SoftwareSerial.h>');
    expect(sketch).toContain('#include <DFRobotDFPlayerMini.h>');
    expect(sketch).toContain('#include <analogWave.h>');
    expect(sketch).toContain('WiFi.beginAP("MiArduino", "12345678");');
    expect(sketch).toContain('WiFiServer server(80);');
    expect(sketch).toContain('PRUEBA SONIDO');
  });

  it('el DFPlayer usa el enlace D2/D11 a 9600 y arranca en setup', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('SoftwareSerial _dfSerial(2, 11);');
    expect(sketch).toContain('_dfSerial.begin(9600);');
    expect(sketch).toContain('analogWave _ondaDac(DAC);');

    const setup = sketch.slice(sketch.indexOf('void setup()'), sketch.indexOf('void loop()'));
    expect(setup).toContain('  _audioIniciar();');
    expect(setup).toContain('_dfFijarVolumen(20);');
    expect(setup).toContain('_dfPista(1);');
    // El arranque del sonido va antes que el resto del setup del alumno.
    expect(setup.indexOf('_audioIniciar();')).toBeLessThan(setup.indexOf('Serial.begin('));
  });

  it('las órdenes de la página emiten las llamadas de sonido', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('_dacTono(440);');
    expect(sketch).toContain('_dacTono(1000);');
    expect(sketch).toContain('_dacSilencio();');
    expect(sketch).toContain('_dfPista(2);');
    expect(sketch).toContain('_dfFijarVolumen(25);');
    expect(sketch).toContain('_dfParar();');

    expect(sketch).toContain('if (_wsMessage == "pista1") {');
    expect(sketch).toContain('} else if (_wsMessage == "silencio") {');
    expect(sketch).toContain('(path == "/favicon.ico")');
  });

  it('el WebSocket responde el estado de las tres variables', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);

    expect(sketch).toContain('String("pista=") + String(pista)');
    expect(sketch).toContain('String(";vol=") + String(vol)');
    expect(sketch).toContain('String(";tono=") + String(tono)');
    expect(sketch).toContain('String(";df=1")');
    expect(sketch).toContain('_wsSend(String(');
    // Las variables del estado se declaran fuera de setup.
    const globales = sketch.slice(0, sketch.indexOf('void setup()'));
    expect(globales).toContain('int pista = 1;');
    expect(globales).toContain('int vol = 20;');
    expect(globales).toContain('int tono = 0;');
  });

  it('la página va antes de setup', () => {
    Blockly.serialization.workspaces.load(ejemplo.state, ws);
    const sketch = generateArduinoCode(ws);
    expect(sketch.indexOf('PRUEBA SONIDO')).toBeLessThan(sketch.indexOf('void setup()'));
  });
});

describe('menú Ejemplos: SonidoWebSocket', () => {
  it('la fuente declara la categoría audio sin mover las demás', () => {
    const fuente = sources.find(s => s.id === 'ardublock-examples');
    expect(fuente).toBeTruthy();
    expect(fuente.categories.map(c => c.id)).toEqual(['matrix', 'oled', 'web', 'robots', 'audio']);
    const audio = fuente.categories.find(c => c.id === 'audio');
    expect(audio.label.es).toBe('Sonido (R4)');
    expect(audio.label.en).toBe('Sound (R4)');
  });

  it('el ejemplo aparece en el menú bajo la categoría Sonido (R4)', () => {
    document.body.innerHTML = `
      <button id="btn-examples" type="button"></button>
      <button id="examples-close" type="button"></button>
      <div id="examples-modal"></div>
      <div id="examples-list"></div>`;

    initExamples({
      workspace: null,
      examplesModal: document.getElementById('examples-modal'),
      examplesList: document.getElementById('examples-list'),
      showToast: () => {},
      updateCode: () => {},
      projectInput: { value: '' },
    });

    document.getElementById('btn-examples').click();
    document.querySelector('#examples-list [data-source="ardublock-examples"]').click();

    const lista = document.getElementById('examples-list');
    const hijos = Array.from(lista.children);
    const cabecera = hijos.findIndex(el =>
      el.classList.contains('example-category') && el.textContent === 'Sonido (R4)');
    expect(cabecera).toBeGreaterThan(-1);

    const item = hijos.findIndex((el, i) =>
      i > cabecera && el.dataset && el.dataset.name === 'SonidoWebSocket');
    expect(item).toBeGreaterThan(cabecera);

    // El renglón pertenece a esa categoría: no hay otra cabecera en medio.
    const siguiente = hijos.findIndex((el, i) =>
      i > cabecera && el.classList.contains('example-category'));
    expect(siguiente === -1 || item < siguiente).toBe(true);
  });
});
