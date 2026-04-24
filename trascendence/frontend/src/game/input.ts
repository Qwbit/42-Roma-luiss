/**
 * Input Handler for Pong Game
 * Manages keyboard input for local and remote games
 */

import { Logger } from '../utils/logger.js';

export type KeyCode = string;
export type InputAction = () => void;

export interface InputBinding {
  keyCode: KeyCode;
  action: InputAction;
  type: 'keydown' | 'keyup';
}

export class InputHandler {
  private keyBindings: Map<string, InputBinding[]> = new Map();
  private pressedKeys: Set<KeyCode> = new Set();
  private logger: Logger;
  private active = true;

  constructor() {
    this.logger = new Logger('InputHandler');
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Keyboard event listeners
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));

    // Focus management
    window.addEventListener('focus', this.handleWindowFocus.bind(this));
    window.addEventListener('blur', this.handleWindowBlur.bind(this));

    // Prevent default behavior for game keys
    document.addEventListener('keydown', this.preventDefaultForGameKeys.bind(this));
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.active) return;

    // Ignore input if user is typing in a form field
    const target = event.target as HTMLElement;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    )) {
      return;
    }

    const keyCode = event.code;

    // Prevent key repeat
    if (this.pressedKeys.has(keyCode)) {
      return;
    }

    this.pressedKeys.add(keyCode);
    this.executeBindings(keyCode, 'keydown');

    this.logger.debug(`Key pressed: ${keyCode}`);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    if (!this.active) return;

    // Ignore input if user is typing in a form field
    const target = event.target as HTMLElement;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    )) {
      return;
    }

    const keyCode = event.code;
    this.pressedKeys.delete(keyCode);
    this.executeBindings(keyCode, 'keyup');

    this.logger.debug(`Key released: ${keyCode}`);
  }

  private handleWindowFocus(): void {
    this.active = true;
    this.logger.debug('Input handler activated (window focus)');
  }

  private handleWindowBlur(): void {
    // Clear all pressed keys when window loses focus
    this.pressedKeys.clear();
    this.active = false;
    this.logger.debug('Input handler deactivated (window blur)');
  }

  private preventDefaultForGameKeys(event: KeyboardEvent): void {
    // Don't prevent default if user is typing in an input field
    const target = event.target as HTMLElement;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    )) {
      return;
    }

    const gameKeys = [
      'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'Space'
    ];

    if (gameKeys.includes(event.code)) {
      event.preventDefault();
    }
  }

  private executeBindings(keyCode: KeyCode, type: 'keydown' | 'keyup'): void {
    const bindings = this.keyBindings.get(keyCode);
    if (!bindings) return;

    bindings
      .filter(binding => binding.type === type)
      .forEach(binding => {
        try {
          binding.action();
        } catch (error) {
          this.logger.error(`Error executing input binding for ${keyCode}:`, error);
        }
      });
  }

  // Public API for binding keys
  public onKeyDown(keyCode: KeyCode, action: InputAction): void {
    this.addBinding(keyCode, action, 'keydown');
  }

  public onKeyUp(keyCode: KeyCode, action: InputAction): void {
    this.addBinding(keyCode, action, 'keyup');
  }

  private addBinding(keyCode: KeyCode, action: InputAction, type: 'keydown' | 'keyup'): void {
    if (!this.keyBindings.has(keyCode)) {
      this.keyBindings.set(keyCode, []);
    }

    const bindings = this.keyBindings.get(keyCode)!;
    bindings.push({ keyCode, action, type });

    this.logger.debug(`Added ${type} binding for ${keyCode}`);
  }

  public removeBinding(keyCode: KeyCode, action: InputAction, type: 'keydown' | 'keyup'): void {
    const bindings = this.keyBindings.get(keyCode);
    if (!bindings) return;

    const index = bindings.findIndex(b => b.action === action && b.type === type);
    if (index !== -1) {
      bindings.splice(index, 1);
      this.logger.debug(`Removed ${type} binding for ${keyCode}`);
    }

    // Clean up empty binding arrays
    if (bindings.length === 0) {
      this.keyBindings.delete(keyCode);
    }
  }

  public clearBindings(keyCode?: KeyCode): void {
    if (keyCode) {
      this.keyBindings.delete(keyCode);
      this.logger.debug(`Cleared bindings for ${keyCode}`);
    } else {
      this.keyBindings.clear();
      this.logger.debug('Cleared all key bindings');
    }
  }

  // Utility methods
  public isKeyPressed(keyCode: KeyCode): boolean {
    return this.pressedKeys.has(keyCode);
  }

  public getPressedKeys(): KeyCode[] {
    return Array.from(this.pressedKeys);
  }

  public setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.pressedKeys.clear();
    }
    this.logger.debug(`Input handler ${active ? 'activated' : 'deactivated'}`);
  }

  public isActive(): boolean {
    return this.active;
  }

  // Predefined key mappings for common game controls
  public setupLocalGameControls(
    player1Up: InputAction,
    player1Down: InputAction,
    player1Stop: InputAction,
    player2Up: InputAction,
    player2Down: InputAction,
    player2Stop: InputAction,
    pauseToggle?: InputAction
  ): void {
    // Player 1 controls (WASD)
    this.onKeyDown('KeyW', player1Up);
    this.onKeyDown('KeyS', player1Down);
    this.onKeyUp('KeyW', player1Stop);
    this.onKeyUp('KeyS', player1Stop);

    // Player 2 controls (Arrow keys)
    this.onKeyDown('ArrowUp', player2Up);
    this.onKeyDown('ArrowDown', player2Down);
    this.onKeyUp('ArrowUp', player2Stop);
    this.onKeyUp('ArrowDown', player2Stop);

    // Pause control
    if (pauseToggle) {
      this.onKeyDown('Space', pauseToggle);
    }

    this.logger.info('Local game controls configured');
  }

  public setupRemoteGameControls(
    playerUp: InputAction,
    playerDown: InputAction,
    playerStop: InputAction,
    pauseToggle?: InputAction
  ): void {
    // Remote player controls (Arrow keys only)
    this.onKeyDown('ArrowUp', playerUp);
    this.onKeyDown('ArrowDown', playerDown);
    this.onKeyUp('ArrowUp', playerStop);
    this.onKeyUp('ArrowDown', playerStop);

    // Alternative controls (WASD)
    this.onKeyDown('KeyW', playerUp);
    this.onKeyDown('KeyS', playerDown);
    this.onKeyUp('KeyW', playerStop);
    this.onKeyUp('KeyS', playerStop);

    // Pause control
    if (pauseToggle) {
      this.onKeyDown('Space', pauseToggle);
    }

    this.logger.info('Remote game controls configured');
  }

  public setupAIGameControls(
    playerUp: InputAction,
    playerDown: InputAction,
    playerStop: InputAction,
    pauseToggle?: InputAction
  ): void {
    // AI game: player controls one paddle
    this.onKeyDown('ArrowUp', playerUp);
    this.onKeyDown('ArrowDown', playerDown);
    this.onKeyUp('ArrowUp', playerStop);
    this.onKeyUp('ArrowDown', playerStop);

    // Alternative controls
    this.onKeyDown('KeyW', playerUp);
    this.onKeyDown('KeyS', playerDown);
    this.onKeyUp('KeyW', playerStop);
    this.onKeyUp('KeyS', playerStop);

    // Pause control
    if (pauseToggle) {
      this.onKeyDown('Space', pauseToggle);
    }

    this.logger.info('AI game controls configured');
  }

  // Input state management
  public saveInputState(): Set<KeyCode> {
    return new Set(this.pressedKeys);
  }

  public restoreInputState(state: Set<KeyCode>): void {
    this.pressedKeys = new Set(state);
  }

  public clearInputState(): void {
    this.pressedKeys.clear();
  }

  // Debug utilities
  public getBindingInfo(): { [key: string]: number } {
    const info: { [key: string]: number } = {};
    this.keyBindings.forEach((bindings, keyCode) => {
      info[keyCode] = bindings.length;
    });
    return info;
  }

  public logCurrentState(): void {
    this.logger.debug('Input Handler State:', {
      isActive: this.active,
      pressedKeys: Array.from(this.pressedKeys),
      bindingCount: this.keyBindings.size,
      bindings: this.getBindingInfo()
    });
  }

  // Cleanup
  public destroy(): void {
    // Remove event listeners
    document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    document.removeEventListener('keyup', this.handleKeyUp.bind(this));
    window.removeEventListener('focus', this.handleWindowFocus.bind(this));
    window.removeEventListener('blur', this.handleWindowBlur.bind(this));
    document.removeEventListener('keydown', this.preventDefaultForGameKeys.bind(this));

    // Clear state
    this.keyBindings.clear();
    this.pressedKeys.clear();
    this.active = false;

    this.logger.info('Input handler destroyed');
  }
}
