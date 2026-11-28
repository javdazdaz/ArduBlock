/**
 * ArduBlock — Orquestador Principal
 *
 * Inicializa el workspace, plugins, y conecta todos los módulos:
 *   project-manager.js — guardar/cargar/eliminar proyectos
 *   settings.js        — tema, renderer, fuentes, placa
 *   serial.js          — monitor serial
 *   upload.js          — compilación + upload a Arduino
 *   examples.js        — ejemplos de Arduino
 *   resize.js          — redimensión de paneles
 *   validator.js       — validación pedagógica de bloques
 */

import * as Blockly from 'blockly';
import DarkTheme from '@blockly/theme-dark';
import './blocks.js';
import { applyAiPalette } from './palette.js';
import { generateArduinoCode } from './generator.js';
import { initValidator }       from './validator.js';
import { csrfFetch }           from './csrf.js';

// ═══ Modo invitado vs usuario logueado ═════════
let IS_GUEST_MODE = true;
window.IS_GUEST_MODE = true;
let USER_NAME = '';
let IS_TEACHER = false;
let IS_PRODUCTION_MODE = false;
let DASHBOARD_URL = '/';

(async function detectMode() {
  try {
    const res = await fetch('/api/session');
    const data = await res.json();
    IS_GUEST_MODE = !data.authenticated;
    window.IS_GUEST_MODE = IS_GUEST_MODE;
    USER_NAME = data.user_name || '';
    IS_TEACHER = !!data.is_teacher;
    IS_PRODUCTION_MODE = data.mode === 'production';
    window.IS_PRODUCTION_MODE = IS_PRODUCTION_MODE;
  } catch (_) {
    IS_GUEST_MODE = true;
  }

  // Estado canónico: /project/<id>[/edit|/view|/reference]. Se mantienen
  // fragmentos y parámetros antiguos como compatibilidad temporal.
  const legacyParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const projectMatch = window.location.pathname.match(/^\/project\/(\d+)(?:\/(edit|view|reference))?\/?$/);
  const newClassMatch = window.location.pathname.match(/^\/project\/new\/class\/(\d+)\/?$/);
  const pid = projectMatch?.[1] || hashParams.get('project') || legacyParams.get('project');
  const mode = projectMatch?.[2] || hashParams.get('mode');
  const isView = mode === 'view' || legacyParams.get('view') === '1';
  const isEdit = mode === 'edit' || legacyParams.get('edit') === '1';
  const isRef = mode === 'reference' || legacyParams.get('ref') === '1';
  const cid = newClassMatch?.[1] || hashParams.get('class') || legacyParams.get('class');
  if (cid) {
    const c = Number(cid);
    if (Number.isInteger(c) && c > 0) setClassId(c);
  }

  DASHBOARD_URL = IS_GUEST_MODE ? '/' : '/dashboard';

  // Logo → dashboard del rol.
  const brandLink = document.getElementById('brand-link');
  if (brandLink) brandLink.href = DASHBOARD_URL;

  // Botón "volver": usa el historial cuando el origen es interno. El
  // parámetro from antiguo se acepta solo para compatibilidad.
  const backBtn = document.getElementById('btn-back');
  if (backBtn) {
    const fromParam = legacyParams.get('from');
    let internalReferrer = false;
    try {
      const ref = new URL(document.referrer);
      internalReferrer = ref.origin === window.location.origin &&
        !/^\/app\/?$/.test(ref.pathname) && !/^\/project\//.test(ref.pathname);
    } catch (_) { /* navegación directa */ }
    backBtn.href = fromParam || (internalReferrer ? document.referrer : DASHBOARD_URL);
    if (!fromParam && internalReferrer) {
      backBtn.addEventListener('click', (event) => {
        event.preventDefault();
        window.history.back();
      });
    }
    const label = document.getElementById('back-label');
    if (label) label.textContent = (fromParam || internalReferrer) ? 'Volver' : (IS_GUEST_MODE ? 'Inicio' : 'Dashboard');
    backBtn.classList.remove('hidden');
  }

  const brand = document.querySelector('.header-brand');
  if (brand) {
    const badge = document.createElement('span');
    badge.style.cssText = 'font-size:0.8rem;opacity:0.7;margin-left:0.5rem';
    if (IS_GUEST_MODE) {
      badge.textContent = '👤 Invitado';
    } else if (isEdit) {
      badge.textContent = '✏️ Editando · ' + USER_NAME;
    } else if (isRef) {
      badge.textContent = '📎 Referencia · ' + USER_NAME;
    } else if (isView) {
      badge.textContent = '🔒 Lectura · ' + USER_NAME;
    } else {
      badge.textContent = '👤 ' + USER_NAME;
    }
    brand.appendChild(badge);
  }

  // Cargar proyecto por URL canónica: /project/<id>, con /edit, /view o
  // /reference según el contexto. También se aceptan enlaces legacy.
  if (!IS_GUEST_MODE && pid) {
    const id = Number(pid);
    if (Number.isInteger(id) && id > 0) {
      if (isView) { loadTeacherProject(id); }
      else if (isEdit) { loadTeacherProject(id, { editable: true }); }
      else if (isRef) { loadReferenceProject(id); }
      else { loadProject(id); }
    }
  }
})();

// Plugins
import { WorkspaceSearch }     from '@blockly/plugin-workspace-search';
import { Backpack }            from '@blockly/workspace-backpack';
import { shadowBlockConversionChangeListener } from '@blockly/shadow-block-converter';
import '@blockly/toolbox-search';
import { CrossTabCopyPaste }   from '@blockly/plugin-cross-tab-copy-paste';
import { ScrollOptions, ScrollBlockDragger, ScrollMetricsManager }
  from '@blockly/plugin-scroll-options';

