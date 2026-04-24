import type { AuthStore } from '../store/auth.js';
import type { Router } from '../router/router.js';
import type { ApiService } from '../services/api.js';

export interface ViewContext {
  authStore: AuthStore;
  router: Router;
  apiService: ApiService;
}

export interface ViewLifecycle {
  render(): Promise<HTMLElement> | HTMLElement;
  init?(): Promise<void> | void;
  destroy?(): void;
  setContext?(context: ViewContext): void;
}

export type ViewConstructor<T extends ViewLifecycle = ViewLifecycle> = new () => T;
