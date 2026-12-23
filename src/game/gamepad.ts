export interface GamepadInputSnapshot {
  connected: boolean;
  name: string;
  moveX: number;
  moveY: number;
  attackHeld: boolean;
  attackPressed: boolean;
  dodgePressed: boolean;
  skill1Pressed: boolean;
  skill2Pressed: boolean;
  pausePressed: boolean;
  confirmPressed: boolean;
  cancelPressed: boolean;
}

const DEADZONE = 0.2;
const TRIGGER_THRESHOLD = 0.35;

const EMPTY_SNAPSHOT: GamepadInputSnapshot = {
  connected: false,
  name: '',
  moveX: 0,
  moveY: 0,
  attackHeld: false,
  attackPressed: false,
  dodgePressed: false,
  skill1Pressed: false,
  skill2Pressed: false,
  pausePressed: false,
  confirmPressed: false,
  cancelPressed: false,
};

let prevButtons: Record<string, boolean> = {};
let activePadIndex: number | null = null;
let lastRumbleAt = 0;

function readButton(gp: Gamepad, index: number, threshold = 0.5): boolean {
  const btn = gp.buttons[index];
  if (!btn) return false;
  return btn.pressed || btn.value >= threshold;
}

function getActiveGamepad(): Gamepad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;

  if (activePadIndex !== null) {
    const existing = pads[activePadIndex];
    if (existing && existing.connected) return existing;
    activePadIndex = null;
  }

  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad && pad.connected) {
      activePadIndex = pad.index;
      return pad;
    }
  }
  return null;
}

export function hasConnectedGamepad(): boolean {
  return getActiveGamepad() !== null;
}

export function resetGamepadState(): void {
  prevButtons = {};
}

export function pollGamepad(): GamepadInputSnapshot {
  const gp = getActiveGamepad();
  if (!gp) {
    prevButtons = {};
    return EMPTY_SNAPSHOT;
  }

  const next = {
    a: readButton(gp, 0),
    b: readButton(gp, 1),
    x: readButton(gp, 2),
    y: readButton(gp, 3),
    lb: readButton(gp, 4),
    rb: readButton(gp, 5),
    lt: readButton(gp, 6, TRIGGER_THRESHOLD),
    rt: readButton(gp, 7, TRIGGER_THRESHOLD),
    start: readButton(gp, 9),
    dpadUp: readButton(gp, 12),
    dpadDown: readButton(gp, 13),
    dpadLeft: readButton(gp, 14),
    dpadRight: readButton(gp, 15),
  };

  const pressed = (key: keyof typeof next): boolean => next[key] && !prevButtons[key];

  // Radial deadzone on left analog stick so diagonals feel smooth and responsive
  const rawX = gp.axes[0] ?? 0;
  const rawY = gp.axes[1] ?? 0;
  const mag = Math.hypot(rawX, rawY);
  let stickX = 0;
  let stickY = 0;
  if (mag > DEADZONE) {
    const scaled = Math.min(1, (mag - DEADZONE) / (1 - DEADZONE));
    stickX = (rawX / mag) * scaled;
    stickY = (rawY / mag) * scaled;
  }

  let dpadX = 0;
  let dpadY = 0;
  if (next.dpadLeft) dpadX -= 1;
  if (next.dpadRight) dpadX += 1;
  if (next.dpadUp) dpadY -= 1;
  if (next.dpadDown) dpadY += 1;

  // Prefer D-Pad when held; otherwise use analog stick
  let moveX = dpadX !== 0 || dpadY !== 0 ? dpadX : stickX;
  let moveY = dpadX !== 0 || dpadY !== 0 ? dpadY : stickY;
  const moveMag = Math.hypot(moveX, moveY);
  if (moveMag > 1) {
    moveX /= moveMag;
    moveY /= moveMag;
  }

  const attackHeld = next.a || next.x || next.rt;
  const attackPressed = pressed('a') || pressed('x') || pressed('rt');
  const dodgePressed = pressed('b') || pressed('rb');
  const skill1Pressed = pressed('y') || pressed('lb');
  const skill2Pressed = pressed('lt');
  const pausePressed = pressed('start');
  const confirmPressed = pressed('a');
  const cancelPressed = pressed('b');

  prevButtons = next;

  return {
    connected: true,
    name: gp.id || 'Gamepad',
    moveX,
    moveY,
    attackHeld,
    attackPressed,
    dodgePressed,
    skill1Pressed,
    skill2Pressed,
    pausePressed,
    confirmPressed,
    cancelPressed,
  };
}

export function rumbleGamepad(weakMagnitude: number, strongMagnitude: number, durationMs: number): void {
  const gp = getActiveGamepad();
  if (!gp) return;

  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - lastRumbleAt < 45) return;
  lastRumbleAt = now;

  try {
    const actuator = (gp as Gamepad & {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          params: { startDelay?: number; duration: number; weakMagnitude: number; strongMagnitude: number }
        ) => Promise<unknown>;
      };
    }).vibrationActuator;
    if (actuator && typeof actuator.playEffect === 'function') {
      void actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.max(20, Math.min(400, durationMs)),
          weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
          strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
        })
        .catch(() => {
          // Ignore browsers/controllers that reject haptic playback
        });
    }
  } catch {
    // Ignore unsupported vibration APIs
  }
}