// ═══ Plugins compuestos ═════════════════════════
// fixed-edges + scroll-options compiten por plugins.metricsManager.
// Clase compuesta: hereda el caching de ScrollMetricsManager + bordes fijos.
class FixedEdgesScrollMetricsManager extends ScrollMetricsManager {
  constructor(workspace) {
    super(workspace);
  }

  static _fixedEdges = {};

  static setFixedEdges(edges) {
    FixedEdgesScrollMetricsManager._fixedEdges = {
      top: !!edges.top, bottom: !!edges.bottom,
      left: !!edges.left, right: !!edges.right,
    };
  }

  hasFixedEdges() { return true; }

  getComputedFixedEdges_(cachedViewMetrics) {
    const v = cachedViewMetrics || this.getViewMetrics(false);
    const fe = FixedEdgesScrollMetricsManager._fixedEdges;
    const hScroll = this.workspace_.isMovableHorizontally();
    const vScroll = this.workspace_.isMovableVertically();

    const edges = {
      top: fe.top ? 0 : undefined,
      bottom: fe.bottom ? 0 : undefined,
      left: fe.left ? 0 : undefined,
      right: fe.right ? 0 : undefined,
    };
    if (fe.top && fe.bottom) edges.bottom = v.height;
    if (fe.left && fe.right) edges.right = v.width;

    if (!vScroll) {
      if (edges.top !== undefined) edges.bottom = edges.top + v.height;
      else if (edges.bottom !== undefined) edges.top = edges.bottom - v.height;
      else { edges.top = v.top; edges.bottom = v.top + v.height; }
    }
    if (!hScroll) {
      if (edges.left !== undefined) edges.right = edges.left + v.width;
      else if (edges.right !== undefined) edges.left = edges.right - v.width;
      else { edges.left = v.left; edges.right = v.left + v.width; }
    }
    return edges;
  }
}

// Configurar bordes fijos: evitar que el workspace se expanda
// infinitamente al arrastrar bloques hacia arriba o izquierda.
FixedEdgesScrollMetricsManager.setFixedEdges({ top: true, left: true });

// Módulos de la aplicación
import { initProjectManager, lsKey, isWorkspaceDirty, resetCurrentProject, loadProject, loadTeacherProject, loadReferenceProject, setClassId, getCurrentProjectId } from './project-manager.js';
import { initCollaboratorsUI } from './collaborators.js';
import { initSettings, getSetting } from './settings.js';
import { initSerial }        from './serial.js';
import { initUpload }         from './upload.js';
import { initExamples }  from './examples.js';
import { initResize }   from './resize.js';
import { exportSketch } from './download.js';
import { initTabManager, getTabs, loadTabs, setSketchName, setInoContent, getInoContent, setCodeTheme, configureTextCollaboration } from './tab-manager.js';
import { BlockCollaborationClient } from './block-collaboration.js';
import { operationFromBlocklyEvent } from './block-operations.js';
import { restoreWorkspaceState } from './workspace-restore.js';
import { initMatrixEditor, initPanelModeTabs } from './matrix-animation.js';
import { initWebPresets } from './web-presets.js';
import { t, applyDOMLanguage } from './i18n.js';
import { initActivityProtection, getActivityMeta, applyActivityMeta, clearActivityMeta, isActivityLoaded } from './activity-protection.js';
import { initUndoTree, undo as treeUndo, redo as treeRedo, canUndo, canRedo, schedulePush, forcePush, restoreSnapshot, resetTree } from './undo-tree.js';
import { initActivities, getActivityList, loadActivity } from './activities.js';
import { installBlockCollapse } from './block-collapse.js';
import { installIncludeDetach } from './include-blocks.js';
import { hasAfmotorInclude, AFMOTOR_CATEGORY_BLOCKS } from './afmotor-category.js';

// ═══ Toolbox ══════════════════════════════════
import { buildToolboxForBoard, getBlockLevel } from './blocks.js';

const toolbox = buildToolboxForBoard(getSetting('board'), getSetting('level'));

// Función para reconstruir toolbox al cambiar de placa o nivel
window._rebuildToolbox = function(fqbn, level) {
  const currentLevel = level ?? getSetting('level');
  const has = hasAfmotorInclude(workspace);
  afmotorCategoryShown = has;
  const newToolbox = buildToolboxForBoard(fqbn, currentLevel, { withAfmotor: has });
  workspace.updateToolbox(newToolbox);
};

// ═══ Workspace ════════════════════════════════
const workspace = Blockly.inject('blocklyDiv', {
  toolbox,
  theme: DarkTheme,
  renderer: 'geras',
  scrollbars: true, trashcan: true,
  zoom: { controls: true, wheel: true, startScale: 1.0, maxScale: 2.5, minScale: 0.3, scaleSpeed: 1.2, pinch: true },
  move: { scrollbars: true, drag: true, wheel: true },
  plugins: { blockDragger: ScrollBlockDragger, metricsManager: FixedEdgesScrollMetricsManager }
});

let blockCollabClient = null;
let applyingRemoteBlockOperation = false;

installBlockCollapse(workspace);
// Los includes no llevan conexiones: al cargar, salen de la pila.
installIncludeDetach();

