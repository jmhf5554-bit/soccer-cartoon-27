export interface InputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  passHeld: boolean;
  passJustPressed: boolean;
  shootHeld: boolean;
  shootJustPressed: boolean;
  shootJustReleased: boolean;
  pauseJustPressed: boolean;
  menuUp: boolean;
  menuDown: boolean;
  menuLeft: boolean;
  menuRight: boolean;
  menuConfirm: boolean;
  menuBack: boolean;
  controllerConnected: boolean;
  controllerName: string;
  inputMode: 'gamepad' | 'keyboard';
}

export class InputManager {
  private keys = new Set<string>();
  private prevKeys = new Set<string>();
  private prevPadButtons: boolean[] = [];
  private prevAxisDir = { up: false, down: false, left: false, right: false };
  private lastInputMode: 'gamepad' | 'keyboard' = 'keyboard';
  private activePadIndex: number | null = null;
  private activePadName = '';

  // Virtual touch controls for mobile/tablet fallback
  public virtualStick = { x: 0, y: 0 };
  public virtualSprint = false;
  public virtualPass = false;
  public virtualShoot = false;
  private prevVirtualPass = false;
  private prevVirtualShoot = false;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown);
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('blur', this.handleBlur);
      window.addEventListener('gamepadconnected', this.handleGamepadConnected);
      window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    }
  }

  public destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('blur', this.handleBlur);
      window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);
    this.lastInputMode = 'keyboard';
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.keys.clear();
  };

  private handleGamepadConnected = (e: GamepadEvent) => {
    this.activePadIndex = e.gamepad.index;
    this.activePadName = this.cleanPadName(e.gamepad.id);
    this.lastInputMode = 'gamepad';
  };

  private handleGamepadDisconnected = (e: GamepadEvent) => {
    if (this.activePadIndex === e.gamepad.index) {
      this.activePadIndex = null;
      this.activePadName = '';
    }
  };

  private cleanPadName(raw: string): string {
    if (!raw) return 'Controle USB/Bluetooth';
    const lower = raw.toLowerCase();
    if (lower.includes('xbox')) return 'Controle Xbox';
    if (lower.includes('dualsense') || lower.includes('054c')) return 'PlayStation DualSense';
    if (lower.includes('dualshock') || lower.includes('wireless controller')) return 'Controle PlayStation';
    if (lower.includes('pro controller') || lower.includes('057e')) return 'Nintendo Pro Controller';
    return raw.replace(/\s*\(.*?\)\s*/g, '').slice(0, 28) || 'Controle Conectado';
  }

  private isKeyJustPressed(code: string): boolean {
    return this.keys.has(code) && !this.prevKeys.has(code);
  }

  private isKeyJustReleased(code: string): boolean {
    return !this.keys.has(code) && this.prevKeys.has(code);
  }

  public poll(): InputState {
    let kbX = 0;
    let kbY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY += 1;

    if (kbX !== 0 && kbY !== 0) {
      const inv = 1 / Math.SQRT2;
      kbX *= inv;
      kbY *= inv;
    }

    const kbSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyL') || this.keys.has('KeyC');
    const kbPassHeld = this.keys.has('Space') || this.keys.has('KeyJ') || this.keys.has('KeyZ');
    const kbPassJust =
      this.isKeyJustPressed('Space') || this.isKeyJustPressed('KeyJ') || this.isKeyJustPressed('KeyZ');

    const kbShootHeld = this.keys.has('KeyK') || this.keys.has('KeyX') || this.keys.has('Enter');
    const kbShootJust =
      this.isKeyJustPressed('KeyK') || this.isKeyJustPressed('KeyX') || this.isKeyJustPressed('Enter');
    const kbShootRel =
      this.isKeyJustReleased('KeyK') || this.isKeyJustReleased('KeyX') || this.isKeyJustReleased('Enter');

    const kbPauseJust = this.isKeyJustPressed('Escape') || this.isKeyJustPressed('KeyP');

    // Poll Gamepads
    let padX = 0;
    let padY = 0;
    let padSprint = false;
    let padPassHeld = false;
    let padPassJust = false;
    let padShootHeld = false;
    let padShootJust = false;
    let padShootRel = false;
    let padPauseJust = false;
    let padMenuUp = false;
    let padMenuDown = false;
    let padMenuLeft = false;
    let padMenuRight = false;
    let padMenuBack = false;

    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let activePad: Gamepad | null = null;

    if (this.activePadIndex !== null && pads[this.activePadIndex]) {
      activePad = pads[this.activePadIndex];
    } else {
      for (let i = 0; i < pads.length; i++) {
        if (pads[i]) {
          activePad = pads[i];
          this.activePadIndex = i;
          this.activePadName = this.cleanPadName(pads[i]!.id);
          break;
        }
      }
    }

    const controllerConnected = Boolean(activePad && activePad.connected);

    if (activePad && activePad.connected) {
      const deadzone = 0.18;
      let ax = activePad.axes[0] ?? 0;
      let ay = activePad.axes[1] ?? 0;
      const mag = Math.hypot(ax, ay);
      if (mag > deadzone) {
        const clamped = Math.min(1, (mag - deadzone) / (1 - deadzone));
        padX = (ax / mag) * clamped;
        padY = (ay / mag) * clamped;
        this.lastInputMode = 'gamepad';
      }

      const btn = (idx: number) => Boolean(activePad!.buttons[idx]?.pressed || (activePad!.buttons[idx]?.value ?? 0) > 0.35);
      const currButtons = activePad.buttons.map((b) => Boolean(b.pressed || b.value > 0.35));
      const justBtn = (idx: number) => Boolean(currButtons[idx] && !this.prevPadButtons[idx]);
      const relBtn = (idx: number) => Boolean(!currButtons[idx] && this.prevPadButtons[idx]);

      // D-pad buttons 12=Up, 13=Down, 14=Left, 15=Right
      if (btn(14)) padX = -1;
      if (btn(15)) padX = 1;
      if (btn(12)) padY = -1;
      if (btn(13)) padY = 1;

      if (btn(12) || btn(13) || btn(14) || btn(15)) {
        this.lastInputMode = 'gamepad';
      }

      // Menu directional edge detection (D-pad or stick)
      const axisUp = ay < -0.55;
      const axisDown = ay > 0.55;
      const axisLeft = ax < -0.55;
      const axisRight = ax > 0.55;

      padMenuUp = justBtn(12) || (axisUp && !this.prevAxisDir.up);
      padMenuDown = justBtn(13) || (axisDown && !this.prevAxisDir.down);
      padMenuLeft = justBtn(14) || (axisLeft && !this.prevAxisDir.left);
      padMenuRight = justBtn(15) || (axisRight && !this.prevAxisDir.right);
      this.prevAxisDir = { up: axisUp, down: axisDown, left: axisLeft, right: axisRight };

      // Button 0 = A / Cross -> Pass / Switch / Confirm
      padPassHeld = btn(0);
      padPassJust = justBtn(0);

      // Button 1 = B / Circle OR Button 2 = X / Square -> Shoot / Tackle
      padShootHeld = btn(1) || btn(2);
      padShootJust = justBtn(1) || justBtn(2);
      padShootRel = (relBtn(1) || relBtn(2)) && !padShootHeld;

      // Sprint: RT(7), RB(5), LT(6), or Y/Triangle(3)
      padSprint = btn(7) || btn(5) || btn(6) || btn(3);

      // Pause: Start(9) or Select(8)
      padPauseJust = justBtn(9) || justBtn(8);
      padMenuBack = justBtn(1);

      if (currButtons.some(Boolean)) {
        this.lastInputMode = 'gamepad';
      }
      this.prevPadButtons = currButtons;
    } else {
      this.prevPadButtons = [];
      this.prevAxisDir = { up: false, down: false, left: false, right: false };
    }

    // Virtual touch buttons
    const vPassJust = this.virtualPass && !this.prevVirtualPass;
    const vShootJust = this.virtualShoot && !this.prevVirtualShoot;
    const vShootRel = !this.virtualShoot && this.prevVirtualShoot;
    this.prevVirtualPass = this.virtualPass;
    this.prevVirtualShoot = this.virtualShoot;

    let moveX = Math.abs(padX) > 0.05 ? padX : Math.abs(this.virtualStick.x) > 0.05 ? this.virtualStick.x : kbX;
    let moveY = Math.abs(padY) > 0.05 ? padY : Math.abs(this.virtualStick.y) > 0.05 ? this.virtualStick.y : kbY;
    const len = Math.hypot(moveX, moveY);
    if (len > 1) {
      moveX /= len;
      moveY /= len;
    }

    const state: InputState = {
      moveX,
      moveY,
      sprint: kbSprint || padSprint || this.virtualSprint,
      passHeld: kbPassHeld || padPassHeld || this.virtualPass,
      passJustPressed: kbPassJust || padPassJust || vPassJust,
      shootHeld: kbShootHeld || padShootHeld || this.virtualShoot,
      shootJustPressed: kbShootJust || padShootJust || vShootJust,
      shootJustReleased: kbShootRel || padShootRel || vShootRel,
      pauseJustPressed: kbPauseJust || padPauseJust,
      menuUp: this.isKeyJustPressed('ArrowUp') || this.isKeyJustPressed('KeyW') || padMenuUp,
      menuDown: this.isKeyJustPressed('ArrowDown') || this.isKeyJustPressed('KeyS') || padMenuDown,
      menuLeft: this.isKeyJustPressed('ArrowLeft') || this.isKeyJustPressed('KeyA') || padMenuLeft,
      menuRight: this.isKeyJustPressed('ArrowRight') || this.isKeyJustPressed('KeyD') || padMenuRight,
      menuConfirm: this.isKeyJustPressed('Enter') || this.isKeyJustPressed('Space') || padPassJust,
      menuBack: this.isKeyJustPressed('Escape') || padMenuBack,
      controllerConnected,
      controllerName: this.activePadName || 'Nenhum controle detectado',
      inputMode: controllerConnected && this.lastInputMode === 'gamepad' ? 'gamepad' : 'keyboard',
    };

    this.prevKeys = new Set(this.keys);
    return state;
  }
}
