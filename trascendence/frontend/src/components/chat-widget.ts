/**
 * Global Chat Widget with Friends List
 */

import { Logger } from '../utils/logger.js';
import type { ApiService } from '../services/api.js';

const logger = new Logger('ChatWidget');

export class ChatWidget {
  private container: HTMLElement;
  private api: ApiService;
  private currentUserId: number;
  private chatWithId: number | null = null;
  private chatWithName: string | null = null;
  private messages: any[] = [];
  private friends: any[] = [];
  private pollInterval: number | null = null;
  private isOpen: boolean = false;
  private mode: 'list' | 'chat' = 'list'; // list of friends or active chat

  constructor(container: HTMLElement, api: ApiService, currentUserId: number) {
    this.container = container;
    this.api = api;
    this.currentUserId = currentUserId;
  }

  public render(): void {
    // Create chat toggle button + widget
    this.container.innerHTML = `
      <button id="chat-toggle-btn" class="chat-toggle-btn" title="Open Chat">
        💬
      </button>
      
      <div class="chat-widget" style="display:none;">
        <div class="chat-header">
          <button id="chat-back" class="chat-back" style="display:none;">←</button>
          <h4 id="chat-title">Friends</h4>
          <button id="chat-close" class="chat-close">×</button>
        </div>
        
        <!-- Friends List View -->
        <div id="chat-friends-list" class="chat-friends-list">
          <div class="chat-loading">Loading friends...</div>
        </div>
        
        <!-- Chat Messages View -->
        <div id="chat-conversation" class="chat-conversation" style="display:none;">
          <div class="chat-messages" id="chat-messages"></div>
          <div class="chat-input-box">
            <input type="text" id="chat-input" placeholder="Type a message..." maxlength="1000">
            <button id="chat-send" class="btn-send">Send</button>
          </div>
        </div>
      </div>
    `;

    this.setupHandlers();
  }

  private setupHandlers(): void {
    const toggleBtn = this.container.querySelector('#chat-toggle-btn');
    const closeBtn = this.container.querySelector('#chat-close');
    const backBtn = this.container.querySelector('#chat-back');
    const sendBtn = this.container.querySelector('#chat-send');
    const input = this.container.querySelector('#chat-input') as HTMLInputElement;

    toggleBtn?.addEventListener('click', () => this.toggle());
    closeBtn?.addEventListener('click', () => this.close());
    backBtn?.addEventListener('click', () => this.showFriendsList());
    sendBtn?.addEventListener('click', () => this.send());
    input?.addEventListener('keypress', (e: any) => {
      if (e.key === 'Enter') this.send();
    });
  }