function applyRemoteBlockOperation(operation) {
  if (!operation) return;
  applyingRemoteBlockOperation = true;
  try {
    const block = operation.block_id && workspace.getBlockById(operation.block_id);
    if (operation.type === 'create_block' && !block) {
      const created = workspace.newBlock(operation.block_type);
      created.id = operation.block_id;
      for (const [name, value] of Object.entries(operation.fields || {})) created.setFieldValue(value, name);
      created.initSvg();
      created.render();
      created.moveBy(40, 40);
    } else if (operation.type === 'delete_block' && block) {
      block.dispose(false);
    } else if (operation.type === 'set_field' && block) {
      block.setFieldValue(operation.value, operation.field);
    } else if (operation.type === 'connect_input' && block) {
      const parent = workspace.getBlockById(operation.parent_id);
      const child = workspace.getBlockById(operation.child_id);
      const input = parent?.getInput(operation.input_name);
      if (input && child) input.connection.connect(child.outputConnection || child.previousConnection);
    } else if (operation.type === 'disconnect_input') {
      const parent = workspace.getBlockById(operation.parent_id);
      parent?.getInput(operation.input_name)?.connection?.disconnect();
    } else if (operation.type === 'connect_next') {
      const parent = workspace.getBlockById(operation.parent_id);
      const child = workspace.getBlockById(operation.child_id);
      if (parent && child) parent.nextConnection?.connect(child.previousConnection);
    } else if (operation.type === 'disconnect_next') {
      workspace.getBlockById(operation.parent_id)?.nextConnection?.disconnect();
    }
  } finally {
    applyingRemoteBlockOperation = false;
  }
}

window._configureBlockCollaboration = (projectId) => {
  blockCollabClient?.stop();
  if (window.IS_GUEST_MODE !== false || !projectId) { blockCollabClient = null; return; }
  const clientId = sessionStorage.getItem('ardublock:client-id') || `tab-${crypto.randomUUID?.() || Math.random().toString(36).slice(2)}`;
  sessionStorage.setItem('ardublock:client-id', clientId);
  blockCollabClient = new BlockCollaborationClient({
    projectId,
    clientId,
    applyRemote: applyRemoteBlockOperation,
    onPresence: (message) => window.dispatchEvent(new CustomEvent('ardublock:block-presence', { detail: message })),
  });
  blockCollabClient.connect();
};

workspace.addChangeListener((event) => {
  if (applyingRemoteBlockOperation || !blockCollabClient) return;
  if (event.type === Blockly.Events.SELECTED) {
    blockCollabClient.sendPresence({ selected_block: event.newElementId || null });
  }
  const operation = operationFromBlocklyEvent(event, workspace);
  if (operation) blockCollabClient.enqueue(operation);
});

applyAiPalette(workspace);

// ═══ Plugins ═════════════════════════════════
new WorkspaceSearch(workspace).init();
new Backpack(workspace).init();
workspace.addChangeListener(shadowBlockConversionChangeListener);
new ScrollOptions(workspace).init({ enableBlockDragging: true, enableScroll: true });

new CrossTabCopyPaste().init({ contextMenu: true, shortcut: true });

// ═══ UI: Código ══════════════════════════════
const lineCount = document.getElementById('line-count');

export function updateCode() {
  try {
    let code = generateArduinoCode(workspace);
    if (window._exampleComment) code = window._exampleComment + '\n' + code;
    setInoContent(code);
    lineCount.textContent = code.split('\n').length + ' ' + t('panel_lines');
  } catch (e) {
    setInoContent('// Error: ' + e.message);
    lineCount.textContent = 'error';
  }
}
workspace.addChangeListener(updateCode);
updateCode();

document.getElementById('btn-copy').addEventListener('click', async () => {
  const code = getInoContent();
  try { await navigator.clipboard.writeText(code); showToast(t('toast_copied')); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = code; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    showToast(t('toast_copied'));
  }
});

document.getElementById('btn-export').addEventListener('click', exportSketch);

// ═══ Menú hamburguesa ══════════════════════════

const hamburgerBtn  = document.getElementById('btn-hamburger');
const hamburgerMenu = document.getElementById('hamburger-menu');

// Toggle menú
hamburgerBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const isHidden = hamburgerMenu.classList.contains('hidden');
  if (isHidden) {
    const rect = hamburgerBtn.getBoundingClientRect();
    hamburgerMenu.style.top = (rect.bottom + 4) + 'px';
    hamburgerMenu.style.left = rect.left + 'px';
  }
  hamburgerMenu.classList.toggle('hidden');
});

// Cerrar menú al clickear afuera
document.addEventListener('click', (e) => {
  if (!hamburgerMenu.classList.contains('hidden') &&
      !hamburgerMenu.contains(e.target) &&
      e.target !== hamburgerBtn) {
    hamburgerMenu.classList.add('hidden');
  }
});

// Cerrar menú con Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hamburgerMenu.classList.add('hidden');
});

// ═══ Undo/Redo vía árbol de historial ═══════

const undoBtn = document.getElementById('btn-undo');
const redoBtn = document.getElementById('btn-redo');

// Tooltips según idioma
undoBtn.title = t('btn_undo');
redoBtn.title = t('btn_redo');

function updateUndoRedoButtons() {
  undoBtn.disabled = !canUndo();
  redoBtn.disabled = !canRedo();
}

undoBtn.addEventListener('click', () => {
  const snap = treeUndo();
  if (snap) restoreSnapshot(snap);
  updateUndoRedoButtons();
});

redoBtn.addEventListener('click', () => {
  const snap = treeRedo();
  if (snap) restoreSnapshot(snap);
  updateUndoRedoButtons();
});

// Exponer para que tab-manager y otros módulos puedan disparar snapshot
window._scheduleUndoPush = schedulePush;
window._forceUndoPush = forcePush;
window._updateUndoRedoButtons = updateUndoRedoButtons;

// Items del menú → disparan los botones originales
document.getElementById('hmenu-dashboard').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  window.location.href = DASHBOARD_URL;
});
document.getElementById('hmenu-new').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  document.getElementById('btn-new').click();
});
document.getElementById('hmenu-open').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  document.getElementById('btn-load').click();
});
document.getElementById('hmenu-copy').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  document.getElementById('btn-copy').click();
});
document.getElementById('hmenu-examples').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  document.getElementById('btn-examples').click();
});
document.getElementById('hmenu-export').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  document.getElementById('btn-export').click();
});
document.getElementById('hmenu-activities').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  showActivityModal();
});
document.getElementById('hmenu-settings').addEventListener('click', () => {
  hamburgerMenu.classList.add('hidden');
  document.getElementById('btn-settings').click();
});

