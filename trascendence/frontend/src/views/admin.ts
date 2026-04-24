/**
 * Admin View - User Management Panel
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

interface User {
  id: number;
  email: string;
  display_name: string;
  avatar_url?: string;
  oauth_provider?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export class AdminView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;
  private currentPage: number = 1;
  private totalPages: number = 1;
  private users: User[] = [];
  private currentFriendshipPage: number = 1;
  private totalFriendshipPages: number = 1;
  private friendships: any[] = [];
  private tournaments: any[] = [];
  private tournamentParticipants: Map<number, any[]> = new Map();
  private universalPassword: string | null = null;
  private rooms: any[] = [];

  constructor() {
    this.logger = new Logger('AdminView');
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'admin-view';

    // CRITICAL SECURITY: DOUBLE-CHECK ADMIN PERMISSIONS
    console.log('AdminView render - SECURITY CHECK');
    console.log('Context:', this.context);
    console.log('AuthStore:', this.context?.authStore);
    console.log('Is Authenticated:', this.context?.authStore?.isAuthenticated());
    console.log('Is Admin:', this.context?.authStore?.isAdmin());
    console.log('User:', this.context?.authStore?.getUser());

    // IMMEDIATE BLOCK: No context or authStore
    if (!this.context || !this.context.authStore) {
      console.error('AdminView: SECURITY VIOLATION - No context or authStore');
      this.element.innerHTML = `
        <div class="error-view access-denied">
          <h1>🚫 SECURITY ERROR</h1>
          <p>Authentication system not available.</p>
          <button onclick="window.location.href='/login'">Go to Login</button>
        </div>
      `;
      // Force immediate redirect
      window.location.href = '/login';
      return this.element;
    }

    // IMMEDIATE BLOCK: Not authenticated
    if (!this.context.authStore.isAuthenticated()) {
      console.error('AdminView: SECURITY VIOLATION - User not authenticated');
      this.element.innerHTML = `
        <div class="error-view access-denied">
          <h1>🚫 ACCESS DENIED</h1>
          <p>Authentication required.</p>
          <button onclick="window.location.href='/login'">Go to Login</button>
        </div>
      `;
      // Force immediate redirect
      window.location.href = '/login';
      return this.element;
    }

    // IMMEDIATE BLOCK: Not admin
    if (!this.context.authStore.isAdmin()) {
      console.error('AdminView: SECURITY VIOLATION - User not admin');
      const user = this.context.authStore.getUser();
      console.error('User details:', { id: user?.id, email: user?.email, role: user?.role });

      this.element.innerHTML = `
        <div class="error-view access-denied">
          <h1>🚫 ADMIN ACCESS DENIED</h1>
          <p>Administrator privileges required.</p>
          <p>Current role: ${user?.role || 'unknown'}</p>
          <button onclick="window.location.href='/'">Go to Home</button>
        </div>
      `;
      // Force immediate redirect
      window.location.href = '/';
      return this.element;
    }

    console.log('AdminView: SECURITY CHECK PASSED - User is authenticated admin, rendering panel');

    this.element.innerHTML = `
      <div class="admin-container">
        <h1>🔧 Admin Panel</h1>
        <p>User Management & Testing Interface</p>

        <!-- Registration Test Form -->
        <section class="admin-section">
          <h2>Test Registration</h2>

          <!-- Quick Random User Generator -->
          <div class="quick-actions">
            <button id="generate-random-user" class="btn btn-info">
              🎲 Generate Random User
            </button>
            <button id="generate-multiple-users" class="btn btn-info">
              🎲 Generate 5 Random Users
            </button>
            <button id="generate-many-users" class="btn btn-info">
              🎲 Generate 20 Random Users
            </button>
          </div>

          <!-- Universal Password for Random Users -->
          <div class="universal-password-section">
            <h3>🔑 Universal Password for Random Users</h3>
            <p class="info-text">Set a common password for all randomly generated users (optional)</p>
            <form id="universal-password-form" class="admin-form">
              <div class="form-row">
                <div class="form-group">
                  <label for="universal-password">Universal Password:</label>
                  <input type="password" id="universal-password" name="universalPassword"
                         placeholder="Leave empty for random passwords" minlength="8">
                </div>
                <div class="form-group">
                  <label for="confirm-universal-password">Confirm Password:</label>
                  <input type="password" id="confirm-universal-password" name="confirmUniversalPassword"
                         placeholder="Confirm password">
                </div>
              </div>
              <div class="button-group">
                <button type="submit" class="btn btn-primary">Set Universal Password</button>
                <button type="button" id="clear-universal-password" class="btn btn-secondary">Clear Password</button>
              </div>
              <div id="universal-password-status" class="password-status"></div>
            </form>
          </div>

          <form id="test-register-form" class="admin-form">
            <div class="form-row">
              <div class="form-group">
                <label for="test-email">Email:</label>
                <input type="email" id="test-email" name="email" required>
              </div>
              <div class="form-group">
                <label for="test-display-name">Display Name:</label>
                <input type="text" id="test-display-name" name="displayName"
                       pattern="[A-Za-z0-9_//-]{3,30}" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="test-password">Password:</label>
                <input type="password" id="test-password" name="password"
                       minlength="8" required>
              </div>
              <div class="form-group">
                <label for="test-confirm-password">Confirm Password:</label>
                <input type="password" id="test-confirm-password" name="confirmPassword" required>
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Test Register</button>
          </form>
        </section>

        <!-- Login Test Form -->
        <section class="admin-section">
          <h2>Test Login</h2>
          <form id="test-login-form" class="admin-form">
            <div class="form-row">
              <div class="form-group">
                <label for="login-email">Email:</label>
                <input type="email" id="login-email" name="email" required>
              </div>
              <div class="form-group">
                <label for="login-password">Password:</label>
                <input type="password" id="login-password" name="password" required>
              </div>
            </div>
            <button type="submit" class="btn btn-secondary">Test Login</button>
          </form>
        </section>

        <!-- User Management -->
        <section class="admin-section">
          <h2>User Management</h2>

          <div class="user-controls">
            <button id="refresh-users" class="btn btn-info">Refresh Users</button>
            <div class="pagination-info">
              <span id="user-count">Loading...</span>
            </div>
          </div>

          <div class="users-table-container">
            <table id="users-table" class="users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Email</th>
                  <th>Display Name</th>
                  <th>OAuth</th>
                  <th>Active</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="users-tbody">
                <tr>
                  <td colspan="7" class="loading">Loading users...</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pagination">
            <button id="prev-page" class="btn btn-sm" disabled>Previous</button>
            <span id="page-info">Page 1 of 1</span>
            <button id="next-page" class="btn btn-sm" disabled>Next</button>
          </div>
        </section>

        <!-- Delete User Form -->
        <section class="admin-section">
          <h2>User Account Management</h2>
          <div class="delete-options">
            <div class="delete-info">
              <p><strong>Soft Delete:</strong> Deactivates user (can be restored)</p>
              <p><strong>Hard Delete:</strong> Permanently removes from database (cannot be undone)</p>
              <p><strong>Reactivate:</strong> Restores a deactivated user account</p>
            </div>
          </div>

          <form id="delete-user-form" class="admin-form">
            <div class="form-group">
              <label for="delete-identifier">User ID, Display Name, or Email:</label>
              <input type="text" id="delete-identifier" name="identifier"
                     placeholder="123 or username or user@example.com" required>
            </div>
            <div class="button-group">
              <button type="submit" class="btn btn-warning" data-delete-type="soft">
                Soft Delete (Deactivate)
              </button>
              <button type="button" class="btn btn-success" id="reactivate-btn">
                Reactivate Account
              </button>
              <button type="button" class="btn btn-danger" id="hard-delete-btn">
                Hard Delete (Permanent)
              </button>
            </div>
          </form>
        </section>

        <!-- Friendship Management -->
        <section class="admin-section">
          <h2>Friendship Management</h2>

          <div class="friendship-controls">
            <button id="refresh-friendships" class="btn btn-info">Refresh Friendships</button>
            <div class="pagination-info">
              <span id="friendship-count">Loading...</span>
            </div>
          </div>

          <!-- Create Friendship Form -->
          <form id="create-friendship-form" class="admin-form">
            <h3>Create Friendship</h3>
            <div class="form-row">
              <div class="form-group">
                <label for="requester">Requester (ID, Name, or Email):</label>
                <input type="text" id="requester" name="requester"
                       placeholder="1 or username or user@example.com" required>
              </div>
              <div class="form-group">
                <label for="addressee">Addressee (ID, Name, or Email):</label>
                <input type="text" id="addressee" name="addressee"
                       placeholder="2 or friend or friend@example.com" required>
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Create Friendship</button>
          </form>

          <!-- Friendships Table -->
          <div class="friendships-table-container">
            <table id="friendships-table" class="users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Requester</th>
                  <th>Addressee</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="friendships-tbody">
                <tr>
                  <td colspan="6" class="loading">Loading friendships...</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pagination" id="friendship-pagination">
            <button id="prev-friendship-page" class="btn btn-sm" disabled>Previous</button>
            <span id="friendship-page-info">Page 1 of 1</span>
            <button id="next-friendship-page" class="btn btn-sm" disabled>Next</button>
          </div>
        </section>

        <!-- Game Room Management -->
        <section class="admin-section">
          <h2>Game Room Management</h2>

          <div class="room-controls">
            <button id="refresh-rooms" class="btn btn-info">Refresh Rooms</button>
            <div class="pagination-info">
              <span id="room-count">Loading...</span>
            </div>
          </div>

          <!-- Rooms Table -->
          <div class="rooms-table-container">
            <table id="rooms-table" class="users-table">
              <thead>
                <tr>
                  <th>Room ID</th>
                  <th>Name</th>
                  <th>Host</th>
                  <th>Players</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="rooms-tbody">
                <tr>
                  <td colspan="7" class="loading">Loading rooms...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Tournament Management -->
        <section class="admin-section">
          <h2>Tournament Management</h2>

          <div class="tournament-controls">
            <button id="refresh-tournaments" class="btn btn-info">Refresh Tournaments</button>
          </div>

          <!-- Create Tournament Form -->
          <form id="create-tournament-form" class="admin-form">
            <h3>Create Tournament</h3>
            <div class="form-row">
              <div class="form-group">
                <label for="tournament-name">Tournament Name:</label>
                <input type="text" id="tournament-name" name="name"
                       placeholder="Epic Pong Championship" required minlength="3" maxlength="100">
              </div>
              <div class="form-group">
                <label for="max-participants">Max Participants:</label>
                <select id="max-participants" name="maxParticipants" required>
                  <option value="4">4 Players</option>
                  <option value="8" selected>8 Players</option>
                  <option value="16">16 Players</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="game-mode">Game Mode:</label>
              <select id="game-mode" name="gameMode" required>
                <option value="local" selected>🎮 Local (Same Keyboard)</option>
                <option value="remote">🌐 Remote (Multiplayer Online)</option>
              </select>
              <small class="form-help">
                Local: Players alternate on same keyboard<br>
                Remote: Online multiplayer matches
              </small>
            </div>

            <!-- Player Names Section (for Local modes) -->
            <div id="player-names-section" style="display: block;">
              <h3>Player Names</h3>
              <div id="player-names-container"></div>
              <small class="form-help">Enter the names of all participants</small>
            </div>

            <button type="submit" class="btn btn-primary">Create Tournament</button>
          </form>

          <!-- Tournaments Table -->
          <div class="tournaments-table-container">
            <table id="tournaments-table" class="users-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Created By</th>
                  <th>Players</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="tournaments-tbody">
                <tr>
                  <td colspan="5" class="loading">Loading tournaments...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Messages -->
        <div id="admin-messages" class="admin-messages"></div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    // CRITICAL SECURITY: Re-check permissions before initializing
    if (!this.element || !this.context) {
      console.error('AdminView init: Missing element or context');
      return;
    }

    if (!this.context.authStore || !this.context.authStore.isAuthenticated() || !this.context.authStore.isAdmin()) {
      console.error('AdminView init: SECURITY VIOLATION - Invalid permissions during init');
      // Force redirect and stop initialization
      window.location.href = '/';
      return;
    }

    console.log('AdminView init: Security check passed, initializing admin panel');

    this.setupEventListeners();
    await this.loadUsers();
    await this.loadFriendships();
    await this.loadRooms();
    await this.loadTournaments();
  }

  private setupEventListeners(): void {
    if (!this.element) return;

    // Random User Generators
    const generateRandomBtn = this.element.querySelector('#generate-random-user') as HTMLButtonElement;
    const generateMultipleBtn = this.element.querySelector('#generate-multiple-users') as HTMLButtonElement;
    const generateManyBtn = this.element.querySelector('#generate-many-users') as HTMLButtonElement;

    generateRandomBtn.addEventListener('click', () => this.generateRandomUsers(1));
    generateMultipleBtn.addEventListener('click', () => this.generateRandomUsers(5));
    generateManyBtn.addEventListener('click', () => this.generateRandomUsers(20));

    // Test Registration Form
    const testRegisterForm = this.element.querySelector('#test-register-form') as HTMLFormElement;
    testRegisterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleTestRegister(testRegisterForm);
    });

    // Test Login Form
    const testLoginForm = this.element.querySelector('#test-login-form') as HTMLFormElement;
    testLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleTestLogin(testLoginForm);
    });

    // Delete User Form (Soft Delete)
    const deleteUserForm = this.element.querySelector('#delete-user-form') as HTMLFormElement;
    deleteUserForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleDeleteUser(deleteUserForm, false);
    });

    // Hard Delete Button
    const hardDeleteBtn = this.element.querySelector('#hard-delete-btn') as HTMLButtonElement;
    hardDeleteBtn.addEventListener('click', async () => {
      await this.handleDeleteUser(deleteUserForm, true);
    });

    // Reactivate Button
    const reactivateBtn = this.element.querySelector('#reactivate-btn') as HTMLButtonElement;
    reactivateBtn.addEventListener('click', async () => {
      await this.handleReactivateUser(deleteUserForm);
    });

    // Refresh Users Button
    const refreshBtn = this.element.querySelector('#refresh-users') as HTMLButtonElement;
    refreshBtn.addEventListener('click', () => this.loadUsers());

    // Pagination
    const prevBtn = this.element.querySelector('#prev-page') as HTMLButtonElement;
    const nextBtn = this.element.querySelector('#next-page') as HTMLButtonElement;

    prevBtn.addEventListener('click', () => this.changePage(this.currentPage - 1));
    nextBtn.addEventListener('click', () => this.changePage(this.currentPage + 1));

    // Friendship Management
    const createFriendshipForm = this.element.querySelector('#create-friendship-form') as HTMLFormElement;
    createFriendshipForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleCreateFriendship(createFriendshipForm);
    });

    const refreshFriendshipsBtn = this.element.querySelector('#refresh-friendships') as HTMLButtonElement;
    refreshFriendshipsBtn.addEventListener('click', () => this.loadFriendships());

    const prevFriendshipBtn = this.element.querySelector('#prev-friendship-page') as HTMLButtonElement;
    const nextFriendshipBtn = this.element.querySelector('#next-friendship-page') as HTMLButtonElement;

    prevFriendshipBtn.addEventListener('click', () => this.changeFriendshipPage(this.currentFriendshipPage - 1));
    nextFriendshipBtn.addEventListener('click', () => this.changeFriendshipPage(this.currentFriendshipPage + 1));

    // Tournament Management
    const createTournamentForm = this.element.querySelector('#create-tournament-form') as HTMLFormElement;
    createTournamentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleCreateTournament(createTournamentForm);
    });

    // Dynamic player names for local/AI tournaments
    const gameModeSelect = this.element.querySelector('#game-mode') as HTMLSelectElement;
    const maxParticipantsSelect = this.element.querySelector('#max-participants') as HTMLSelectElement;

    if (gameModeSelect && maxParticipantsSelect) {
      const updatePlayerNames = () => {
        const gameMode = gameModeSelect.value;
        const maxParticipants = parseInt(maxParticipantsSelect.value);
        this.updatePlayerNamesSection(gameMode, maxParticipants);
      };

      gameModeSelect.addEventListener('change', updatePlayerNames);
      maxParticipantsSelect.addEventListener('change', updatePlayerNames);

      // Initial update
      updatePlayerNames();
    }

    const refreshRoomsBtn = this.element.querySelector('#refresh-rooms') as HTMLButtonElement;
    refreshRoomsBtn.addEventListener('click', () => this.loadRooms());

    const refreshTournamentsBtn = this.element.querySelector('#refresh-tournaments') as HTMLButtonElement;
    refreshTournamentsBtn.addEventListener('click', () => this.loadTournaments());

    // Universal Password Form
    const universalPasswordForm = this.element.querySelector('#universal-password-form') as HTMLFormElement;
    universalPasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleSetUniversalPassword(universalPasswordForm);
    });

    const clearUniversalPasswordBtn = this.element.querySelector('#clear-universal-password') as HTMLButtonElement;
    clearUniversalPasswordBtn.addEventListener('click', () => this.handleClearUniversalPassword());

    // Event listeners for table actions (registered once)
    this.element.addEventListener('deleteUser', async (e: any) => {
      const { id: userId, hard: isHardDelete } = e.detail;

      const warningMsg = isHardDelete
        ? `⚠️ WARNING: This will PERMANENTLY DELETE user ID ${userId} from the database!\n\nThis action CANNOT be undone!\n\nAre you absolutely sure?`
        : `Are you sure you want to deactivate user ID ${userId}?\n\n(User can be restored later)`;

      if (!confirm(warningMsg)) {
        return;
      }

      // Extra confirmation for hard delete
      if (isHardDelete) {
        const confirmation = prompt(`Type "DELETE" to confirm permanent deletion of user ID: ${userId}`);
        if (confirmation !== 'DELETE') {
          this.showMessage('Hard delete cancelled - confirmation failed', 'info');
          return;
        }
      }

      try {
        if (isHardDelete) {
          await this.context?.apiService.hardDeleteUser(userId);
          this.showMessage(`User ${userId} PERMANENTLY deleted`, 'success');
        } else {
          await this.context?.apiService.deleteUser(userId);
          this.showMessage(`User ${userId} deactivated`, 'success');
        }
        await this.loadUsers();
      } catch (error) {
        this.logger.error('Delete user failed:', error);
        this.showMessage('Delete failed', 'error');
      }
    });

    this.element.addEventListener('reactivateUser', async (e: any) => {
      const { id: userId } = e.detail;

      if (!confirm(`Are you sure you want to reactivate user ID ${userId}?`)) {
        return;
      }

      try {
        await this.context?.apiService.reactivateUser(userId);
        this.showMessage(`User ${userId} reactivated successfully`, 'success');
        await this.loadUsers();
      } catch (error) {
        this.logger.error('Reactivate user failed:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.showMessage(`Reactivate failed: ${errorMessage}`, 'error');
      }
    });

    this.element.addEventListener('deleteTournament', async (e: any) => {
      const { id, createdBy } = e.detail;

      if (!confirm(`Are you sure you want to delete this tournament?`)) {
        return;
      }

      try {
        // Get current user ID and role
        let userId = null;
        let userRole = null;
        try {
          const response = await this.context?.apiService.getCurrentUser();
          userId = response.user?.id || response.id || null;
          userRole = response.user?.role || response.role || 'user';
          this.logger.info('Delete tournament as:', { userId, userRole });
        } catch (error) {
          this.showMessage('Please login to delete tournaments', 'error');
          return;
        }

        if (!userId) {
          this.showMessage('User ID not found. Please login again.', 'error');
          return;
        }

        await this.context?.apiService.deleteTournament(id, userId, userRole);
        this.showMessage('Tournament deleted successfully', 'success');
        await this.loadTournaments();
      } catch (error) {
        this.logger.error('Delete tournament failed:', error);
        const message = error instanceof Error ? error.message : 'Delete failed';
        this.showMessage(`Delete failed: ${message}`, 'error');
      }
    });

    this.element.addEventListener('deleteRoom', async (e: any) => {
      const { roomId } = e.detail;

      if (!confirm(`Are you sure you want to delete room ${roomId}?\n\nThis will disconnect all players.`)) {
        return;
      }

      try {
        await this.context?.apiService.deleteRoom(roomId);
        this.showMessage('Room deleted successfully', 'success');
        await this.loadRooms();
      } catch (error) {
        this.logger.error('Delete room failed:', error);
        const message = error instanceof Error ? error.message : 'Delete failed';
        this.showMessage(`Delete failed: ${message}`, 'error');
      }
    });
  }

  private generateRandomUser(): { email: string; displayName: string; password: string } {
    // Random name components
    const firstNames = ['Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Avery', 'Quinn', 'Sage', 'River'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
    const adjectives = ['Cool', 'Fast', 'Smart', 'Brave', 'Swift', 'Bold', 'Wise', 'Epic', 'Pro', 'Elite'];
    const nouns = ['Panda', 'Tiger', 'Eagle', 'Dragon', 'Phoenix', 'Wolf', 'Hawk', 'Lion', 'Bear', 'Fox'];

    // Generate random components
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const randomNum = Math.floor(Math.random() * 9999);

    // Generate email
    const emailPrefix = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randomNum}`;
    const domains = ['test.com', 'example.com', 'demo.com', 'sample.com'];
    const domain = domains[Math.floor(Math.random() * domains.length)];
    const email = `${emailPrefix}@${domain}`;

    // Generate display name
    const displayName = `${adjective}${noun}${randomNum}`;

    // Use universal password if set, otherwise generate random password
    const password = this.universalPassword || `Test${randomNum}!Pass`;

    return { email, displayName, password };
  }

  private async handleSetUniversalPassword(form: HTMLFormElement): Promise<void> {
    const formData = new FormData(form);
    const password = String(formData.get('universalPassword') || '').trim();
    const confirmPassword = String(formData.get('confirmUniversalPassword') || '').trim();

    const statusDiv = this.element?.querySelector('#universal-password-status');
    if (!statusDiv) return;

    // Clear password if empty
    if (!password) {
      this.universalPassword = null;
      statusDiv.innerHTML = '<span class="status-info">✓ Universal password cleared - random passwords will be used</span>';
      form.reset();
      return;
    }

    // Validate password length
    if (password.length < 8) {
      statusDiv.innerHTML = '<span class="status-error">✗ Password must be at least 8 characters</span>';
      return;
    }

    // Validate password match
    if (password !== confirmPassword) {
      statusDiv.innerHTML = '<span class="status-error">✗ Passwords do not match</span>';
      return;
    }

    // Set universal password
    this.universalPassword = password;
    statusDiv.innerHTML = '<span class="status-success">✓ Universal password set successfully</span>';
    this.showMessage('Universal password set - all new random users will use this password', 'success');
    form.reset();
  }

  private handleClearUniversalPassword(): void {
    this.universalPassword = null;

    const statusDiv = this.element?.querySelector('#universal-password-status');
    if (statusDiv) {
      statusDiv.innerHTML = '<span class="status-info">✓ Universal password cleared</span>';
    }

    const form = this.element?.querySelector('#universal-password-form') as HTMLFormElement;
    if (form) {
      form.reset();
    }

    this.showMessage('Universal password cleared - random passwords will be used', 'info');
  }

  private async generateRandomUsers(count: number): Promise<void> {
    if (!this.context) return;

    if (!confirm(`Generate ${count} random test user${count > 1 ? 's' : ''}?`)) {
      return;
    }

    const generateBtn = this.element?.querySelector('#generate-random-user') as HTMLButtonElement;
    const generateMultipleBtn = this.element?.querySelector('#generate-multiple-users') as HTMLButtonElement;
    const generateManyBtn = this.element?.querySelector('#generate-many-users') as HTMLButtonElement;

    try {
      // Disable all buttons
      if (generateBtn) generateBtn.disabled = true;
      if (generateMultipleBtn) generateMultipleBtn.disabled = true;
      if (generateManyBtn) generateManyBtn.disabled = true;

      let successCount = 0;
      let failCount = 0;

      this.showMessage(`Generating ${count} random users...`, 'info');

      for (let i = 0; i < count; i++) {
        try {
          const userData = this.generateRandomUser();

          await this.context.apiService.post('/auth/register', {
            email: userData.email,
            password: userData.password,
            display_name: userData.displayName
          });

          successCount++;
          this.logger.info(`Generated user ${i + 1}/${count}: ${userData.email}`);

          // Small delay to avoid overwhelming the server
          if (count > 5) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        } catch (error) {
          failCount++;
          this.logger.error(`Failed to generate user ${i + 1}/${count}:`, error);
        }
      }

      // Show results
      if (successCount > 0) {
        this.showMessage(
          `✅ Successfully generated ${successCount} user${successCount > 1 ? 's' : ''}${failCount > 0 ? ` (${failCount} failed)` : ''}`,
          'success'
        );
        await this.loadUsers(); // Refresh user list
      } else {
        this.showMessage(`❌ Failed to generate users`, 'error');
      }
    } catch (error) {
      this.logger.error('Random user generation failed:', error);
      this.showMessage('Failed to generate random users', 'error');
    } finally {
      // Re-enable buttons
      if (generateBtn) generateBtn.disabled = false;
      if (generateMultipleBtn) generateMultipleBtn.disabled = false;
      if (generateManyBtn) generateManyBtn.disabled = false;
    }
  }

  private async handleTestRegister(form: HTMLFormElement): Promise<void> {
    if (!this.context) return;

    const formData = new FormData(form);
    const email = String(formData.get('email') || '').trim();
    const displayName = String(formData.get('displayName') || '').trim();
    const password = String(formData.get('password') || '');
    const confirmPassword = String(formData.get('confirmPassword') || '');

    if (password !== confirmPassword) {
      this.showMessage('Passwords do not match', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const originalText = submitBtn.textContent;

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Registering...';

      const response = await this.context.apiService.post('/auth/register', {
        email,
        password,
        display_name: displayName
      });

      this.showMessage(`User registered successfully: ${response.user.email}`, 'success');
      form.reset();
      await this.loadUsers(); // Refresh user list
    } catch (error) {
      this.logger.error('Test registration failed:', error);
      const message = error instanceof Error ? error.message : 'Registration failed';
      this.showMessage(`Registration failed: ${message}`, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  private async handleTestLogin(form: HTMLFormElement): Promise<void> {
    if (!this.context) return;

    const formData = new FormData(form);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');

    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const originalText = submitBtn.textContent;

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Logging in...';

      const response = await this.context.apiService.post('/auth/login', {
        email,
        password
      });

      this.showMessage(`Login successful: ${response.user.email}`, 'success');
      form.reset();
    } catch (error) {
      this.logger.error('Test login failed:', error);
      const message = error instanceof Error ? error.message : 'Login failed';
      this.showMessage(`Login failed: ${message}`, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  private async handleReactivateUser(form: HTMLFormElement): Promise<void> {
    if (!this.context) return;

    const formData = new FormData(form);
    const identifier = String(formData.get('identifier') || '').trim();

    this.logger.info('handleReactivateUser called with identifier:', identifier);

    if (!identifier) {
      this.showMessage('Please enter a user identifier', 'error');
      return;
    }

    if (!confirm(`Are you sure you want to reactivate user: ${identifier}?`)) {
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const hardDeleteBtn = this.element?.querySelector('#hard-delete-btn') as HTMLButtonElement;
    const reactivateBtn = this.element?.querySelector('#reactivate-btn') as HTMLButtonElement;
    const originalText = reactivateBtn?.textContent;

    try {
      if (submitBtn) submitBtn.disabled = true;
      if (hardDeleteBtn) hardDeleteBtn.disabled = true;
      if (reactivateBtn) {
        reactivateBtn.disabled = true;
        reactivateBtn.textContent = 'Reactivating...';
      }

      this.logger.info('Calling reactivateUser API with identifier:', identifier);
      const response = await this.context.apiService.reactivateUser(identifier);
      this.logger.info('Reactivate response:', response);
      this.showMessage(`User reactivated: ${identifier}`, 'success');

      form.reset();
      await this.loadUsers(); // Refresh user list
    } catch (error) {
      this.logger.error('Reactivate user failed:', error);
      const message = error instanceof Error ? error.message : 'Reactivate failed';
      this.showMessage(`Reactivate failed: ${message}`, 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (hardDeleteBtn) hardDeleteBtn.disabled = false;
      if (reactivateBtn) {
        reactivateBtn.disabled = false;
        reactivateBtn.textContent = originalText || 'Reactivate Account';
      }
    }
  }

  private async handleDeleteUser(form: HTMLFormElement, hardDelete: boolean = false): Promise<void> {
    if (!this.context) return;

    const formData = new FormData(form);
    const identifier = String(formData.get('identifier') || '').trim();

    if (!identifier) {
      this.showMessage('Please enter a user identifier', 'error');
      return;
    }

    // Different confirmation messages based on delete type
    const deleteType = hardDelete ? 'PERMANENTLY DELETE' : 'deactivate';
    const warningMsg = hardDelete
      ? `⚠️ WARNING: This will PERMANENTLY DELETE user "${identifier}" from the database!\n\nThis action CANNOT be undone!\n\nAre you absolutely sure?`
      : `Are you sure you want to deactivate user: ${identifier}?\n\n(User can be restored later)`;

    if (!confirm(warningMsg)) {
      return;
    }

    // Extra confirmation for hard delete
    if (hardDelete) {
      const confirmation = prompt(`Type "DELETE" to confirm permanent deletion of user: ${identifier}`);
      if (confirmation !== 'DELETE') {
        this.showMessage('Hard delete cancelled - confirmation failed', 'info');
        return;
      }
    }

    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const hardDeleteBtn = this.element?.querySelector('#hard-delete-btn') as HTMLButtonElement;
    const reactivateBtn = this.element?.querySelector('#reactivate-btn') as HTMLButtonElement;
    const originalText = submitBtn.textContent;

    try {
      if (submitBtn) submitBtn.disabled = true;
      if (hardDeleteBtn) hardDeleteBtn.disabled = true;
      if (reactivateBtn) reactivateBtn.disabled = true;
      submitBtn.textContent = hardDelete ? 'Permanently Deleting...' : 'Deactivating...';

      if (hardDelete) {
        await this.context.apiService.hardDeleteUser(identifier);
        this.showMessage(`User PERMANENTLY deleted: ${identifier}`, 'success');
      } else {
        await this.context.apiService.deleteUser(identifier);
        this.showMessage(`User deactivated: ${identifier}`, 'success');
      }

      form.reset();
      await this.loadUsers(); // Refresh user list
    } catch (error) {
      this.logger.error('Delete user failed:', error);
      const message = error instanceof Error ? error.message : 'Delete failed';
      this.showMessage(`Delete failed: ${message}`, 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (hardDeleteBtn) hardDeleteBtn.disabled = false;
      if (reactivateBtn) reactivateBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  private async loadUsers(): Promise<void> {
    if (!this.context) return;

    try {
      const response = await this.context.apiService.getAllUsers(this.currentPage, 20);

      this.users = response.users || [];
      this.totalPages = response.totalPages || 1;

      this.renderUsersTable();
      this.updatePagination();
      this.updateUserCount(response.total || 0);
    } catch (error) {
      this.logger.error('Failed to load users:', error);
      this.showMessage('Failed to load users', 'error');
      this.renderUsersTable([]); // Show empty table
    }
  }

  private renderUsersTable(users: User[] = this.users): void {
    const tbody = this.element?.querySelector('#users-tbody');
    if (!tbody) return;

    if (users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="no-data">No users found</td></tr>';
      return;
    }

    tbody.innerHTML = users.map(user => `
      <tr>
        <td>${user.id}</td>
        <td>${this.escapeHtml(user.email)}</td>
        <td>${this.escapeHtml(user.display_name)}</td>
        <td>${user.oauth_provider || '-'}</td>
        <td>
          <span class="status ${user.is_active ? 'active' : 'inactive'}">
            ${user.is_active ? 'Active' : 'Inactive'}
          </span>
        </td>
        <td>${new Date(user.created_at).toLocaleDateString()}</td>
        <td>
          <button class="btn btn-sm btn-success"
                  onclick="this.closest('.admin-view').dispatchEvent(new CustomEvent('reactivateUser', {detail: {id: '${user.id}'}}))"
                  ${user.is_active ? 'disabled' : ''}>
            Activate
          </button>
          <button class="btn btn-sm btn-warning"
                  onclick="this.closest('.admin-view').dispatchEvent(new CustomEvent('deleteUser', {detail: {id: '${user.id}', hard: false}}))"
                  ${!user.is_active ? 'disabled' : ''}>
            Deactivate
          </button>
          <button class="btn btn-sm btn-danger"
                  onclick="this.closest('.admin-view').dispatchEvent(new CustomEvent('deleteUser', {detail: {id: '${user.id}', hard: true}}))">
            Delete
          </button>
        </td>
      </tr>
    `).join('');
  }

  private updatePagination(): void {
    const prevBtn = this.element?.querySelector('#prev-page') as HTMLButtonElement;
    const nextBtn = this.element?.querySelector('#next-page') as HTMLButtonElement;
    const pageInfo = this.element?.querySelector('#page-info');

    if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
    if (nextBtn) nextBtn.disabled = this.currentPage >= this.totalPages;
    if (pageInfo) pageInfo.textContent = `Page ${this.currentPage} of ${this.totalPages}`;
  }

  private updateUserCount(total: number): void {
    const userCount = this.element?.querySelector('#user-count');
    if (userCount) {
      userCount.textContent = `Total Users: ${total}`;
    }
  }

  private async changePage(newPage: number): Promise<void> {
    if (newPage < 1 || newPage > this.totalPages) return;

    this.currentPage = newPage;
    await this.loadUsers();
  }

  private showMessage(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    const messagesContainer = this.element?.querySelector('#admin-messages');
    if (!messagesContainer) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = `admin-message ${type}`;
    messageDiv.textContent = message;

    messagesContainer.appendChild(messageDiv);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      messageDiv.remove();
    }, 5000);

    // Scroll to message
    messageDiv.scrollIntoView({ behavior: 'smooth' });
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private async handleCreateFriendship(form: HTMLFormElement): Promise<void> {
    if (!this.context) return;

    const formData = new FormData(form);
    const requester = String(formData.get('requester') || '').trim();
    const addressee = String(formData.get('addressee') || '').trim();

    if (!requester || !addressee) {
      this.showMessage('Both requester and addressee are required', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const originalText = submitBtn.textContent;

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating...';

      await this.context.apiService.createFriendship(requester, addressee);

      this.showMessage(`Friendship created: ${requester} → ${addressee}`, 'success');
      form.reset();
      await this.loadFriendships();
    } catch (error) {
      this.logger.error('Create friendship failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to create friendship';
      this.showMessage(`Failed: ${message}`, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  private async loadFriendships(): Promise<void> {
    if (!this.context) return;

    try {
      const response = await this.context.apiService.getAllFriendships(this.currentFriendshipPage, 50);

      this.friendships = response.friendships || [];
      this.totalFriendshipPages = response.totalPages || 1;

      this.renderFriendshipsTable();
      this.updateFriendshipPagination();
      this.updateFriendshipCount(response.total || 0);
    } catch (error) {
      this.logger.error('Failed to load friendships:', error);
      this.showMessage('Failed to load friendships', 'error');
      this.renderFriendshipsTable([]);
    }
  }

  private renderFriendshipsTable(friendships: any[] = this.friendships): void {
    const tbody = this.element?.querySelector('#friendships-tbody');
    if (!tbody) return;

    if (friendships.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="no-data">No friendships found</td></tr>';
      return;
    }

    tbody.innerHTML = friendships.map(friendship => `
      <tr>
        <td>${friendship.id}</td>
        <td>
          <strong>${this.escapeHtml(friendship.requester_name)}</strong><br>
          <small>${this.escapeHtml(friendship.requester_email)}</small>
        </td>
        <td>
          <strong>${this.escapeHtml(friendship.addressee_name)}</strong><br>
          <small>${this.escapeHtml(friendship.addressee_email)}</small>
        </td>
        <td>
          <span class="status-badge status-${friendship.status}">
            ${friendship.status}
          </span>
        </td>
        <td>${new Date(friendship.created_at).toLocaleDateString()}</td>
        <td>
          <select class="status-select" data-requester="${friendship.requester_id}" data-addressee="${friendship.addressee_id}">
            <option value="">Change Status...</option>
            <option value="pending" ${friendship.status === 'pending' ? 'disabled' : ''}>Pending</option>
            <option value="accepted" ${friendship.status === 'accepted' ? 'disabled' : ''}>Accepted</option>
            <option value="declined" ${friendship.status === 'declined' ? 'disabled' : ''}>Declined</option>
            <option value="blocked" ${friendship.status === 'blocked' ? 'disabled' : ''}>Blocked</option>
          </select>
          <button class="btn btn-sm btn-danger" onclick="this.closest('.admin-view').dispatchEvent(new CustomEvent('deleteFriendship', {detail: {requester: '${friendship.requester_id}', addressee: '${friendship.addressee_id}'}}))">
            Delete
          </button>
        </td>
      </tr>
    `).join('');

    // Add event listeners for status selects
    const selects = tbody.querySelectorAll('.status-select');
    selects.forEach(select => {
      select.addEventListener('change', async (e) => {
        const target = e.target as HTMLSelectElement;
        const requester = target.dataset.requester!;
        const addressee = target.dataset.addressee!;
        const status = target.value;

        if (status) {
          try {
            await this.context?.apiService.updateFriendshipStatus(requester, addressee, status);
            this.showMessage(`Friendship status updated to ${status}`, 'success');
            await this.loadFriendships();
          } catch (error) {
            this.logger.error('Update friendship status failed:', error);
            this.showMessage('Failed to update friendship status', 'error');
          }
        }
      });
    });

    // Add event listener for delete buttons
    this.element?.addEventListener('deleteFriendship', async (e: any) => {
      const { requester, addressee } = e.detail;

      if (confirm(`Are you sure you want to delete this friendship?`)) {
        try {
          await this.context?.apiService.deleteFriendship(requester, addressee);
          this.showMessage('Friendship deleted successfully', 'success');
          await this.loadFriendships();
        } catch (error) {
          this.logger.error('Delete friendship failed:', error);
          this.showMessage('Delete failed', 'error');
        }
      }
    });
  }

  private updateFriendshipPagination(): void {
    const prevBtn = this.element?.querySelector('#prev-friendship-page') as HTMLButtonElement;
    const nextBtn = this.element?.querySelector('#next-friendship-page') as HTMLButtonElement;
    const pageInfo = this.element?.querySelector('#friendship-page-info');

    if (prevBtn) prevBtn.disabled = this.currentFriendshipPage <= 1;
    if (nextBtn) nextBtn.disabled = this.currentFriendshipPage >= this.totalFriendshipPages;
    if (pageInfo) pageInfo.textContent = `Page ${this.currentFriendshipPage} of ${this.totalFriendshipPages}`;
  }

  private updateFriendshipCount(total: number): void {
    const friendshipCount = this.element?.querySelector('#friendship-count');
    if (friendshipCount) {
      friendshipCount.textContent = `Total Friendships: ${total}`;
    }
  }

  private async changeFriendshipPage(newPage: number): Promise<void> {
    if (newPage < 1 || newPage > this.totalFriendshipPages) return;

    this.currentFriendshipPage = newPage;
    await this.loadFriendships();
  }

  private updatePlayerNamesSection(gameMode: string, maxParticipants: number): void {
    const section = this.element?.querySelector('#player-names-section') as HTMLElement;
    const container = this.element?.querySelector('#player-names-container');

    if (!section || !container) return;

    // Show section only for local mode
    if (gameMode === 'local') {
      section.style.display = 'block';

      // Generate input fields
      let html = '';
      for (let i = 1; i <= maxParticipants; i++) {
        html += `
          <div class="form-group">
            <label for="player-${i}">Player ${i}:</label>
            <input
              type="text"
              id="player-${i}"
              name="player${i}"
              required
              minlength="2"
              maxlength="20"
              placeholder="Player ${i} Name"
              pattern="[A-Za-z0-9_//-]{2,20}"
            >
          </div>
        `;
      }
      container.innerHTML = html;
    } else {
      section.style.display = 'none';
      container.innerHTML = '';
    }
  }

  private async handleCreateTournament(form: HTMLFormElement): Promise<void> {
    if (!this.context) return;

    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const maxParticipants = parseInt(String(formData.get('maxParticipants') || '8'));
    const gameMode = String(formData.get('gameMode') || 'local') as 'local' | 'ai' | 'remote';

    if (!name) {
      this.showMessage('Tournament name is required', 'error');
      return;
    }

    // Collect player names for local mode
    const playerNames: string[] = [];
    if (gameMode === 'local') {
      for (let i = 1; i <= maxParticipants; i++) {
        const playerInput = form.querySelector(`#player-${i}`) as HTMLInputElement;
        const playerName = playerInput?.value.trim();
        if (!playerName) {
          this.showMessage(`Player ${i} name is required`, 'error');
          return;
        }
        playerNames.push(playerName);
      }

      // Check for duplicate names
      const uniqueNames = new Set(playerNames);
      if (uniqueNames.size !== playerNames.length) {
        this.showMessage('Player names must be unique', 'error');
        return;
      }
    }

    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const originalText = submitBtn.textContent;

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating...';

      // Get current user ID if logged in
      let userId = null;
      try {
        const response = await this.context.apiService.getCurrentUser();
        // Handle different response structures
        userId = response.user?.id || response.id || null;
        this.logger.info('Creating tournament with userId:', userId);
      } catch (error) {
        this.logger.warn('No user logged in, creating tournament as anonymous');
      }

      this.logger.info('Creating tournament:', { name, maxParticipants, gameMode, userId, playerNames });

      const response = await this.context.apiService.createTournament(name, maxParticipants, userId, gameMode);
      const tournament = response.tournament;

      // For local mode, automatically add all players
      if (gameMode === 'local') {
        for (const playerName of playerNames) {
          await this.context.apiService.joinTournamentById(tournament.id, userId, playerName);
        }
      }

      this.showMessage(`Tournament created: ${name}`, 'success');
      form.reset();

      // Reset player names section
      this.updatePlayerNamesSection('local', 8);

      await this.loadTournaments();
    } catch (error) {
      this.logger.error('Create tournament failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to create tournament';
      this.showMessage(`Failed: ${message}`, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  private async loadTournaments(): Promise<void> {
    if (!this.context) return;

    try {
      const response = await this.context.apiService.getAllTournaments();
      this.tournaments = response.tournaments || [];

      // Load participants for each tournament
      for (const tournament of this.tournaments) {
        try {
          const details = await this.context.apiService.getTournament(tournament.id);
          this.tournamentParticipants.set(tournament.id, details.participants || []);
        } catch (error) {
          this.logger.error(`Failed to load participants for tournament ${tournament.id}:`, error);
          this.tournamentParticipants.set(tournament.id, []);
        }
      }

      this.renderTournamentsTable();
    } catch (error) {
      this.logger.error('Failed to load tournaments:', error);
      this.showMessage('Failed to load tournaments', 'error');
      this.renderTournamentsTable([]);
    }
  }

  private renderTournamentsTable(tournaments: any[] = this.tournaments): void {
    const tbody = this.element?.querySelector('#tournaments-tbody');
    if (!tbody) return;

    if (tournaments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="no-data">No tournaments found</td></tr>';
      return;
    }

    tbody.innerHTML = tournaments.map(tournament => {
      const participants = this.tournamentParticipants.get(tournament.id) || [];
      const statusClass = tournament.status === 'open' ? 'active' :
        tournament.status === 'in_progress' ? 'warning' : 'inactive';
      const statusText = tournament.status === 'open' ? 'Waiting for Players' :
        tournament.status === 'in_progress' ? 'In Progress' :
          tournament.status === 'completed' ? 'Finished' : 'Cancelled';

      return `
        <tr>
          <td>${this.escapeHtml(tournament.name)}</td>
          <td>${tournament.created_by_name || 'Anonymous'}</td>
          <td>${tournament.current_participants}/${tournament.max_participants}</td>
          <td>
            <span class="status ${statusClass}">
              ${statusText}
            </span>
          </td>
          <td>
            <button class="btn btn-sm btn-danger"
                    onclick="this.closest('.admin-view').dispatchEvent(new CustomEvent('deleteTournament', {detail: {id: ${tournament.id}, createdBy: ${tournament.created_by}}}))">
              Delete
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Note: Event listener for delete is registered once in setupEventListeners
  }

  private async loadRooms(): Promise<void> {
    if (!this.context) return;

    try {
      const response = await this.context.apiService.get('/game/rooms');
      this.rooms = response.data?.rooms || [];

      this.renderRoomsTable();
      this.updateRoomCount(this.rooms.length);
    } catch (error) {
      this.logger.error('Failed to load rooms:', error);
      this.showMessage('Failed to load rooms', 'error');
      this.renderRoomsTable([]);
    }
  }

  private renderRoomsTable(rooms: any[] = this.rooms): void {
    const tbody = this.element?.querySelector('#rooms-tbody');
    if (!tbody) return;

    if (rooms.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="no-data">No active rooms</td></tr>';
      return;
    }

    tbody.innerHTML = rooms.map(room => {
      const statusClass = room.status === 'waiting' ? 'active' :
        room.status === 'playing' ? 'warning' :
          room.status === 'paused' ? 'inactive' : 'inactive';
      const statusText = room.status === 'waiting' ? 'Waiting' :
        room.status === 'playing' ? 'Playing' :
          room.status === 'paused' ? 'Paused' : 'Finished';

      return `
        <tr>
          <td><small>${this.escapeHtml(room.id)}</small></td>
          <td>${this.escapeHtml(room.name)}</td>
          <td>${this.escapeHtml(room.host)}</td>
          <td>${room.players}/${room.maxPlayers}</td>
          <td>
            <span class="status ${statusClass}">
              ${statusText}
            </span>
          </td>
          <td>${new Date(room.createdAt).toLocaleString()}</td>
          <td>
            <button class="btn btn-sm btn-danger"
                    onclick="this.closest('.admin-view').dispatchEvent(new CustomEvent('deleteRoom', {detail: {roomId: '${room.id}'}}))">
              Delete
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  private updateRoomCount(total: number): void {
    const roomCount = this.element?.querySelector('#room-count');
    if (roomCount) {
      roomCount.textContent = `Active Rooms: ${total}`;
    }
  }

  public destroy(): void {
    this.element = null;
    this.context = null;
    this.users = [];
    this.friendships = [];
    this.tournaments = [];
    this.tournamentParticipants.clear();
    this.rooms = [];
  }
}
