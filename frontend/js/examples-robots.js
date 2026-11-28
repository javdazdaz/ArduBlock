/**
 * ArduBlock — Ejemplos: robots
 *
 * Programas de la línea de robótica, convertidos desde los sketches de
 * `~/Arduino/`. La sección agrupa cada robot y sus variantes.
 */

import _smarsUltrasonico from '../../examples/blockly-states/ardublock-examples/robots/smars-ultrasonico.json';
import _smarsPasoAPaso from '../../examples/blockly-states/ardublock-examples/robots/smars-paso-a-paso.json';
import _smarsServos from '../../examples/blockly-states/ardublock-examples/robots/smars-servos.json';
import _smarsCompara from '../../examples/blockly-states/ardublock-examples/robots/smars-evasion-compara.json';
import _smarsAlterna from '../../examples/blockly-states/ardublock-examples/robots/smars-evasion-alterna.json';
import _smarsPared from '../../examples/blockly-states/ardublock-examples/robots/smars-evasion-pared.json';

export const robotExamples = [
  {
    name: 'SMARS con ultrasónico',
    source: 'ardublock-examples',
    category: 'robots',
    description: {
      es: 'Robot 2WD con dos motores DC en el shield: mide la distancia, la informa por el monitor serie y esquiva lo que tenga a menos de 20 cm',
      en: '2WD robot with two DC motors on the shield: measures distance, reports it on the serial monitor and avoids anything closer than 20 cm'
    },
    comment: {
      es: '/*\n  SMARS con ultrasónico\n\n  Robot 2WD con dos motores DC en el shield:\n  M1 a la izquierda y M2 a la derecha. El\n  HC-SR04 usa TRIG en A1 y ECHO en A0, que en\n  el R4 son los pines 15 y 14.\n\n  loop()   mide cada vuelta, informa por el\n           monitor serie y, si la distancia baja\n           de 20 cm, retrocede 300 ms, gira a la\n           derecha 400 ms y sigue; si el camino\n           está libre, avanza.\n\n  La velocidad va de 180 en línea recta a 170\n  en la maniobra.\n\n  ArduBlock — 2026\n*/',
      en: '/*\n  SMARS with ultrasonic sensor\n\n  2WD robot with two DC motors on the shield:\n  M1 on the left and M2 on the right. The\n  HC-SR04 uses TRIG on A1 and ECHO on A0,\n  which are pins 15 and 14 on the R4.\n\n  loop()   measures on every pass, reports on\n           the serial monitor and, when the\n           distance drops below 20 cm, backs up\n           for 300 ms, turns right for 400 ms and\n           carries on; otherwise it moves forward.\n\n  Speed goes from 180 straight ahead to 170\n  in the manoeuvre.\n\n  ArduBlock — 2026\n*/'
    },
    state: _smarsUltrasonico,
    board: 'arduino:renesas_uno:unor4wifi',
  },
  {
    name: 'SMARS con paso a paso',
    source: 'ardublock-examples',
    category: 'robots',
    description: {
      es: 'Dos motores 28BYJ-48 con ULN2003 en lugar del shield: mide con el HC-SR04 y, bajo 20 cm, retrocede, gira y sigue',
      en: 'Two 28BYJ-48 motors with ULN2003 instead of the shield: measures with the HC-SR04 and, below 20 cm, backs up, turns and carries on'
    },
    comment: {
      es: '/*\n  SMARS con motores paso a paso\n\n  Dos 28BYJ-48 con su ULN2003: pasoIzq en\n  los pines 8, 9, 10 y 11; pasoDer en los\n  pines 4, 5, 6 y 7. El HC-SR04 usa TRIG en\n  A1 y ECHO en A0, que en el R4 son los\n  pines 15 y 14.\n\n  El montaje espejado hace girar un motor al\n  revés del otro: avanzar es 1024 pasos en\n  pasoIzq y -1024 en pasoDer.\n\n  loop()   mide, lo informa por el monitor\n           serie y, bajo 20 cm, retrocede 500\n           pasos, gira a la derecha otros 500\n           y sigue. Con 2048 pasos por vuelta,\n           500 son casi un cuarto de giro y\n           tardan 1,2 s a 12 RPM.\n\n  El montaje no usa el shield AFMotor: los\n  motores van directo a la placa y los\n  ULN2003 llevan alimentación aparte, de 5 a\n  6 V, con GND común.\n\n  ArduBlock — 2026\n*/',
      en: '/*\n  SMARS with stepper motors\n\n  Two 28BYJ-48 with their ULN2003: pasoIzq on\n  pins 8, 9, 10 and 11; pasoDer on pins 4, 5,\n  6 and 7. The HC-SR04 uses TRIG on A1 and\n  ECHO on A0, which are pins 15 and 14 on the\n  R4.\n\n  The mirrored mount turns one motor opposite\n  to the other: forward is 1024 steps on\n  pasoIzq and -1024 on pasoDer.\n\n  loop()   measures, reports on the serial\n           monitor and, below 20 cm, backs up\n           500 steps, turns right another 500\n           and carries on. At 2048 steps per\n           turn, 500 is nearly a quarter turn\n           and takes 1.2 s at 12 RPM.\n\n  This build does not use the AFMotor shield:\n  the motors go straight to the board and the\n  ULN2003 boards get their own 5 to 6 V\n  supply with a common ground.\n\n  ArduBlock — 2026\n*/'
    },
    state: _smarsPasoAPaso,
    board: 'arduino:renesas_uno:unor4wifi',
  },
  {
    name: 'SMARS con servos',
    source: 'ardublock-examples',
    category: 'robots',
    description: {
      es: 'Dos servos de rotación continua en los conectores del shield: el pulso fija la velocidad y el centro de cada servo se calibra',
      en: 'Two continuous-rotation servos on the shield connectors: the pulse sets speed and each servo centre is calibrated'
    },
    comment: {
      es: '/*\n  SMARS con servos de rotación continua\n\n  servoIzq en el pin 9 y servoDer en el 10,\n  los dos conectores de servo del shield. El\n  HC-SR04 usa TRIG en A1 y ECHO en A0.\n\n  El pulso fija velocidad, no posición: 90\n  detiene y 45 y 135 giran en sentidos\n  opuestos. Como el montaje espejado invierte\n  un lado, avanzar es 45 en el izquierdo y\n  135 en el derecho.\n\n  loop()   mide, y bajo 20 cm retrocede\n           300 ms, gira 350 ms y sigue.\n\n  El servo frena en el punto de parada, sin\n  inercia, así que los tiempos son más\n  cortos que con motor DC.\n\n  Dos servos piden fuente externa de 5 a 6 V\n  y 2 A con GND común: el regulador de la\n  placa no alcanza.\n\n  ArduBlock — 2026\n*/',
      en: '/*\n  SMARS with continuous-rotation servos\n\n  servoIzq on pin 9 and servoDer on pin 10,\n  the two servo connectors of the shield. The\n  HC-SR04 uses TRIG on A1 and ECHO on A0.\n\n  The pulse sets speed, not position: 90 stops\n  and 45 and 135 turn in opposite directions.\n  Since the mirrored mount inverts one side,\n  forward is 45 on the left and 135 on the\n  right.\n\n  loop()   measures and, below 20 cm, backs up\n           for 300 ms, turns for 350 ms and\n           carries on.\n\n  The servo brakes at the stop point, with no\n  inertia, so the timings are shorter than\n  with a DC motor.\n\n  Two servos need an external 5 to 6 V, 2 A\n  supply with a common ground: the board\n  regulator cannot feed them.\n\n  ArduBlock — 2026\n*/'
    },
    state: _smarsServos,
    board: 'arduino:renesas_uno:unor4wifi',
  },
  {
    name: 'SMARS: gira al lado más libre',
    source: 'ardublock-examples',
    category: 'robots',
    description: {
      es: 'Dos HC-SR04, uno por lado: avanza con 25 cm o más en ambos y gira hacia el que tiene más espacio',
      en: 'Two HC-SR04, one per side: moves on with 25 cm or more on both and turns towards the side with more room'
    },
    comment: {
      es: '/*\n  SMARS: gira al lado con más espacio\n\n  Dos HC-SR04: usDer con TRIG en A1 y ECHO\n  en A0; usIzq con TRIG en A3 y ECHO en A2.\n  Los cuatro números son los del core: en el\n  R4, A0 a A3 son 14 a 17.\n\n  loop()   mide los dos lados. Con 25 cm o más\n           en ambos, avanza 1024 pasos. Si uno\n           está cerrado, gira 500 pasos hacia\n           el lado que tiene más espacio.\n\n  Con dos sensores no hace falta barrido ni\n  servo extra: la decisión sale de comparar\n  las dos lecturas del mismo momento.\n\n  ArduBlock — 2026\n*/',
      en: '/*\n  SMARS: turns towards the freer side\n\n  Two HC-SR04: usDer with TRIG on A1 and ECHO\n  on A0; usIzq with TRIG on A3 and ECHO on A2.\n  Those numbers are the core ones: on the R4,\n  A0 to A3 are 14 to 17.\n\n  loop()   reads both sides. With 25 cm or more\n           on both, it moves 1024 steps. When\n           one side is closed, it turns 500\n           steps towards the side with more\n           room.\n\n  Two sensors need no sweep and no extra\n  servo: the decision comes from comparing\n  both readings taken at the same moment.\n\n  ArduBlock — 2026\n*/'
    },
    state: _smarsCompara,
    board: 'arduino:renesas_uno:unor4wifi',
  },
  {
    name: 'SMARS: alterna el lado',
    source: 'ardublock-examples',
    category: 'robots',
    description: {
      es: 'Una variable recuerda el último giro y lo invierte: dos obstáculos seguidos no se esquivan por el mismo lado',
      en: 'A variable remembers the last turn and flips it: two obstacles in a row are not avoided on the same side'
    },
    comment: {
      es: '/*\n  SMARS: alterna el lado del giro\n\n  Un HC-SR04 con TRIG en A1 y ECHO en A0. La\n  variable lado arranca en 1 y cambia de\n  signo después de cada esquiva.\n\n  loop()   mide, y bajo 20 cm gira 500 pasos\n           al lado que marca la variable y la\n           invierte con lado = 0 - lado.\n\n  Con un solo sensor el giro fijo deja al\n  robot oscilando contra la misma esquina;\n  alternar el lado lo saca en el segundo\n  intento.\n\n  ArduBlock — 2026\n*/',
      en: '/*\n  SMARS: alternates the turning side\n\n  One HC-SR04 with TRIG on A1 and ECHO on A0.\n  The lado variable starts at 1 and flips sign\n  after every avoidance.\n\n  loop()   measures and, below 20 cm, turns 500\n           steps to the side held in the\n           variable, then flips it with\n           lado = 0 - lado.\n\n  With a single sensor a fixed turn leaves the\n  robot bouncing against the same corner;\n  alternating the side gets it out on the\n  second try.\n\n  ArduBlock — 2026\n*/'
    },
    state: _smarsAlterna,
    board: 'arduino:renesas_uno:unor4wifi',
  },
  {
    name: 'SMARS: sigue la pared',
    source: 'ardublock-examples',
    category: 'robots',
    description: {
      es: 'Un sensor frontal y otro lateral: mantiene entre 15 y 25 cm de la pared y gira cuando el frente se cierra',
      en: 'A front sensor and a side sensor: keeps 15 to 25 cm from the wall and turns when the front closes in'
    },
    comment: {
      es: '/*\n  SMARS: sigue la pared\n\n  usFrente con TRIG en A1 y ECHO en A0;\n  usLado con TRIG en A3 y ECHO en A2, mirando\n  al costado derecho.\n\n  loop()   con el frente libre, corrige la\n           distancia al lateral: sobre 25 cm\n           gira 300 pasos a la derecha, bajo\n           15 cm gira 300 a la izquierda, y en\n           la franja de 15 a 25 avanza 1024\n           pasos. Si el frente baja de 20 cm,\n           gira a la izquierda para buscar\n           espacio.\n\n  La franja evita las correcciones continuas:\n  dentro de 15 a 25 cm el robot va recto y no\n  oscila contra la pared.\n\n  ArduBlock — 2026\n*/',
      en: '/*\n  SMARS: follows the wall\n\n  usFrente with TRIG on A1 and ECHO on A0;\n  usLado with TRIG on A3 and ECHO on A2, facing\n  the right side.\n\n  loop()   with the front clear, corrects the\n           side distance: above 25 cm it turns\n           300 steps right, below 15 cm it\n           turns 300 left, and inside the 15 to\n           25 band it moves 1024 steps. When the\n           front drops below 20 cm it turns left\n           to look for room.\n\n  The band avoids constant corrections: from\n  15 to 25 cm the robot goes straight and\n  does not oscillate against the wall.\n\n  ArduBlock — 2026\n*/'
    },
    state: _smarsPared,
    board: 'arduino:renesas_uno:unor4wifi',
  },
];