document.getElementById('btn-new').addEventListener('click', () => {
  resetTree();
  resetCurrentProject();
  workspace.clear();
  Blockly.serialization.workspaces.load(getDefaultState(), workspace);
  projectInput.value = '';
  window._exampleComment = null;
  if (window._tabManager) window._tabManager.loadTabs([]);
  if (window._clearActivityMeta) window._clearActivityMeta();
  showToast('Proyecto nuevo');
  updateUndoRedoButtons();
});

export function showToast(msg) {
  const old = document.querySelector('.toast'); if (old) old.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2000);
}

// ═══ Estado inicial ═══════════════════════════
function getDefaultState() {
  return {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'arduino_setup', id: 'S1', x: 20, y: 20,
          inputs: {
            BODY: {
              block: {
                type: 'serial_begin', id: 'S2',
                fields: { BAUD: '9600' },
                next: {
                  block: {
                    type: 'pin_mode_basic', id: 'S3',
                    fields: { PIN: '13', MODE: 'OUTPUT' }
                  }
                }
              }
            }
          }
        },
        {
          type: 'arduino_loop', id: 'L1', x: 20, y: 160,
          inputs: {
            BODY: {
              block: {
                type: 'digital_write_basic', id: 'L2',
                fields: { PIN: '13', VALUE: 'HIGH' },
                next: {
                  block: {
                    type: 'delay_ms', id: 'L3',
                    fields: { MS: 1000 },
                    next: {
                      block: {
                        type: 'digital_write_basic', id: 'L4',
                        fields: { PIN: '13', VALUE: 'LOW' },
                        next: {
                          block: { type: 'delay_ms', id: 'L5', fields: { MS: 1000 } }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      ]
    }
  };
}

// ═══ Referencias DOM compartidas ══════════════
const projectInput  = document.getElementById('project-name');
const projectList   = document.getElementById('project-list');
const examplesModal = document.getElementById('examples-modal');
const examplesList  = document.getElementById('examples-list');
const arduinoConsole  = document.getElementById('arduino-console');
const consoleOutput   = document.getElementById('console-output');
const btnConnect      = document.getElementById('serial-connect');
const btnConsoleToggle = document.getElementById('btn-console-toggle');
const serialBaud      = document.getElementById('serial-baud');
const btnUpload       = document.getElementById('btn-upload');
const resizer         = document.getElementById('panel-resizer');
const editorPanel     = document.getElementById('editor-panel');
const codePanel       = document.getElementById('code-panel');
const floatExpandBtn  = document.getElementById('float-expand-code');
const collapseBtn     = document.getElementById('btn-collapse-code');

const LS_PREFIX = 'ardublock:';
const LAST_KEY  = LS_PREFIX + '__last__';

// ═══ Inicializar módulos ══════════════════════

initProjectManager({
  workspace, projectInput, projectList, showToast, LS_PREFIX, LAST_KEY
});
initCollaboratorsUI({ getProjectId: getCurrentProjectId, showToast });

initSettings({
  workspace, toolbox, updateCode, initValidator, serialBaud
});

// ── Selector de placa en toolbar ─────────────────
import { loadSettings, saveSettings } from './settings.js';

const boardSelector = document.getElementById('board-selector');
if (boardSelector) {
  // Sincronizar valor inicial desde settings
  boardSelector.value = getSetting('board');

  boardSelector.addEventListener('change', async () => {
    const fqbn = boardSelector.value;
    const s = loadSettings();
    s.board = fqbn;
    saveSettings(s);

    // Mantener sincronizado el espejo del modal de Configuración
    const boardMirror = document.getElementById('setting-board');
    if (boardMirror) boardMirror.value = fqbn;

    // Reconstruir toolbox
    if (window._rebuildToolbox) window._rebuildToolbox(fqbn);

    if (!IS_PRODUCTION_MODE) {
    // Verificar compatibilidad con chip detectado
    try {
      const brd = await fetch('/api/boards').then(r => r.json());
      const ports = brd.detected_ports || [];
      for (const p of ports) {
        const matching = p.matching_boards || [];
        if (matching.length > 0) continue; // placa oficial identificada, todo bien
        const compat = p.compatible_fqbns || [];
        if (compat.length > 0 && !compat.includes(fqbn)) {
          const compatNames = compat.map(f => {
            const opt = boardSelector.querySelector(`option[value="${f}"]`);
            return opt ? opt.textContent : f;
          }).join(', ');
          showToast(`⚠ La placa "${boardSelector.options[boardSelector.selectedIndex]?.text || fqbn}" puede no ser compatible con el chip detectado (${p.chip_label || 'desconocido'}). Compatibles: ${compatNames}`);
        }
      }
    } catch (_) { /* ignorar */ }

    // Instalar cores/libs con feedback (solo lo que falte)
    const boardName = boardSelector.options[boardSelector.selectedIndex]?.text || fqbn;
    try {
      const res = await csrfFetch('/api/board/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fqbn })
      });
      const data = await res.json();
      const results = data.results || [];
      const failed = results.filter(r => !r.success);
      const installed = results.filter(r => r.success && !r.already_installed);
      const skipped = data.skipped || 0;
      
      if (failed.length > 0) {
        console.warn('[ArduBlock] Fallos en instalación:', failed);
        if (installed.length > 0) {
          showToast(`⚠ ${installed.length} instalado(s), ${failed.length} fallo(s)`);
        } else {
          showToast(`⚠ ${failed.length} componente(s) fallaron. Revisa la Consola.`);
        }
      } else if (installed.length > 0) {
        showToast(`✅ ${boardName} lista (${installed.length} nuevo(s))`);
      } else if (skipped > 0) {
        // Todo ya estaba instalado — sin toast ruidoso
        console.log(`[ArduBlock] ${boardName}: ${skipped} dependencia(s) ya instaladas`);
      }
    } catch (e) {
      showToast('⚠ Error de conexión al instalar dependencias');
      console.warn('[ArduBlock] board/install:', e);
    }
    }

    // El sketch y los avisos dependen de la placa: sin esta llamada el panel
    // sigue mostrando el código y los pines de la placa anterior.
    updateCode();
  });
}

// ── Selector de nivel ──────────────────────────
const levelSelector = document.getElementById('level-selector');
if (levelSelector) {
  // Sincronizar valor inicial desde settings
  levelSelector.value = getSetting('level');

  levelSelector.addEventListener('change', () => {
    const level = parseInt(levelSelector.value, 10);
    const s = loadSettings();
    s.level = level;
    saveSettings(s);

    // Mantener sincronizado el espejo del modal de Configuración
    const levelMirror = document.getElementById('setting-level');
    if (levelMirror) levelMirror.value = String(level);

    // Reconstruir toolbox con el nuevo nivel
    if (window._rebuildToolbox) {
      window._rebuildToolbox(getSetting('board'), level);
    }

    // Aplicar protección de nivel a los bloques cargados
    applyLevelProtection(level);

    showToast(`Nivel: ${levelSelector.options[levelSelector.selectedIndex]?.text || level}`);
  });
}

// ── Selectores espejo en el modal de Configuración ──────────────
// Placa y nivel viven también en el modal de Configuración; los cambios
// desde el modal se reenvían a la toolbar (que tiene la lógica completa:
// guardar settings, rebuild toolbox, instalar cores, protección de nivel).
const settingBoard = document.getElementById('setting-board');
if (settingBoard && boardSelector) {
  settingBoard.addEventListener('change', () => {
    boardSelector.value = settingBoard.value;
    boardSelector.dispatchEvent(new Event('change'));
  });
}
const settingLevel = document.getElementById('setting-level');
if (settingLevel && levelSelector) {
  settingLevel.addEventListener('change', () => {
    levelSelector.value = settingLevel.value;
    levelSelector.dispatchEvent(new Event('change'));
  });
}

initSerial({
  arduinoConsole, consoleOutput, btnConnect, btnConsoleToggle, serialBaud
});

initUpload({
  workspace, arduinoConsole, btnConsoleToggle, consoleOutput, btnUpload
});

initExamples({
  workspace, examplesModal, examplesList, showToast, updateCode, projectInput
});

initActivities({
  workspace, showToast
});

function showActivityModal() {
  const activities = getActivityList();
  if (!activities.length) {
    showToast('No hay actividades disponibles');
    return;
  }

  const modal = document.getElementById('examples-modal');
  const list = document.getElementById('examples-list');
  const closeBtn = document.getElementById('examples-close');

  const lang = (() => {
    try { const s = JSON.parse(localStorage.getItem('ardublock:settings') || '{}'); return s.language || 'es'; }
    catch (_) { return 'es'; }
  })();

  const title = lang === 'es' ? '📋 Actividades — Fundación BH' : '📋 Activities — Fundación BH';
  const subtitle1 = lang === 'es' ? 'Tarea 1: Movimientos' : 'Task 1: Movements';
  const subtitle2 = lang === 'es' ? 'Tarea 2: Sensor Ultrasónico' : 'Task 2: Ultrasonic Sensor';

  let html = `<div class="example-category">${title}</div>`;
  html += `<div class="example-category" style="margin-top:0.5rem;font-size:0.8rem;opacity:0.7">${subtitle1}</div>`;

  // Tarea 1 (indices 0-4)
  for (let i = 0; i < 5 && i < activities.length; i++) {
    const a = activities[i];
    html += `<div class="example-item activity-click" data-idx="${i}">
      <span>${a.name}</span>
      <span class="example-desc">${a.description}</span>
    </div>`;
  }

  html += `<div class="example-category" style="margin-top:0.5rem;font-size:0.8rem;opacity:0.7">${subtitle2}</div>`;

  // Tarea 2 (indices 5-9)
  for (let i = 5; i < activities.length; i++) {
    const a = activities[i];
    html += `<div class="example-item activity-click" data-idx="${i}">
      <span>${a.name}</span>
      <span class="example-desc">${a.description}</span>
    </div>`;
  }

  list.innerHTML = html;
  modal.classList.remove('hidden');

  // Click handlers
  list.querySelectorAll('.activity-click').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.idx, 10);
      loadActivity(idx);
      modal.classList.add('hidden');
    });
  });

  // Close button
  closeBtn.onclick = () => modal.classList.add('hidden');

  // Click outside to close
  const outsideHandler = (e) => {
    if (e.target === modal) {
      modal.classList.add('hidden');
      modal.removeEventListener('click', outsideHandler);
    }
  };
  modal.addEventListener('click', outsideHandler);
}

