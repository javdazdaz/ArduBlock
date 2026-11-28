/**
 * Tests unitarios para validator.js — Reglas de validación semántica.
 *
 * Estrategia: mockear Blockly e i18n, construir workspaces sintéticos,
 * probar validateWorkspace() para cada regla R1-R7.
 */

import { describe, it, expect, vi, beforeAll } from 'vitest';

// ── Mock de i18n ─────────────────────────────────
vi.mock('../frontend/js/i18n.js', () => ({
  t: (key) => key,  // devuelve la clave como valor para tests determinísticos
  default: { t: (key) => key }
}));

// ── Mock de Blockly ──────────────────────────────
vi.mock('blockly', () => ({}));

// ── Helpers para construir workspaces sintéticos ──

let idCounter = 0;
function bid() { return 'b' + (++idCounter); }

/**
 * Crea un bloque sintético.
 * @param {string} type
 * @param {object} fields  — { NAME: 'x', PIN: '9', ... }
 * @param {object} opts    — { parent: block|null }
 */
function mb(type, fields = {}, opts = {}) {
  const id = bid();
  const parent = opts.parent || null;
  return {
    id, type,
    getFieldValue: (name) => fields[name] ?? '',
    getField: (name) => ({ getText: () => fields[name] ?? '' }),
    getParent: () => parent,
    getNextBlock: () => null,
    getInputTargetBlock: (name) => (opts.inputs && opts.inputs[name]) || null,
    setWarningText: vi.fn(),
    setDisabledReason: vi.fn(),
    setEnabled: vi.fn(),
  };
}

/**
 * Crea un workspace sintético.
 * @param {Array} topBlocks — bloques en el nivel raíz
 * @param {Array} allBlocks — (opcional) si se omite, usa topBlocks
 */
function mw(topBlocks, allBlocks) {
  return {
    getTopBlocks: (_ordered) => topBlocks,
    getAllBlocks: (_ordered) => allBlocks || topBlocks,
  };
}

// ── Tests ────────────────────────────────────────

