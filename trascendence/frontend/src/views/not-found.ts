/**
 * Not Found View (404)
 */

export class NotFoundView {
  private element: HTMLElement | null = null;

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'not-found-view';

    this.element.innerHTML = `
      <div class="not-found-container">
        <div class="not-found-content">
          <h1>404</h1>
          <h2>🏓 Page Not Found</h2>
          <p>The page you're looking for doesn't exist in our mighty Pong contest.</p>
          <div class="not-found-actions">
            <button onclick="window.history.back()" class="btn btn-secondary">
              Go Back
            </button>
            <button class="btn btn-primary" data-route="/">
              Home
            </button>
          </div>
        </div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    // No initialization needed for 404 page
  }

  public destroy(): void {
    this.element = null;
  }
}