initResize({
  workspace, resizer, editorPanel, codePanel, floatExpandBtn, collapseBtn
});

// Tab manager: barra de tabs .ino + .h
initTabManager();
window._tabManager = { getTabs, loadTabs, setSketchName, setInoContent, getInoContent, setCodeTheme, configureTextCollaboration };
window.updateCode = updateCode;  // para que tab-manager refresque el .ino
window._showToast = showToast;   // para download.js y otros módulos

// Editor visual de matriz LED (panel Animación)
initPanelModeTabs();
initMatrixEditor();

// Panel de sitios web (presets + análisis + clonar)
initWebPresets({ showToast, workspace });

// Undo tree: historial completo del proyecto (workspace + tabs + nombre + placa)
initUndoTree({ workspace });
updateUndoRedoButtons();

// Activity protection: bloques protegidos + placeholders (backend)
initActivityProtection(workspace);

const activityBadge = document.getElementById('activity-badge');
const _origApply = (meta) => applyActivityMeta(workspace, meta);
const _origClear = () => clearActivityMeta();

window._activityMeta = () => getActivityMeta();
window._applyActivityMeta = (meta) => {
  _origApply(meta);
  activityBadge.classList.toggle('hidden', !isActivityLoaded());
};
window._clearActivityMeta = () => {
  _origClear();
  activityBadge.classList.add('hidden');
};
window._isActivityLoaded = isActivityLoaded;