  public toggle(): void {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  public open(userId?: number, userName?: string): void {
    this.isOpen = true;
    const widget = this.container.querySelector('.chat-widget') as HTMLElement;
    if (widget) widget.style.display = 'flex';
    
    if (userId && userName) {
      // Open directly to chat
      this.openChat(userId, userName);
    } else {
      // Show friends list
      this.showFriendsList();
      this.loadFriends();
    }
  }

  public close(): void {
    this.isOpen = false;
    this.stopPoll();
    const widget = this.container.querySelector('.chat-widget') as HTMLElement;
    if (widget) widget.style.display = 'none';
    this.mode = 'list';
    this.chatWithId = null;
    this.chatWithName = null;
  }

  private showFriendsList(): void {
    this.mode = 'list';
    this.stopPoll();
    
    const friendsList = this.container.querySelector('#chat-friends-list') as HTMLElement;
    const conversation = this.container.querySelector('#chat-conversation') as HTMLElement;
    const backBtn = this.container.querySelector('#chat-back') as HTMLElement;
    const title = this.container.querySelector('#chat-title');
    
    if (friendsList) friendsList.style.display = 'flex';
    if (conversation) conversation.style.display = 'none';
    if (backBtn) backBtn.style.display = 'none';
    if (title) title.textContent = 'Friends';
  }

  private async loadFriends(): Promise<void> {
    try {
      const response = await this.api.getFriends();
      this.friends = response.friends || [];
      this.renderFriendsList();
    } catch (error) {
      logger.error('Failed to load friends:', error);
      this.renderFriendsList();
    }
  }

  private renderFriendsList(): void {
    const container = this.container.querySelector('#chat-friends-list');
    if (!container) return;

    if (this.friends.length === 0) {
      container.innerHTML = `
        <div class="chat-empty">
          <p>No friends yet!</p>
          <p style="font-size: 0.9rem; margin-top: 0.5rem;">Add friends to start chatting</p>
        </div>
      `;
      return;
    }

    container.innerHTML = this.friends.map(friend => `
      <div class="chat-friend-item" data-friend-id="${friend.id}" data-friend-name="${this.esc(friend.displayName)}">
        <img src="${friend.avatarUrl || '/default-avatar.svg'}" alt="${this.esc(friend.displayName)}" class="chat-friend-avatar">
        <div class="chat-friend-info">
          <div class="chat-friend-name">${this.esc(friend.displayName)}</div>
          <div class="chat-friend-status ${friend.isOnline ? 'online' : 'offline'}">
            ${friend.isOnline ? '🟢 Online' : '⚫ Offline'}
          </div>
        </div>
      </div>
    `).join('');

    // Add click handlers
    container.querySelectorAll('.chat-friend-item').forEach(item => {
      item.addEventListener('click', () => {
        const friendId = parseInt(item.getAttribute('data-friend-id') || '0');
        const friendName = item.getAttribute('data-friend-name') || 'Friend';
        if (friendId) {
          this.openChat(friendId, friendName);
        }
      });
    });
  }

  private openChat(userId: number, userName: string): void {
    this.mode = 'chat';
    this.chatWithId = userId;
    this.chatWithName = userName;

    const friendsList = this.container.querySelector('#chat-friends-list') as HTMLElement;
    const conversation = this.container.querySelector('#chat-conversation') as HTMLElement;
    const backBtn = this.container.querySelector('#chat-back') as HTMLElement;
    const title = this.container.querySelector('#chat-title');

    if (friendsList) friendsList.style.display = 'none';
    if (conversation) conversation.style.display = 'flex';
    if (backBtn) backBtn.style.display = 'block';
    if (title) title.textContent = userName;

    this.loadMessages();
    this.startPoll();
  }

  private async loadMessages(): Promise<void> {
    if (!this.chatWithId) return;

    try {
      const res = await this.api.getChatMessages(this.chatWithId);
      if (res.success) {
        this.messages = res.messages || [];
        this.renderMessages();
      }
    } catch (err) {
      logger.error('Load messages error:', err);
    }
  }

  private renderMessages(): void {
    const box = this.container.querySelector('#chat-messages');
    if (!box) return;

    if (this.messages.length === 0) {
      box.innerHTML = '<div class="chat-empty">No messages yet</div>';
      return;
    }

    box.innerHTML = this.messages.map(m => {
      const mine = m.sender_id === this.currentUserId;
      const time = new Date(m.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      return `
        <div class="chat-msg ${mine ? 'mine' : 'theirs'}">
          <div class="msg-text">${this.esc(m.message)}</div>
          <div class="msg-time">${time}</div>
        </div>
      `;
    }).join('');

    box.scrollTop = box.scrollHeight;
  }

  private async send(): Promise<void> {
    if (!this.chatWithId) return;

    const input = this.container.querySelector('#chat-input') as HTMLInputElement;
    const msg = input.value.trim();
    if (!msg) return;

    try {
      const res = await this.api.sendChatMessage(this.chatWithId, msg);
      if (res.success) {
        input.value = '';
        await this.loadMessages();
      }
    } catch (err) {
      logger.error('Send error:', err);
      alert('Failed to send message');
    }
  }

  private startPoll(): void {
    this.stopPoll();
    this.pollInterval = window.setInterval(() => this.loadMessages(), 3000);
  }

  private stopPoll(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  private esc(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  public destroy(): void {
    this.stopPoll();
  }
}
