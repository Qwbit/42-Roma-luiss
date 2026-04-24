/**
 * Lobby View - Multiplayer Game Lobby
 * Players can create or join game rooms
 */

import { Logger } from '../utils/logger.js';
import { ApiService } from '../services/api.js';
import type { ViewContext } from '../types/app-context.js';

interface GameRoom {
  id: string;
  name: string;
  host: string;
  players: number;
  maxPlayers: number;
  status: 'waiting' | 'playing' | 'finished';
  createdAt: string;
}

export class LobbyView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;
  private rooms: GameRoom[] = [];
  private refreshInterval: number | null = null;
  private api: ApiService;

  constructor() {
    this.logger = new Logger('LobbyView');
    this.api = new ApiService();
  }

  public setContext(context: ViewContext): void {
    this.context = context;
    if (context.apiService) {
      this.api = context.apiService;
    }
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'lobby-view';

    this.element.innerHTML = `
      <div class="lobby-container">
        <div class="lobby-header">
          <h1>🎮 Multiplayer Lobby</h1>
          <p>Create a new game or join an existing one</p>
        </div>

        <div class="lobby-content">
          <div class="create-room-section">
            <h2>Create New Game</h2>
            <form id="create-room-form" class="create-room-form">
              <div class="form-group">
                <label for="room-name">Game Name:</label>
                <input 
                  type="text" 
                  id="room-name" 
                  name="roomName" 
                  placeholder="My Awesome Game"
                  required
                  minlength="1"
                  maxlength="50"
                  value="Test Game"
                />
              </div>
              <button type="submit" class="btn btn-primary" id="create-room-btn">Create Game</button>
            </form>
          </div>

          <div class="rooms-section">
            <div class="rooms-header">
              <h2>Available Games</h2>
              <button id="refresh-rooms" class="btn btn-outline btn-sm">
                <span class="refresh-icon">🔄</span> Refresh
              </button>
            </div>
            
            <div id="rooms-list" class="rooms-list">
              <div class="loading">Loading games...</div>
            </div>
          </div>
        </div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;

    try {
      // Check authentication
      if (!this.context?.authStore.isAuthenticated()) {
        this.showError('Please log in to play multiplayer games.');
        this.context?.router.navigate('/login').catch((error) => {
          this.logger.error('Failed to redirect to login', error);
        });
        return;
      }

      this.setupEventHandlers();
      
      // Load rooms initially
      await this.loadRooms();
      
      // Only start auto-refresh if initial load was successful
      if (this.rooms.length >= 0) {
        this.startAutoRefresh();
      }

      this.logger.info('Lobby view initialized');
    } catch (error) {
      this.logger.error('Failed to initialize lobby view:', error);
      this.showError('Failed to load lobby');
    }
  }

  private setupEventHandlers(): void {
    if (!this.element) return;

    // Create room form
    const createForm = this.element.querySelector('#create-room-form') as HTMLFormElement;
    if (createForm) {
      this.logger.info('Create room form found, attaching event listener');
      createForm.addEventListener('submit', (e) => {
        this.logger.info('Form submit event triggered');
        this.handleCreateRoom(e);
      });
    } else {
      this.logger.error('Create room form NOT found!');
    }

    // Also add click listener to button as fallback
    const createBtn = this.element.querySelector('#create-room-btn') as HTMLButtonElement;
    if (createBtn) {
      this.logger.info('Create room button found, attaching click listener');
      createBtn.addEventListener('click', (e) => {
        this.logger.info('Button click event triggered');
        // Let the form handle it
      });
    }

    // Refresh button
    const refreshBtn = this.element.querySelector('#refresh-rooms') as HTMLButtonElement;
    refreshBtn?.addEventListener('click', () => {
      this.logger.info('Refresh button clicked');
      this.loadRooms();
    });
  }

  private async handleCreateRoom(event: Event): Promise<void> {
    event.preventDefault();
    
    this.logger.info('Create room button clicked');

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const roomName = formData.get('roomName') as string;

    this.logger.info(`Room name from form: "${roomName}"`);

    if (!roomName || roomName.trim().length === 0) {
      this.logger.warn('Empty room name');
      this.showError('Please enter a game name');
      return;
    }

    try {
      this.logger.info(`Sending POST request to create room: ${roomName.trim()}`);
      
      const response = await this.api.post('/game/rooms', {
        name: roomName.trim()
      });

      this.logger.info('Create room response:', response);

      if (response.success && response.data?.roomId) {
        this.logger.info(`Room created successfully: ${response.data.roomId}`);
        form.reset();
        await this.loadRooms();
        
        // Navigate to game room
        const roomId = response.data.roomId;
        this.logger.info(`Navigating to game room: /game/${roomId}`);
        
        this.context?.router.navigate(`/game/${roomId}`).catch((error) => {
          this.logger.error('Failed to navigate to game room', error);
        });
      } else {
        this.logger.error('Create room failed:', response);
        this.showError('Failed to create game room');
      }
    } catch (error) {
      this.logger.error('Failed to create room:', error);
      this.showError(`Failed to create game room: ${error}`);
    }
  }

  private async loadRooms(): Promise<void> {
    try {
      this.logger.info('Loading rooms...');
      
      const response = await this.api.get('/game/rooms');

      this.logger.info('Rooms response:', response);

      if (response.success && response.data) {
        this.rooms = response.data.rooms || [];
        this.logger.info(`Loaded ${this.rooms.length} rooms`);
        this.renderRooms();
      } else {
        this.logger.warn('Failed to load rooms:', response);
        // Don't show error on auto-refresh, just log it
        if (this.rooms.length === 0) {
          this.showError('Failed to load game rooms. Game service may not be running.');
        }
      }
    } catch (error) {
      this.logger.error('Failed to load rooms:', error);
      // Don't show error on auto-refresh, just log it
      if (this.rooms.length === 0) {
        this.showError('Failed to load game rooms. Game service may not be running.');
      }
    }
  }

  private renderRooms(): void {
    const roomsList = this.element?.querySelector('#rooms-list');
    if (!roomsList) return;

    if (this.rooms.length === 0) {
      roomsList.innerHTML = `
        <div class="empty-state">
          <p>No games available</p>
          <p class="hint">Create a new game to get started!</p>
        </div>
      `;
      return;
    }

    roomsList.innerHTML = `
      <table class="rooms-table">
        <thead>
          <tr>
            <th>Game Name</th>
            <th>Host</th>
            <th>Players</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${this.rooms.map(room => this.renderRoomRow(room)).join('')}
        </tbody>
      </table>
    `;

    // Attach join button handlers
    roomsList.querySelectorAll('.join-room-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const roomId = (e.target as HTMLElement).dataset.roomId;
        if (roomId) {
          this.handleJoinRoom(roomId);
        }
      });
    });
  }

  private renderRoomRow(room: GameRoom): string {
    const statusClass = room.status === 'waiting' ? 'status-waiting' : 
                       room.status === 'playing' ? 'status-playing' : 'status-finished';
    
    const canJoin = room.status === 'waiting' && room.players < room.maxPlayers;
    
    return `
      <tr class="room-row ${statusClass}">
        <td class="room-name">${this.escapeHtml(room.name)}</td>
        <td class="room-host">${this.escapeHtml(room.host)}</td>
        <td class="room-players">${room.players}/${room.maxPlayers}</td>
        <td class="room-status">
          <span class="status-badge ${statusClass}">${room.status}</span>
        </td>
        <td class="room-action">
          ${canJoin ? 
            `<button class="btn btn-sm btn-primary join-room-btn" data-room-id="${room.id}">Join</button>` :
            `<button class="btn btn-sm btn-outline" disabled>Full</button>`
          }
        </td>
      </tr>
    `;
  }

  private async handleJoinRoom(roomId: string): Promise<void> {
    try {
      this.logger.info(`Joining room: ${roomId}`);
      
      // Navigate to game room
      this.context?.router.navigate(`/game/${roomId}`).catch((error) => {
        this.logger.error('Failed to navigate to game room', error);
      });
    } catch (error) {
      this.logger.error('Failed to join room:', error);
      this.showError('Failed to join game room');
    }
  }

  private startAutoRefresh(): void {
    this.stopAutoRefresh();
    
    // Refresh rooms every 5 seconds (increased from 3 to reduce load)
    this.refreshInterval = window.setInterval(() => {
      // Only refresh if we're still on the lobby page
      if (this.element && document.contains(this.element)) {
        this.loadRooms().catch(err => {
          this.logger.error('Auto-refresh failed:', err);
        });
      } else {
        // Stop refreshing if element is no longer in DOM
        this.stopAutoRefresh();
      }
    }, 5000);
  }

  private stopAutoRefresh(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
  }

  private showError(message: string): void {
    const existing = this.element?.querySelector('.lobby-error');
    if (existing) existing.remove();

    const errorElement = document.createElement('div');
    errorElement.className = 'lobby-error';
    errorElement.textContent = message;

    const container = this.element?.querySelector('.lobby-container');
    if (container) {
      container.insertBefore(errorElement, container.firstChild);

      setTimeout(() => {
        if (errorElement.parentNode) {
          errorElement.remove();
        }
      }, 5000);
    }
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  public destroy(): void {
    this.stopAutoRefresh();
    this.context = null;
    this.element = null;
  }
}