// ═══ Toolbox dinámico: Motor AF solo si hay AFMotor_R4.h ═══
workspace.registerToolboxCategoryCallback('CAT_AFMOTOR', function(_ws) {
  if (!hasAfmotorInclude(_ws)) return [];
  return AFMOTOR_CATEGORY_BLOCKS;
});

// La categoría no se muestra vacía: aparece al poner el include y se retira al
// quitarlo. Solo se reconstruye el toolbox cuando la condición cambia.
// null = todavía no se comparó, fuerza el primer ajuste.
let afmotorCategoryShown = null;

function syncAfmotorCategory() {
  const has = hasAfmotorInclude(workspace);
  if (has === afmotorCategoryShown) return;
  afmotorCategoryShown = has;
  workspace.updateToolbox(
    buildToolboxForBoard(getSetting('board'), getSetting('level'), { withAfmotor: has })
  );
}
window._syncAfmotorCategory = syncAfmotorCategory;
// Acceso para diagnósticos en consola y pruebas manuales.
window._ardublockWorkspace = workspace;

// Al arrastrar un bloque desde el flyout, el evento llega antes de que el bloque
// quede en el workspace: la comprobación se difiere al final del gesto.
let afmotorSyncPending = null;
function scheduleAfmotorSync() {
  if (afmotorSyncPending) return;
  afmotorSyncPending = setTimeout(() => {
    afmotorSyncPending = null;
    syncAfmotorCategory();
  }, 0);
}

// Refrescar toolbox cuando cambian los bloques
workspace.addChangeListener((event) => {
  if (event.type === Blockly.Events.FINISHED_LOADING) {
    syncAfmotorCategory();
    return;
  }
  if (event.type === Blockly.Events.BLOCK_CREATE ||
      event.type === Blockly.Events.BLOCK_DELETE ||
      event.type === Blockly.Events.BLOCK_MOVE ||
      event.type === Blockly.Events.BLOCK_CHANGE) {
    // La sincronización va primero: refreshToolboxSelection puede fallar si el
    // bloque que cambió estaba seleccionado y dejaría la categoría desfasada.
    scheduleAfmotorSync();
    try {
      workspace.refreshToolboxSelection();
    } catch (e) {
      console.warn('[ArduBlock] refreshToolboxSelection:', e.message);
    }
  }
});

// ═══ Carga inicial del workspace ══════════════
(function initWorkspace() {
  const lastName = localStorage.getItem(LAST_KEY);
  if (lastName) {
    const raw = localStorage.getItem(lsKey(lastName));
    if (raw) {
      try {
        const record = JSON.parse(raw);
        let displayName = record.name;
        if (!displayName.endsWith('.ino')) displayName += '.ino';

        // Tabs ANTES que bloques (ver workspace-restore.js): el campo FILE de
        // webserver_serve_file arma sus opciones con los tabs .html cargados.
        restoreWorkspaceState(workspace, { state: record.state, tabs: record.tabs, sketchName: displayName });
        projectInput.value = displayName;

        // Restaurar metadatos de actividad
        if (record.activityMeta && window._applyActivityMeta) {
          window._applyActivityMeta(record.activityMeta);
        }

        return;
      } catch (e) {
        console.warn('[ArduBlock] Último proyecto corrupto, cargando default:', e.message);
      }
    }
  }

  try {
    Blockly.serialization.workspaces.load(getDefaultState(), workspace);
  } catch(e) {
    console.warn('[ArduBlock] Default state:', e.message);
  }
})();

// Ajusta la categoría del shield al estado que quedó cargado.
syncAfmotorCategory();

// ═══ Validación pedagógica ═══════════════════
initValidator(workspace);

// ═══ Protección de nivel ══════════════════════
// Recorre todos los bloques y muestra advertencia si
// requieren un nivel superior al actual. No deshabilita.
export function applyLevelProtection(currentLevel) {
  const allBlocks = workspace.getAllBlocks(false);
  const levelNames = { 1: 'Básico', 2: 'Intermedio', 3: 'Avanzado' };

  for (const block of allBlocks) {
    const requiredLevel = getBlockLevel(block.type);
    if (requiredLevel > currentLevel) {
      block.setWarningText(
        `⚠ Este bloque es de nivel ${levelNames[requiredLevel]}. ` +
        `Cambia a ese nivel en el selector para verlo en la toolbox.`
      );
    } else {
      block.setWarningText(null);
    }
  }
}

// Aplicar protección al cargar y cada vez que se cargue
// un proyecto (Blockly.serialization.workspaces.load dispara
// eventos que terminan en este estado)
applyLevelProtection(getSetting('level'));

// Hook: después de cargar workspace (proyectos/ejemplos),
// re-aplicar protección. Usamos un listener genérico.
workspace.addChangeListener((event) => {
  if (event.type === Blockly.Events.FINISHED_LOADING) {
    applyLevelProtection(getSetting('level'));
  }
});

// Exponer para el hook del validador (que limpia warnings en cada cambio)
window._applyLevelProtection = () => applyLevelProtection(getSetting('level'));

// ═══ Diagnóstico del sistema ══════════════════
// Modal de instalación al cargar + modal de diagnóstico en menú hamburguesa

/**
 * Detecta la plataforma del CLIENTE (navegador), no del servidor.
 * Devuelve { platform, machine, label } — ej: 'win32/AMD64' → 'Windows 64-bit'
 */
