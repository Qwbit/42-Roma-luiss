/**
 * Profile View - Clean and Functional
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

interface User {
  id: number;
  email: string;
  displayName: string;
  avatarUrl?: string;
  isOnline: boolean;
  createdAt: string;
}

interface Stats {
  totalMatches: number;
  wins: number;
  losses: number;
  winRate: number;
  tournamentsPlayed: number;
  currentWinStreak: number;
}

interface Friend {
  id: number;
  displayName: string;
  avatarUrl: string;
  isOnline: boolean;
}

interface Match {
  id: number;
  result: 'win' | 'loss' | 'draw';
  opponent: {
    id: number;
    alias: string;
  };
  score: {
    player: number;
    opponent: number;
  };
  playedAt: string;
}

export class ProfileView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;
  private user: User | null = null;
  private stats: Stats | null = null;
  private friends: Friend[] = [];
  private matches: Match[] = [];
  private pendingRequests: any[] = [];
  private searchTimeout: number | null = null;
  private refreshInterval: number | null = null;

  constructor() {
    this.logger = new Logger('ProfileView');
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'profile-view';

    this.element.innerHTML = `
      <div class="profile-container">
        <h1>👤 My Profile</h1>

        <!-- Profile Card -->
        <section class="profile-section">
          <h2>Profile Information</h2>
          <div class="profile-card">
            <div class="avatar-section">
              <img id="user-avatar" src="/default-avatar.svg" alt="Avatar" class="avatar">
              <div class="avatar-upload">
                <input type="file" id="avatar-input" accept="image/*" style="display: none;">
                <button id="upload-avatar-btn" class="btn btn-sm btn-secondary">Change Avatar</button>
              </div>
            </div>
            <div class="profile-details">
              <div class="detail-row">
                <label>Display Name:</label>
                <div class="detail-value">
                  <span id="display-name">Loading...</span>
                  <button id="edit-name-btn" class="btn btn-sm btn-secondary">Edit</button>
                </div>
              </div>
              <div class="detail-row">
                <label>Email:</label>
                <div class="detail-value">
                  <span id="user-email">Loading...</span>
                  <button id="edit-email-btn" class="btn btn-sm btn-secondary">Edit</button>
                </div>
              </div>
              <div class="detail-row">
                <label>Member Since:</label>
                <span id="member-since">Loading...</span>
              </div>
              <div class="detail-row">
                <label>Status:</label>
                <span id="user-status" class="status online">Online</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Statistics -->
        <section class="profile-section">
          <h2>📊 Statistics</h2>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-value" id="stat-matches">0</div>
              <div class="stat-label">Total Matches</div>
            </div>
            <div class="stat-card">
              <div class="stat-value" id="stat-wins">0</div>
              <div class="stat-label">Wins</div>
            </div>
            <div class="stat-card">
              <div class="stat-value" id="stat-losses">0</div>
              <div class="stat-label">Losses</div>
            </div>
            <div class="stat-card">
              <div class="stat-value" id="stat-winrate">0%</div>
              <div class="stat-label">Win Rate</div>
            </div>
          </div>
        </section>

        <!-- Friends -->
        <section class="profile-section">
          <h2>👥 Friends</h2>

          <!-- Pending Friend Requests -->
          <div id="pending-requests-container" class="pending-requests-container" style="display: none;">
            <h3>Pending Friend Requests</h3>
            <div id="pending-requests-list"></div>
          </div>

          <!-- Add Friend Form -->
          <div class="add-friend-form">
            <h3>Add Friend</h3>
            <div class="search-container">
              <input
                type="text"
                id="friend-search-input"
                placeholder="Search users by display name..."
                autocomplete="off"
              />
              <div id="search-results" class="search-results" style="display: none;"></div>
            </div>
          </div>

          <!-- Friends List -->
          <h3>My Friends</h3>
          <div id="friends-container" class="friends-container">
            <div class="loading">Loading friends...</div>
          </div>
        </section>

        <!-- Match History -->
        <section class="profile-section">
          <h2>📈 Recent Matches</h2>
          <div id="matches-container" class="matches-container">
            <div class="loading">Loading matches...</div>
          </div>
        </section>

        <!-- Account Settings -->
        <section class="profile-section">
          <h2>⚙️ Account Settings</h2>
          <div class="settings-grid">
            <div class="setting-card">
              <h3>Change Password</h3>
              <p>Update your account password</p>
              <button id="change-password-btn" class="btn btn-secondary">Change Password</button>
            </div>
            <div class="setting-card danger-zone">
              <h3>Deactivate Account</h3>
              <p>⚠️ Deactivate your account (can be restored)</p>
              <button id="deactivate-account-btn" class="btn btn-danger">Deactivate Account</button>
            </div>
          </div>
        </section>

        <!-- Messages -->
        <div id="profile-messages" class="profile-messages"></div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element || !this.context) return;

    // Check authentication
    if (!this.context.authStore.isAuthenticated()) {
      this.showMessage('Please login to view your profile', 'error');
      this.context.router.navigate('/login');
      return;
    }

    // Force style recalculation to ensure CSS changes are applied
    if (this.element) {
      this.element.style.display = 'none';
      this.element.offsetHeight; // Force reflow
      this.element.style.display = '';
    }

    // Setup event handlers
    this.setupEventHandlers();

    // Load data
    await this.loadAllData();
    
    // Start periodic refresh for friends and pending requests
    this.startAutoRefresh();
  }

  private startAutoRefresh(): void {
    // Refresh every 10 seconds to check for new friend requests and updates
    this.refreshInterval = window.setInterval(async () => {
      try {
        await this.loadPendingRequests();
        await this.loadFriends();
      } catch (error) {
        this.logger.error('Auto-refresh failed:', error);
      }
    }, 10000); // 10 seconds
  }

  private stopAutoRefresh(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
  }

  private setupEventHandlers(): void {
    if (!this.element) return;

    // Event delegation for all buttons
    this.element.addEventListener('click', async (e) => {
      const target = e.target as HTMLElement;
      const button = target.closest('button');

      if (!button) return;

      // Handle dynamic buttons (with classes) first
      if (button.classList.contains('add-friend-btn')) {
        const displayName = button.dataset.displayName;
        if (displayName) {
          await this.handleSendFriendRequest(displayName);
        }
        return;
      }
      
      if (button.classList.contains('accept-request-btn')) {
        const requestId = parseInt(button.dataset.requestId || '0');
        if (requestId) {
          await this.handleRespondToRequest(requestId, true);
        }
        return;
      }
      
      if (button.classList.contains('decline-request-btn')) {
        const requestId = parseInt(button.dataset.requestId || '0');
        if (requestId) {
          await this.handleRespondToRequest(requestId, false);
        }
        return;
      }
      
      if (button.classList.contains('friend-chat-btn')) {
        const friendId = parseInt(button.dataset.friendId || '0');
        const friendName = button.dataset.friendName || 'Friend';
        if (friendId && window.chatWidget) {
          window.chatWidget.open(friendId, friendName);
        }
        return;
      }
      
      if (button.classList.contains('remove-friend-btn')) {
        const friendId = parseInt(button.dataset.friendId || '0');
        if (friendId) {
          await this.handleRemoveFriend(friendId);
        }
        return;
      }

      // Handle static buttons (with IDs)
      const buttonId = button.id;

      switch (buttonId) {
        case 'edit-name-btn':
          await this.handleEditName();
          break;
        case 'edit-email-btn':
          await this.handleEditEmail();
          break;
        case 'upload-avatar-btn':
          this.handleAvatarUpload();
          break;
        case 'change-password-btn':
          await this.handleChangePassword();
          break;
        case 'deactivate-account-btn':
          await this.handleDeactivateAccount();
          break;
      }
    });

    // Friend search input
    const searchInput = this.element.querySelector('#friend-search-input') as HTMLInputElement;
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = (e.target as HTMLInputElement).value;
        this.handleSearchInput(query);
      });

      // Hide results when clicking outside
      document.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (!target.closest('.search-container')) {
          this.hideSearchResults();
        }
      });
    }

    // Avatar upload input
    const avatarInput = this.element.querySelector('#avatar-input') as HTMLInputElement;
    if (avatarInput) {
      avatarInput.addEventListener('change', async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          await this.handleAvatarFileSelected(file);
        }
      });
    }
  }

  private async loadAllData(): Promise<void> {
    try {
      // Load profile
      await this.loadProfile();

      // Load stats
      await this.loadStats();

      // Load pending requests
      await this.loadPendingRequests();

      // Load friends
      await this.loadFriends();

      // Load matches
      await this.loadMatches();

    } catch (error) {
      this.logger.error('Failed to load profile data:', error);
      this.showMessage('Some data could not be loaded', 'error');
    }
  }

  private async loadProfile(): Promise<void> {
    try {
      const response = await this.context!.apiService.getCurrentUser();
      this.user = response.user;
      this.renderProfile();
    } catch (error) {
      this.logger.error('Failed to load profile:', error);
      this.showMessage('Failed to load profile', 'error');
    }
  }

  private async loadStats(): Promise<void> {
    try {
      const response = await this.context!.apiService.getUserStats();
      this.stats = response.stats;
      this.renderStats();
    } catch (error) {
      this.logger.error('Failed to load stats:', error);
      // Don't show error, just keep default values
    }
  }

  private async loadFriends(): Promise<void> {
    try {
      const response = await this.context!.apiService.getFriends();
      this.friends = response.friends || [];
      this.renderFriends();
    } catch (error) {
      this.logger.error('Failed to load friends:', error);
      this.renderFriends();
    }
  }

  private async loadMatches(): Promise<void> {
    try {
      this.logger.info('Loading match history...');
      const response = await this.context!.apiService.getMatchHistory(5);
      this.logger.info('Match history response:', response);

      // Transform the response to match expected format
      if (response && response.success && Array.isArray(response.matches)) {
        this.matches = response.matches.map((match: any) => ({
          id: match.id || 0,
          result: match.result || 'loss',
          opponent: {
            id: match.opponent?.id || match.opponent_id || null,
            alias: match.opponent?.alias || match.opponent_alias || 'AI Player'
          },
          score: {
            player: match.score?.player || match.player_score || 0,
            opponent: match.score?.opponent || match.opponent_score || 0
          },
          playedAt: match.playedAt || match.played_at || new Date().toISOString()
        }));
        this.logger.info('Matches transformed successfully:', this.matches.length);
      } else {
        this.logger.warn('No matches found in response or invalid format');
        this.matches = [];
      }

      this.renderMatches();
    } catch (error) {
      this.logger.error('Failed to load matches:', error);
      // Ensure matches is empty array on error
      this.matches = [];
      this.renderMatches();
    }
  }

  private renderProfile(): void {
    if (!this.element || !this.user) return;

    const avatar = this.element.querySelector('#user-avatar') as HTMLImageElement;
    const displayName = this.element.querySelector('#display-name');
    const email = this.element.querySelector('#user-email');
    const memberSince = this.element.querySelector('#member-since');
    const status = this.element.querySelector('#user-status');

    if (avatar) avatar.src = this.user.avatarUrl || '/default-avatar.svg';
    if (displayName) displayName.textContent = this.user.displayName;
    if (email) email.textContent = this.user.email;
    if (memberSince) memberSince.textContent = new Date(this.user.createdAt).toLocaleDateString();
    if (status) {
      status.textContent = this.user.isOnline ? 'Online' : 'Offline';
      status.className = `status ${this.user.isOnline ? 'online' : 'offline'}`;
    }
  }

  private renderStats(): void {
    if (!this.element) return;

    const stats = this.stats || {
      totalMatches: 0,
      wins: 0,
      losses: 0,
      winRate: 0
    };

    const elements = {
      'stat-matches': stats.totalMatches,
      'stat-wins': stats.wins,
      'stat-losses': stats.losses,
      'stat-winrate': `${stats.winRate}%`
    };

    Object.entries(elements).forEach(([id, value]) => {
      const el = this.element?.querySelector(`#${id}`);
      if (el) el.textContent = String(value);
    });
  }

  private renderFriends(): void {
    const container = this.element?.querySelector('#friends-container');
    if (!container) return;

    if (this.friends.length === 0) {
      container.innerHTML = '<div class="no-data">No friends yet. Add some friends to see them here!</div>';
      return;
    }

    container.innerHTML = `
      <div class="friends-grid">
        ${this.friends.map(friend => `
          <div class="friend-card">
            <img src="${friend.avatarUrl || '/default-avatar.svg'}" alt="${this.escapeHtml(friend.displayName)}" class="friend-avatar">
            <div class="friend-info">
              <div class="friend-name">${this.escapeHtml(friend.displayName)}</div>
              <div class="friend-status ${friend.isOnline ? 'online' : 'offline'}">
                ${friend.isOnline ? '🟢 Online' : '⚫ Offline'}
              </div>
            </div>
            <button class="friend-chat-btn" data-friend-id="${friend.id}" data-friend-name="${this.escapeHtml(friend.displayName)}" title="Chat with ${this.escapeHtml(friend.displayName)}" type="button">
              💬 Chat
            </button>
            <button class="remove-friend-btn" data-friend-id="${friend.id}" title="Remove friend" type="button">
              ✕
            </button>
          </div>
        `).join('')}
      </div>
    `;
  }

  private renderMatches(): void {
    const container = this.element?.querySelector('#matches-container');
    if (!container) return;

    if (this.matches.length === 0) {
      container.innerHTML = '<div class="no-data">No matches played yet. Play some games to see your history!</div>';
      return;
    }

    container.innerHTML = `
      <div class="matches-list">
        ${this.matches.map(match => `
          <div class="match-card match-${match.result}">
            <div class="match-result">
              <span class="result-badge">${match.result.toUpperCase()}</span>
            </div>
            <div class="match-details">
              <div class="match-opponent">vs ${this.escapeHtml(match.opponent.alias)}</div>
              <div class="match-score">${match.score.player} - ${match.score.opponent}</div>
              <div class="match-date">${new Date(match.playedAt).toLocaleDateString()}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  private async handleEditName(): Promise<void> {
    const currentName = this.user?.displayName || '';
    const newName = prompt('Enter new display name (3-30 characters, letters, numbers, _ and -):', currentName);

    if (!newName || newName === currentName) return;

    if (!/^[A-Za-z0-9_//-]{3,30}$/.test(newName)) {
      this.showMessage('Invalid display name format', 'error');
      return;
    }

    try {
      const result = await this.context!.apiService.updateProfile({ display_name: newName });

      if (result.success) {
        this.showMessage('Display name updated successfully!', 'success');
        await this.loadProfile();
      }
    } catch (error) {
      this.logger.error('Failed to update name:', error);
      this.showMessage('Failed to update display name', 'error');
    }
  }

  private async handleEditEmail(): Promise<void> {
    const currentEmail = this.user?.email || '';
    const newEmail = prompt('Enter new email address:', currentEmail);

    if (!newEmail || newEmail === currentEmail) return;

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      this.showMessage('Invalid email format', 'error');
      return;
    }

    try {
      const result = await this.context!.apiService.updateProfile({ email: newEmail });

      if (result.success) {
        this.showMessage('Email updated successfully!', 'success');
        await this.loadProfile();
      }
    } catch (error) {
      this.logger.error('Failed to update email:', error);
      this.showMessage('Failed to update email', 'error');
    }
  }

  private handleAvatarUpload(): void {
    const avatarInput = this.element?.querySelector('#avatar-input') as HTMLInputElement;
    if (avatarInput) {
      avatarInput.click();
    }
  }

  private async handleAvatarFileSelected(file: File): Promise<void> {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      this.showMessage('Please select an image file', 'error');
      return;
    }

    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      this.showMessage('File too large. Maximum size is 5MB', 'error');
      return;
    }

    try {
      this.showMessage('Uploading avatar...', 'info');

      const result = await this.context!.apiService.uploadAvatar(file);

      if (result.success) {
        this.showMessage('Avatar updated successfully!', 'success');
        await this.loadProfile();
      }
    } catch (error) {
      this.logger.error('Failed to upload avatar:', error);
      this.showMessage('Failed to upload avatar', 'error');
    }
  }

  private handleSearchInput(query: string): void {
    // Clear previous timeout
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    // Hide results if query is too short
    if (query.trim().length < 2) {
      this.hideSearchResults();
      return;
    }

    // Debounce search
    this.searchTimeout = window.setTimeout(async () => {
      await this.performSearch(query.trim());
    }, 300);
  }

  private async performSearch(query: string): Promise<void> {
    try {
      const response = await this.context!.apiService.searchUsers(query);

      if (response.success && response.users) {
        this.renderSearchResults(response.users);
      } else {
        this.hideSearchResults();
      }
    } catch (error) {
      this.logger.error('Search failed:', error);
      this.hideSearchResults();
    }
  }

  private renderSearchResults(users: any[]): void {
    const resultsContainer = this.element?.querySelector('#search-results');
    if (!resultsContainer) return;

    if (users.length === 0) {
      resultsContainer.innerHTML = '<div class="no-results">No users found</div>';
      (resultsContainer as HTMLElement).style.display = 'block';
      return;
    }

    resultsContainer.innerHTML = users.map(user => `
      <div class="search-result-item">
        <img src="${user.avatarUrl}" alt="${this.escapeHtml(user.displayName)}" class="result-avatar">
        <div class="result-info">
          <div class="result-name">${this.escapeHtml(user.displayName)}</div>
          <div class="result-status ${user.isOnline ? 'online' : 'offline'}">
            ${user.isOnline ? '🟢 Online' : '⚫ Offline'}
          </div>
        </div>
        <button class="btn btn-sm btn-primary add-friend-btn" data-display-name="${this.escapeHtml(user.displayName)}">
          Add Friend
        </button>
      </div>
    `).join('');

    (resultsContainer as HTMLElement).style.display = 'block';
  }

  private hideSearchResults(): void {
    const resultsContainer = this.element?.querySelector('#search-results') as HTMLElement;
    if (resultsContainer) {
      resultsContainer.style.display = 'none';
    }
  }

  private async handleSendFriendRequest(displayName: string): Promise<void> {
    try {
      const response = await this.context!.apiService.sendFriendRequest(displayName);

      if (response.success) {
        this.showMessage('Friend request sent!', 'success');
        this.hideSearchResults();

        // Clear search input
        const searchInput = this.element?.querySelector('#friend-search-input') as HTMLInputElement;
        if (searchInput) {
          searchInput.value = '';
        }

        // Reload pending requests to show updated list
        await this.loadPendingRequests();
      } else {
        this.showMessage(response.error || 'Failed to send friend request', 'error');
      }
    } catch (error) {
      this.logger.error('Failed to send friend request:', error);
      this.showMessage('Failed to send friend request', 'error');
    }
  }

  private async loadPendingRequests(): Promise<void> {
    try {
      const response = await this.context!.apiService.getPendingRequests();
      this.pendingRequests = response.requests || [];
      this.logger.info(`Loaded ${this.pendingRequests.length} pending requests`);
      this.renderPendingRequests();
    } catch (error) {
      this.logger.error('Failed to load pending requests:', error);
    }
  }

  private renderPendingRequests(): void {
    const container = this.element?.querySelector('#pending-requests-container') as HTMLElement;
    const listContainer = this.element?.querySelector('#pending-requests-list');

    if (!container || !listContainer) return;

    if (this.pendingRequests.length === 0) {
      container.style.display = 'none';
      return;
    }

    container.style.display = 'block';

    listContainer.innerHTML = this.pendingRequests.map(request => `
      <div class="pending-request-item">
        <img src="${request.requesterAvatar || '/default-avatar.svg'}" alt="${this.escapeHtml(request.requesterName || 'Unknown')}" class="request-avatar">
        <div class="request-info">
          <div class="request-name">${this.escapeHtml(request.requesterName || 'Unknown')}</div>
          <div class="request-date">${new Date(request.createdAt).toLocaleDateString()}</div>
        </div>
        <div class="request-actions">
          <button class="btn btn-sm btn-success accept-request-btn" data-request-id="${request.requesterId}">
            Accept
          </button>
          <button class="btn btn-sm btn-decline decline-request-btn" data-request-id="${request.requesterId}">
            Decline
          </button>
        </div>
      </div>
    `).join('');
  }

  private async handleRespondToRequest(requesterId: number, accept: boolean): Promise<void> {
    try {
      const response = await this.context!.apiService.respondToFriendRequest(requesterId, accept);

      if (response.success) {
        this.showMessage(accept ? 'Friend request accepted!' : 'Friend request declined', 'success');
        await this.loadPendingRequests();
        await this.loadFriends();
        
        // Update notification badge
        if (window.notificationService) {
          await window.notificationService.refresh();
        }
      } else {
        this.showMessage(response.error || 'Failed to respond to request', 'error');
      }
    } catch (error) {
      this.logger.error('Failed to respond to request:', error);
      this.showMessage('Failed to respond to request', 'error');
    }
  }

  private async handleRemoveFriend(friendId: number): Promise<void> {
    const confirmed = confirm('Are you sure you want to remove this friend?');
    if (!confirmed) return;

    try {
      this.logger.info(`Attempting to remove friend with ID: ${friendId}`);
      const response = await this.context!.apiService.delete(`/users/friends/${friendId}`);
      this.logger.info('Remove friend response:', response);

      if (response.success) {
        this.showMessage('Friend removed successfully', 'success');
        await this.loadFriends();
      } else {
        this.showMessage(response.error || 'Failed to remove friend', 'error');
      }
    } catch (error) {
      this.logger.error('Failed to remove friend:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.showMessage(`Failed to remove friend: ${errorMessage}`, 'error');
    }
  }

  private async handleChangePassword(): Promise<void> {
    const currentPassword = prompt('Enter your current password:');
    if (!currentPassword) return;

    const newPassword = prompt('Enter new password (min 8 characters):');
    if (!newPassword) return;

    const confirmPassword = prompt('Confirm new password:');
    if (newPassword !== confirmPassword) {
      this.showMessage('Passwords do not match', 'error');
      return;
    }

    if (newPassword.length < 8) {
      this.showMessage('Password must be at least 8 characters', 'error');
      return;
    }

    try {
      await this.context!.apiService.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword
      });

      this.showMessage('Password changed successfully!', 'success');
    } catch (error) {
      this.logger.error('Failed to change password:', error);
      this.showMessage('Failed to change password. Check your current password.', 'error');
    }
  }

  private async handleDeactivateAccount(): Promise<void> {
    const confirmed = confirm(
      '⚠️ WARNING: This will deactivate your account.\n\n' +
      'Your account will be disabled and you cannot log in.\n' +
      'Your data will be preserved and can be restored by contacting support.\n\n' +
      'Are you sure?'
    );

    if (!confirmed) return;

    const password = prompt('Enter your password to confirm:');
    if (!password) return;

    const finalConfirm = confirm(
      'FINAL CONFIRMATION\n\n' +
      'Your account will be deactivated.\n' +
      'Click OK to proceed.'
    );

    if (!finalConfirm) return;

    try {
      this.logger.info('Attempting to deactivate account with password');

      const response = await this.context!.apiService.delete('/auth/account', { password });

      this.logger.info('Deactivation response:', response);

      this.showMessage('Account deactivated. Logging out...', 'success');

      setTimeout(() => {
        this.context?.authStore.logout();
        this.context?.router.navigate('/');
      }, 2000);
    } catch (error) {
      this.logger.error('Failed to deactivate account:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.showMessage(`Failed to deactivate account: ${errorMessage}`, 'error');
    }
  }

  private showMessage(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    const container = this.element?.querySelector('#profile-messages');
    if (!container) return;

    // Remove existing messages
    container.innerHTML = '';

    const messageEl = document.createElement('div');
    messageEl.className = `profile-message ${type}`;
    messageEl.textContent = message;

    container.appendChild(messageEl);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      messageEl.remove();
    }, 5000);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  public destroy(): void {
    // Stop auto-refresh
    this.stopAutoRefresh();
    
    // Note: Chat widget is now global, managed by main.ts
    // No need to destroy it here
    
    this.element = null;
    this.context = null;
    this.user = null;
    this.stats = null;
    this.friends = [];
    this.matches = [];
  }
}
