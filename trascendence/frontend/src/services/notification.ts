/**
 * Notification Service - Manages friend request notifications
 */

import { Logger } from '../utils/logger.js';
import { ApiService } from './api.js';

export class NotificationService {
  private logger: Logger;
  private api: ApiService;
  private pendingCount: number = 0;
  private checkInterval: number | null = null;
  private listeners: Array<(count: number) => void> = [];

  constructor(api: ApiService) {
    this.logger = new Logger('NotificationService');
    this.api = api;
  }

  /**
   * Start periodic check for pending friend requests
   */
  public start(intervalMs: number = 30000): void {
    this.logger.info('Starting notification service');
    
    // Check immediately
    this.checkPendingRequests();
    
    // Then check periodically
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
    
    this.checkInterval = window.setInterval(() => {
      this.checkPendingRequests();
    }, intervalMs);
  }

  /**
   * Stop periodic checks
   */
  public stop(): void {
    this.logger.info('Stopping notification service');
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Check for pending friend requests
   */
  public async checkPendingRequests(): Promise<void> {
    try {
      const response = await this.api.getPendingRequests();
      const newCount = response.requests?.length || 0;
      
      if (newCount !== this.pendingCount) {
        this.logger.info(`Pending requests count changed: ${this.pendingCount} -> ${newCount}`);
        this.pendingCount = newCount;
        this.notifyListeners();
      }
    } catch (error) {
      this.logger.error('Failed to check pending requests:', error);
    }
  }

  /**
   * Get current pending count
   */
  public getPendingCount(): number {
    return this.pendingCount;
  }

  /**
   * Subscribe to pending count changes
   */
  public subscribe(callback: (count: number) => void): () => void {
    this.listeners.push(callback);
    
    // Immediately notify with current count
    callback(this.pendingCount);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(callback);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify all listeners of count change
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.pendingCount);
      } catch (error) {
        this.logger.error('Error in notification listener:', error);
      }
    });
  }

  /**
   * Force refresh the pending count
   */
  public async refresh(): Promise<void> {
    await this.checkPendingRequests();
  }
}