function getClientPlatform() {
  const ua = navigator.userAgentData;
  let raw = '';
  if (ua && ua.platform) {
    raw = ua.platform; // ej: 'Windows', 'macOS', 'Linux'
  } else {
    raw = navigator.platform || ''; // ej: 'Win32', 'MacIntel', 'Linux x86_64'
  }

  const rawLower = raw.toLowerCase();
  let platform, machine, label;

  if (rawLower.includes('win')) {
    platform = 'win32';
    machine = 'AMD64'; // asumir 64-bit (Windows 11+ es solo 64-bit)
    label = 'Windows 64-bit';
  } else if (rawLower.includes('mac')) {
    platform = 'darwin';
    // userAgentData diferencia MacARM de MacIntel
    machine = rawLower.includes('arm') ? 'arm64' : 'x86_64';
    label = rawLower.includes('arm') ? 'macOS (Apple Silicon)' : 'macOS (Intel)';
  } else {
    // Linux, ChromeOS, etc.
    platform = 'linux';
    machine = rawLower.includes('aarch64') || rawLower.includes('arm') ? 'aarch64' : 'x86_64';
    label = 'Linux ' + (machine === 'aarch64' ? 'ARM 64-bit' : '64-bit');
  }

  return { platform, machine, label };
}

const cliInstallModal  = document.getElementById('cli-install-modal');
const cliInstallBtn    = document.getElementById('cli-install-btn');
const cliInstallLater  = document.getElementById('cli-install-later');
const cliInstallClose  = document.getElementById('cli-install-close');
const cliInstallStatus = document.getElementById('cli-install-status');
const cliInstallPlatform = document.getElementById('cli-install-platform');

const diagnosticsModal = document.getElementById('diagnostics-modal');
const diagnosticsBody  = document.getElementById('diagnostics-body');
const diagnosticsClose = document.getElementById('diagnostics-close');

function closeCliInstallModal() { cliInstallModal.classList.add('hidden'); }

[cliInstallLater, cliInstallClose].forEach(el => {
  if (el) el.addEventListener('click', closeCliInstallModal);
});

cliInstallModal?.addEventListener('click', (e) => {
  if (e.target === cliInstallModal) closeCliInstallModal();
});

async function installCliFromModal() {
  if (!cliInstallBtn) return;
  cliInstallBtn.disabled = true;
  cliInstallBtn.textContent = '⏳ Instalando...';
  cliInstallStatus.textContent = '';
  cliInstallStatus.className = '';
  try {
    const res = await csrfFetch('/api/arduino-cli/install', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      cliInstallBtn.textContent = '✅ Instalado';
      cliInstallBtn.style.background = '#27ae60';
      cliInstallStatus.textContent = 'arduino-cli instalado correctamente.';
      cliInstallStatus.className = 'success';
      setTimeout(closeCliInstallModal, 2000);
    } else {
      cliInstallBtn.disabled = false;
      cliInstallBtn.textContent = '🔧 Reintentar';
      cliInstallStatus.textContent = 'Error: ' + (data.error || 'falló la instalación');
      cliInstallStatus.className = 'error';
    }
  } catch (e) {
    cliInstallBtn.disabled = false;
    cliInstallBtn.textContent = '🔧 Reintentar';
    cliInstallStatus.textContent = 'Error de conexión: ' + e.message;
    cliInstallStatus.className = 'error';
  }
}

cliInstallBtn?.addEventListener('click', installCliFromModal);

// Verificar al cargar la página
(async function checkCliOnLoad() {
  try {
    const res = await fetch('/api/arduino-cli/status');
    const data = await res.json();
    if (data.available) return;
    if (cliInstallModal && cliInstallPlatform) {
      const client = getClientPlatform();
      cliInstallPlatform.textContent = `Tu sistema: ${client.label} — requiere instalación manual`;
      // Siempre guiar a instalación manual (la auto-instalación es para uso local)
      cliInstallBtn.textContent = '📖 Abrir guía de instalación';
      cliInstallBtn.onclick = () => window.open('https://arduino.github.io/arduino-cli/installation/', '_blank');
      cliInstallModal.classList.remove('hidden');
    }
  } catch (_) { /* backend no disponible */ }
})();

// ═══ Modal de diagnóstico (menú hamburguesa) ═══

function closeDiagnostics() { diagnosticsModal?.classList.add('hidden'); }

diagnosticsClose?.addEventListener('click', closeDiagnostics);
diagnosticsModal?.addEventListener('click', (e) => {
  if (e.target === diagnosticsModal) closeDiagnostics();
});

