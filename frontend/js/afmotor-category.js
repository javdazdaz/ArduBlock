/**
 * ArduBlock — bloques del shield AFMotor.
 *
 * Los bloques del shield dependen de la librería AFMotor_R4.h. La categoría
 * "Motor AF" solo aparece cuando el proyecto incluye ese header, y se retira
 * cuando se borra: sin el include los bloques generan un sketch que no compila.
 */

export const AFMOTOR_INCLUDE = 'AFMotor_R4.h';

/** ¿El workspace tiene el include del shield? */
export function hasAfmotorInclude(workspace) {
  if (!workspace) return false;
  return workspace.getAllBlocks(false).some(block =>
    block.type === 'library_include' &&
    block.getFieldValue('LIB') === AFMOTOR_INCLUDE
  );
}

/** Contenido de la categoría cuando el include está presente. */
export const AFMOTOR_CATEGORY_BLOCKS = [
  { kind: 'block', type: 'afmotor_dc_create', level: 3 },
  { kind: 'block', type: 'afmotor_dc_speed', level: 3 },
  { kind: 'block', type: 'afmotor_dc_speed_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_dc_run', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_create', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_speed', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_speed_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_step', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_onestep', level: 3 },
  { kind: 'block', type: 'afmotor_stepper_release', level: 3 },
  { kind: 'block', type: 'afmotor_servo_create', level: 3 },
  { kind: 'block', type: 'afmotor_servo_attach', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write_us', level: 3 },
  { kind: 'block', type: 'afmotor_servo_write_us_advanced', level: 3 },
  { kind: 'block', type: 'afmotor_servo_read', level: 3 },
  { kind: 'block', type: 'afmotor_servo_detach', level: 3 },
];