describe('validator — reglas de validación', () => {
  let validateWorkspace, getBlockLabel, isInsideBlockType, getArduinoContext;

  beforeAll(async () => {
    const mod = await import('../frontend/js/validator.js');
    validateWorkspace = mod.validateWorkspace;
    getBlockLabel = mod.getBlockLabel;
    isInsideBlockType = mod.isInsideBlockType;
    getArduinoContext = mod.getArduinoContext;
  });

  // ── R1: setup() único ──────────────────────────
  describe('R1: setup() único', () => {
    it('advierte si no hay setup', () => {
      const ws = mw([mb('arduino_loop')]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'missing_setup')).toBe(true);
    });

    it('no advierte con un setup', () => {
      const ws = mw([mb('arduino_setup'), mb('arduino_loop')]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'missing_setup')).toBe(false);
      expect(w.some(x => x.type === 'duplicate_setup')).toBe(false);
    });

    it('error + disable con múltiples setup', () => {
      const s1 = mb('arduino_setup');
      const s2 = mb('arduino_setup');
      const ws = mw([s1, s2, mb('arduino_loop')]);
      const w = validateWorkspace(ws);
      const dup = w.find(x => x.type === 'duplicate_setup');
      expect(dup).toBeDefined();
      expect(dup.severity).toBe('error');
      expect(dup.disable).toBe(true);
      expect(dup.blocks).toHaveLength(2);
    });
  });

  // ── R2: loop() único ───────────────────────────
  describe('R2: loop() único', () => {
    it('advierte si no hay loop', () => {
      const ws = mw([mb('arduino_setup')]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'missing_loop')).toBe(true);
    });

    it('error + disable con múltiples loop', () => {
      const l1 = mb('arduino_loop');
      const l2 = mb('arduino_loop');
      const ws = mw([mb('arduino_setup'), l1, l2]);
      const w = validateWorkspace(ws);
      const dup = w.find(x => x.type === 'duplicate_loop');
      expect(dup).toBeDefined();
      expect(dup.disable).toBe(true);
    });
  });

  // ── R3: Serial.begin() en setup ────────────────
  describe('R3: Serial.begin() en setup', () => {
    it('no advierte si serial_begin está dentro de setup (con parent real)', () => {
      const setup = mb('arduino_setup');
      const sb = mb('serial_begin', { BAUD: '9600' }, { parent: setup });
      const ws = {
        getTopBlocks: () => [setup, mb('arduino_loop')],
        getAllBlocks: () => [setup, sb, mb('arduino_loop')],
      };
      // sb tiene parent=setup → getArduinoContext → 'setup' → no warning
      const w = validateWorkspace(ws);
      const sWarn = w.find(x => x.type === 'serial_begin_position');
      expect(sWarn).toBeUndefined();
    });

    it('advierte si está en loop', () => {
      const loop = mb('arduino_loop');
      const sb = mb('serial_begin', { BAUD: '9600' });
      // sb está en top-level, fuera de setup/loop
      const ws = mw([mb('arduino_setup'), loop, sb]);
      const w = validateWorkspace(ws);
      const sWarn = w.find(x => x.type === 'serial_begin_position');
      expect(sWarn).toBeDefined();
    });
  });

  // ── R6a: Servo no declarado ────────────────────
  describe('R6a: Servo no declarado', () => {
    it('advierte si se usa servo_write sin servo_create', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('servo_write', { NAME: 'base', ANGLE: '90' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_not_declared')).toBe(true);
    });

    it('no advierte si el servo fue creado', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('servo_create', { NAME: 'base', PIN: '9' }),
        mb('servo_write', { NAME: 'base', ANGLE: '90' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_not_declared')).toBe(false);
    });

    it('advierte si el nombre no coincide', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('servo_create', { NAME: 'brazo', PIN: '9' }),
        mb('servo_write', { NAME: 'baso', ANGLE: '90' }),  // typo
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_not_declared')).toBe(true);
    });
  });

  // ── R7: Pin no configurado ─────────────────────
  describe('R7: Pin no configurado', () => {
    it('advierte si digital_write usa pin sin pin_mode', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('digital_write_basic', { PIN: '13', VALUE: 'HIGH' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'pin_not_configured')).toBe(true);
    });

    it('no advierte si el pin está configurado en setup', () => {
      const setup = mb('arduino_setup');
      const pm = mb('pin_mode_basic', { PIN: '13', MODE: 'OUTPUT' }, { parent: setup });
      const dw = mb('digital_write_basic', { PIN: '13', VALUE: 'HIGH' });
      const ws = {
        getTopBlocks: () => [setup, mb('arduino_loop')],
        getAllBlocks: () => [setup, pm, mb('arduino_loop'), dw],
      };
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'pin_not_configured')).toBe(false);
    });
  });

  describe('R9b: servir página web sin iniciar servidor web', () => {
    it('advierte si hay webserver_serve sin webserver_begin', () => {
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('webserver_serve')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_without_begin')).toBe(true);
    });

    it('advierte también con webserver_serve_file', () => {
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('webserver_serve_file')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_without_begin')).toBe(true);
    });

    it('no advierte si hay webserver_begin', () => {
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('webserver_begin'), mb('webserver_serve')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_without_begin')).toBe(false);
    });
  });

  describe('R9c: responder con valor debe ir dentro de cuando visiten', () => {
    it('advierte si webserver_respond está fuera de webserver_on', () => {
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('webserver_respond')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_respond_orphan')).toBe(true);
    });

    it('no advierte si webserver_respond está dentro de webserver_on', () => {
      const on = mb('webserver_on', { PATH: '/temp' });
      const resp = mb('webserver_respond', {}, { parent: on });
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), on, resp],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_respond_orphan')).toBe(false);
    });
  });

  describe('R9d: bloques WebSocket sin iniciar el servidor WebSocket', () => {
    it('advierte si hay websocket_send sin websocket_begin', () => {
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('websocket_send')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'websocket_without_begin')).toBe(true);
    });

    it('no advierte si hay websocket_begin', () => {
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('websocket_begin'), mb('websocket_send')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'websocket_without_begin')).toBe(false);
    });
  });

  // ── R9e: servir archivo .html que no está en el editor ──
  describe('R9e: desplegar página de archivo sin archivo válido', () => {
    afterEach(() => { delete window._tabManager; });

    it('advierte si el bloque no tiene archivo seleccionado', () => {
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('webserver_serve_file', { FILE: '' })],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_file_missing')).toBe(true);
    });

    it('advierte si el archivo ya no está entre los tabs .html', () => {
      window._tabManager = { getTabs: () => [{ filename: 'sketch.ino' }, { filename: 'otro.html' }] };
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('webserver_serve_file', { FILE: 'pagina.html' })],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_file_missing')).toBe(true);
    });

    it('no advierte si el archivo está entre los tabs .html', () => {
      window._tabManager = { getTabs: () => [{ filename: 'sketch.ino' }, { filename: 'pagina.html' }] };
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('webserver_serve_file', { FILE: 'pagina.html' })],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'webserver_file_missing')).toBe(false);
    });
  });

  // ── R13: bloques R4 con otra placa seleccionada ──
  describe('R13: bloques R4 con placa incorrecta', () => {
    afterEach(() => { localStorage.removeItem('ardublock:settings'); });

    function setBoard(fqbn) {
      localStorage.setItem('ardublock:settings', JSON.stringify({ board: fqbn }));
    }

    it('advierte (error) si hay bloque WiFi con placa Uno', () => {
      setBoard('arduino:avr:uno');
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('wifi_connect')],
      );
      const w = validateWorkspace(ws);
      const m = w.filter(x => x.type === 'board_mismatch');
      expect(m.length).toBeGreaterThan(0);
      expect(m[0].severity).toBe('error');
    });

    it('no advierte si hay bloque WiFi con placa R4 WiFi', () => {
      setBoard('arduino:renesas_uno:unor4wifi');
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('wifi_connect')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'board_mismatch')).toBe(false);
    });

    it('advierte si hay bloque de matriz con placa Uno (no R4)', () => {
      setBoard('arduino:avr:uno');
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('matrix_init')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'board_mismatch')).toBe(true);
    });

    it('no advierte si hay bloque de matriz con placa R4 Minima', () => {
      setBoard('arduino:renesas_uno:minima');
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('matrix_init')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'board_mismatch')).toBe(false);
    });

    it('advierte si hay bloque del DAC con placa Uno', () => {
      setBoard('arduino:avr:uno');
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('dac_tone')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'board_mismatch' && x.severity === 'error')).toBe(true);
    });

    it('no advierte si hay bloque del DFPlayer con placa R4 WiFi', () => {
      setBoard('arduino:renesas_uno:unor4wifi');
      const ws = mw(
        [mb('arduino_setup'), mb('arduino_loop')],
        [mb('arduino_setup'), mb('arduino_loop'), mb('dfplayer_play')],
      );
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'board_mismatch')).toBe(false);
    });
  });

  // ── R6d: pinMode / attachInterrupt en setup ────
  describe('R6d: pinMode y attachInterrupt en setup', () => {
    it('advierte si pin_mode está fuera de setup', () => {
      const ws = mw([mb('arduino_setup'), mb('arduino_loop'), mb('pin_mode_basic', { PIN: '13', MODE: 'OUTPUT' })]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'pin_mode_position')).toBe(true);
    });

    it('no advierte si pin_mode está dentro de setup', () => {
      const setup = mb('arduino_setup');
      const pm = mb('pin_mode_basic', { PIN: '13', MODE: 'OUTPUT' }, { parent: setup });
      const ws = {
        getTopBlocks: () => [setup, mb('arduino_loop')],
        getAllBlocks: () => [setup, pm, mb('arduino_loop')],
      };
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'pin_mode_position')).toBe(false);
    });

    it('advierte si attach_interrupt está fuera de setup', () => {
      const ws = mw([mb('arduino_setup'), mb('arduino_loop'), mb('attach_interrupt_basic', { PIN: '2' })]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'interrupt_position')).toBe(true);
    });

    it('advierte si serial_begin_advanced está fuera de setup', () => {
      const ws = mw([mb('arduino_setup'), mb('arduino_loop'), mb('serial_begin_advanced', { BAUD: '9600' })]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'serial_begin_position')).toBe(true);
    });
  });

  // ── R6e: motor debe estar definido ─────────────
  describe('R6e: uso de motor sin crear', () => {
    it('advierte si stepper_speed usa un motor no creado', () => {
      const ws = mw([mb('arduino_setup'), mb('arduino_loop'), mb('stepper_speed', { NAME: 'motor', RPM: '10' })]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'motor_not_declared')).toBe(true);
    });

    it('no advierte si el motor fue creado', () => {
      const ws = mw([
        mb('arduino_setup'), mb('arduino_loop'),
        mb('stepper_create', { NAME: 'motor' }),
        mb('stepper_speed', { NAME: 'motor', RPM: '10' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'motor_not_declared')).toBe(false);
    });

    it('stepper_speed no se marca como "debe ir en setup"', () => {
      const ws = mw([mb('arduino_setup'), mb('arduino_loop'), mb('stepper_speed', { NAME: 'motor', RPM: '10' })]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'lib_not_in_setup')).toBe(false);
    });
  });

  // ── Deduplicación de warnings ─────────────────
  describe('Deduplicación de warnings', () => {
    it('fusiona warnings idénticos (mismo type + mensaje) en uno solo', () => {
      const ws = mw([
        mb('arduino_setup'), mb('arduino_loop'),
        mb('digital_write_basic', { PIN: '13', VALUE: 'HIGH' }),
        mb('digital_write_basic', { PIN: '13', VALUE: 'LOW' }),
      ]);
      const w = validateWorkspace(ws);
      const pinWarn = w.filter(x => x.type === 'pin_not_configured');
      expect(pinWarn).toHaveLength(1);
      expect(pinWarn[0].blocks).toHaveLength(2);
    });
  });

  // ── getBlockLabel ──────────────────────────────
  describe('getBlockLabel', () => {
    it('resuelve el bloque a su clave i18n', () => {
      const b = mb('digital_write', { PIN: '13' });
      expect(getBlockLabel(b)).toBe('blk_digital_write');
    });

    it('resuelve variantes _basic/_advanced a su etiqueta base', () => {
      expect(getBlockLabel(mb('servo_create_advanced'))).toBe('blk_servo_create');
      expect(getBlockLabel(mb('tone_duration_basic'))).toBe('blk_tone_duration');
    });

    it('devuelve el type para bloque desconocido', () => {
      const b = mb('bloque_inexistente');
      expect(getBlockLabel(b)).toBe('bloque_inexistente');
    });
  });

  // ── isInsideBlockType ──────────────────────────
  describe('isInsideBlockType', () => {
    it('detecta bloque dentro de setup', () => {
      const setup = mb('arduino_setup');
      const child = mb('pin_mode', { PIN: '13' }, { parent: setup });
      // Necesitamos un workspace con getTopBlocks para la búsqueda
      const ws = mw([setup]);
      expect(isInsideBlockType(ws, child, 'arduino_setup')).toBe(true);
    });

    it('devuelve false para bloque sin parent', () => {
      const block = mb('digital_write');
      const ws = mw([block]);
      expect(isInsideBlockType(ws, block, 'arduino_setup')).toBe(false);
    });

    it('devuelve false si el ancestro es de otro tipo', () => {
      const loop = mb('arduino_loop');
      const child = mb('digital_write', {}, { parent: loop });
      const ws = mw([loop]);
      expect(isInsideBlockType(ws, child, 'arduino_setup')).toBe(false);
    });
  });

  // ── Servo del shield AFMotor ───────────────────
  describe('Servo del shield AFMotor', () => {
    it('no advierte de servo no declarado si lo creó el bloque del shield', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('library_include', { LIB: 'AFMotor_R4.h' }),
        mb('afmotor_servo_create', { NAME: 'servo1', SERVO: '1' }),
        mb('afmotor_servo_write', { NAME: 'servo1', ANGLE: '90' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_not_declared')).toBe(false);
    });

    it('advierte si el servo del shield se usa sin crearlo', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('library_include', { LIB: 'AFMotor_R4.h' }),
        mb('afmotor_servo_write', { NAME: 'servo2', ANGLE: '90' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_not_declared')).toBe(true);
    });
  });

  // ── R6f: servo y analogWrite en el mismo pin ───
  describe('R6f: servo y analogWrite en el mismo pin', () => {
    it('advierte si el servo y analogWrite comparten el pin 9', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('servo_create', { NAME: 'base', PIN: '9' }),
        mb('analog_write_basic', { PIN: '9' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_pwm_conflict')).toBe(true);
    });

    it('advierte con el servo del shield en la salida 1', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('library_include', { LIB: 'AFMotor_R4.h' }),
        mb('afmotor_servo_create', { NAME: 's1' }),
        mb('afmotor_servo_attach', { NAME: 's1', SERVO: '1' }),
        mb('analog_write_basic', { PIN: '9' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_pwm_conflict')).toBe(true);
    });

    it('no advierte si el PWM va a otro pin', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('servo_create', { NAME: 'base', PIN: '9' }),
        mb('analog_write_basic', { PIN: '3' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_pwm_conflict')).toBe(false);
    });

    it('advierte con el pin conectado como número en analogWrite avanzado', () => {
      const numero = mb('math_number', { NUM: '10' });
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('servo_create', { NAME: 'base', PIN: '10' }),
        mb('analog_write_advanced', {}, { inputs: { PIN: numero } }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'servo_pwm_conflict')).toBe(true);
    });
  });

  // ── R6e: bloques AFMotor sin su include ────────
  describe('R6e: AFMotor sin include', () => {
    it('advierte si hay bloques del shield y falta el include', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('afmotor_dc_create', { NAME: 'motor1', CHANNEL: '1' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'afmotor_include_missing')).toBe(true);
    });

    it('no advierte con el include de AFMotor_R4 puesto', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('library_include', { LIB: 'AFMotor_R4.h' }),
        mb('afmotor_stepper_step', { NAME: 'stepper1' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'afmotor_include_missing')).toBe(false);
    });

    it('advierte con un include de otra librería', () => {
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('library_include', { LIB: 'Servo.h' }),
        mb('afmotor_dc_run', { NAME: 'motor1' }),
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'afmotor_include_missing')).toBe(true);
    });

    it('no advierte si no hay bloques del shield', () => {
      const ws = mw([mb('arduino_setup'), mb('arduino_loop')]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'afmotor_include_missing')).toBe(false);
    });
  });

  // ── Los create del shield no se conectan ──
  describe('ubicación de los create', () => {
    it('el create del shield va suelto y no exige estar en setup', () => {
      const motor = mb('afmotor_dc_create', { NAME: 'motor1' });
      motor.previousConnection = null;
      const ws = mw([
        mb('arduino_setup'),
        mb('arduino_loop'),
        mb('library_include', { LIB: 'AFMotor_R4.h' }),
        motor,
      ]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'lib_not_in_setup')).toBe(false);
    });

    it('un create que sí se conecta sigue avisando fuera de setup', () => {
      const stepper = mb('stepper_create', { NAME: 'motor_pap' });
      stepper.previousConnection = { fake: true };
      const ws = mw([mb('arduino_setup'), mb('arduino_loop'), stepper]);
      const w = validateWorkspace(ws);
      expect(w.some(x => x.type === 'lib_not_in_setup')).toBe(true);
    });
  });
});