async function openDiagnostics() {
  if (!diagnosticsModal || !diagnosticsBody) return;
  diagnosticsModal.classList.remove('hidden');
  diagnosticsBody.innerHTML = '<div class="diag-loading">⏳ Verificando...</div>';

  const [cliStatus, drivers, boards] = await Promise.allSettled([
    fetch('/api/arduino-cli/status').then(r => r.json()).catch(() => null),
    fetch('/api/drivers').then(r => r.json()).catch(() => null),
    fetch('/api/boards').then(r => r.json()).catch(() => null),
  ]);

  const cli = cliStatus.value;
  const drv = drivers.value;
  const brd = boards.value;

  let html = '';

  // ── arduino-cli ──
  html += '<div class="diag-section">';
  html += '<h3>🔧 arduino-cli</h3>';
  if (!cli) {
    html += '<div class="diag-row"><span>Backend no disponible</span><span class="diag-error">✕</span></div>';
  } else if (cli.available) {
    html += `<div class="diag-row"><span>Estado</span><span class="diag-ok">✓ Instalado</span></div>`;
  } else {
    html += `<div class="diag-row"><span>Estado</span><span class="diag-error">✕ No encontrado</span></div>`;
    const client = getClientPlatform();
    html += `<div class="diag-row"><span>Tu sistema</span><span class="diag-warn">${client.label}</span></div>`;
    html += `<div class="diag-row"><span></span><button class="diag-btn refresh" id="diag-manual-install">📖 Abrir guía de instalación</button></div>`;
  }
  html += '</div>';

  // ── Drivers USB ──
  html += '<div class="diag-section">';
  html += '<h3>🔌 Drivers USB-Serial</h3>';
  if (!drv || drv.error) {
    html += `<div class="diag-row"><span>${drv?.error || 'No disponible'}</span><span class="diag-warn">⚠</span></div>`;
  } else if (!drv.ports || drv.ports.length === 0) {
    html += '<div class="diag-row"><span>Sin chips detectados</span><span class="diag-ok">✓</span></div>';
  } else {
    for (const p of drv.ports) {
      const icon = p.driver_needed ? '⚠' : '✓';
      const cls = p.driver_needed ? 'diag-warn' : 'diag-ok';
      html += `<div class="diag-row"><span>${p.chip} en ${p.address}</span><span class="${cls}">${icon} ${p.driver_needed ? 'Requiere driver' : 'OK'}</span></div>`;
      if (p.driver_needed) {
        html += `<div class="diag-row"><span></span><a href="${p.driver_url}" target="_blank" class="diag-btn install" style="text-decoration:none;display:inline-block">Descargar driver</a></div>`;
      }
    }
    if (drv.recommendations && drv.recommendations.length > 0) {
      html += '<div class="diag-recommendations">';
      for (const rec of drv.recommendations) {
        html += `<div>💡 ${rec}</div>`;
      }
      html += '</div>';
    }
  }
  html += '</div>';

  // ── Placas ──
  html += '<div class="diag-section">';
  html += '<h3>📟 Placas Arduino</h3>';
  if (!brd || brd.error) {
    html += `<div class="diag-row"><span>${brd?.error || 'No disponible'}</span><span class="diag-warn">⚠</span></div>`;
  } else if (!brd.detected_ports || brd.detected_ports.length === 0) {
    html += '<div class="diag-row"><span>No se detectó ningún Arduino</span><span class="diag-warn">—</span></div>';
    html += '<div class="diag-row"><span style="opacity:0.6">Conectalo por USB</span><span></span></div>';
  } else {
    for (const p of brd.detected_ports) {
      const addr = p.port?.address || p.address || '?';
      const boards = p.matching_boards || [];
      if (boards.length > 0) {
        const names = boards.map(b => b.name || b.fqbn).join(', ');
        html += `<div class="diag-row"><span>${addr}</span><span class="diag-ok">${names}</span></div>`;
      } else if (p.suggested_fqbn && p.compatible_fqbns) {
        // Clon no identificado — ofrecer selector de placa
        const currentBoard = boardSelector?.value || p.suggested_fqbn;
        const label = p.chip_label || 'Clon';
        html += `<div class="diag-row"><span>${addr}</span><span class="diag-warn">${label} — ¿qué placa es?</span></div>`;
        html += `<div class="diag-row" style="flex-wrap:wrap;gap:0.3rem">`;
        for (const f of p.compatible_fqbns) {
          const opt = boardSelector?.querySelector(`option[value="${f}"]`);
          const name = opt ? opt.textContent : f;
          const sel = f === currentBoard ? 'style="background:#27ae60;color:#fff"' : '';
          html += `<button class="diag-btn install diag-board-pick" data-fqbn="${f}" ${sel}>${name}</button>`;
        }
        html += `</div>`;
      } else {
        html += `<div class="diag-row"><span>${addr}</span><span>No identificada</span></div>`;
      }
    }
  }
  html += '</div>';

  html += `<div style="text-align:center;margin-top:0.5rem">
    <button class="diag-btn refresh" id="diag-refresh">🔄 Actualizar</button>
  </div>`;

  diagnosticsBody.innerHTML = html;

  // Event listeners para botones dentro del diagnóstico

  document.getElementById('diag-manual-install')?.addEventListener('click', () => {
    window.open('https://arduino.github.io/arduino-cli/installation/', '_blank');
  });

  document.getElementById('diag-refresh')?.addEventListener('click', openDiagnostics);

  // Botones de selección de placa en diagnóstico
  document.querySelectorAll('.diag-board-pick').forEach(btn => {
    btn.addEventListener('click', () => {
      const fqbn = btn.dataset.fqbn;
      if (boardSelector) {
        boardSelector.value = fqbn;
        boardSelector.dispatchEvent(new Event('change'));
      }
      // Actualizar estilo visual
      document.querySelectorAll('.diag-board-pick').forEach(b => {
        b.style.background = '';
        b.style.color = '';
      });
      btn.style.background = '#27ae60';
      btn.style.color = '#fff';
      showToast(`Placa cambiada a ${btn.textContent}`);
    });
  });
}

// Conectar menú hamburguesa
const hmenuDiagnostics = document.getElementById('hmenu-diagnostics');
hmenuDiagnostics?.addEventListener('click', () => {
  document.getElementById('hamburger-menu')?.classList.add('hidden');
  openDiagnostics();
});

// ═══ beforeunload: confirmar cierre con cambios sin guardar ═══
window.addEventListener('beforeunload', (e) => {
  if (isWorkspaceDirty() && projectInput.value.trim()) {
    e.preventDefault();
  }
});

// ═══ Aplicar idioma al DOM ═══════════════════
applyDOMLanguage();

// ═══ Re-render al cargar la fuente de bloques ═══
// En la primera carga el webfont "Fira Code" aún no está listo y los bloques
// se dibujan con la fuente de respaldo (métricas incorrectas). Cuando la
// fuente termina de cargar, re-renderizamos para re-medir con la fuente real.
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    try {
      const state = Blockly.serialization.workspaces.save(workspace);
      workspace.clear();
      Blockly.serialization.workspaces.load(state, workspace);
    } catch (_) { /* workspace no listo aún */ }
  });
}