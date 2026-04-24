/**
 * Avatar Service - File upload and management
 */

import { createWriteStream, existsSync, mkdirSync, unlinkSync, statSync } from 'fs';
import { join, extname } from 'path';
import { pipeline } from 'stream/promises';
import crypto from 'crypto';
import { Logger } from '../utils/logger.js';

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export class AvatarService {
  private uploadPath: string;
  private logger: Logger;
  private allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  private maxSize = 5 * 1024 * 1024; // 5MB

  constructor(uploadPath: string) {
    this.uploadPath = uploadPath;
    this.logger = new Logger('AvatarService');
    this.ensureUploadDirectory();
  }

  private ensureUploadDirectory(): void {
    try {
      if (!existsSync(this.uploadPath)) {
        mkdirSync(this.uploadPath, { recursive: true });
        this.logger.info(`Created upload directory: ${this.uploadPath}`);
      }
    } catch (error) {
      this.logger.error('Failed to create upload directory:', error);
      throw error;
    }
  }

  async uploadAvatar(userId: number, file: any): Promise<UploadResult> {
    try {
      // Validate file type
      if (!this.allowedTypes.includes(file.mimetype)) {
        return {
          success: false,
          error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.'
        };
      }

      // Validate file size
      const fileBuffer = await file.toBuffer();
      if (fileBuffer.length > this.maxSize) {
        return {
          success: false,
          error: 'File too large. Maximum size is 5MB.'
        };
      }

      // Generate unique filename
      const hash = crypto.createHash('md5').update(fileBuffer).digest('hex');
      const extension = this.getExtensionFromMimeType(file.mimetype);
      const filename = `avatar_${userId}_${hash}${extension}`;
      const filepath = join(this.uploadPath, filename);

      // Remove old avatar if exists
      await this.removeOldAvatar(userId);

      // Save file
      const writeStream = createWriteStream(filepath);
      await pipeline(file.file, writeStream);

      const avatarUrl = `/uploads/${filename}`;

      this.logger.info(`Avatar uploaded for user ${userId}: ${filename}`);

      return {
        success: true,
        url: avatarUrl
      };
    } catch (error) {
      this.logger.error('Avatar upload error:', error);
      return {
        success: false,
        error: 'Failed to upload avatar. Please try again.'
      };
    }
  }

  async removeAvatar(userId: number, avatarUrl: string): Promise<boolean> {
    try {
      if (!avatarUrl || !avatarUrl.startsWith('/uploads/')) {
        return false;
      }

      const filename = avatarUrl.replace('/uploads/', '');
      const filepath = join(this.uploadPath, filename);

      if (existsSync(filepath)) {
        unlinkSync(filepath);
        this.logger.info(`Avatar removed for user ${userId}: ${filename}`);
        return true;
      }

      return false;
    } catch (error) {
      this.logger.error('Avatar removal error:', error);
      return false;
    }
  }

  private async removeOldAvatar(userId: number): Promise<void> {
    try {
      const files = require('fs').readdirSync(this.uploadPath);
      const userAvatars = files.filter((file: string) =>
        file.startsWith(`avatar_${userId}_`) &&
        this.allowedTypes.some(type => file.endsWith(this.getExtensionFromMimeType(type)))
      );

      for (const file of userAvatars) {
        const filepath = join(this.uploadPath, file);
        if (existsSync(filepath)) {
          unlinkSync(filepath);
          this.logger.debug(`Removed old avatar: ${file}`);
        }
      }
    } catch (error) {
      this.logger.warn('Failed to remove old avatar:', error);
    }
  }

  private getExtensionFromMimeType(mimeType: string): string {
    switch (mimeType) {
      case 'image/jpeg': return '.jpg';
      case 'image/png': return '.png';
      case 'image/gif': return '.gif';
      case 'image/webp': return '.webp';
      default: return '.jpg';
    }
  }

  validateFile(file: any): { isValid: boolean; error?: string } {
    if (!file) {
      return { isValid: false, error: 'No file provided' };
    }

    if (!this.allowedTypes.includes(file.mimetype)) {
      return {
        isValid: false,
        error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.'
      };
    }

    return { isValid: true };
  }

  async getFileInfo(filepath: string): Promise<{
    exists: boolean;
    size?: number;
    mimeType?: string;
  }> {
    try {
      if (!existsSync(filepath)) {
        return { exists: false };
      }

      const stats = statSync(filepath);
      const extension = extname(filepath).toLowerCase();

      let mimeType = 'application/octet-stream';
      switch (extension) {
        case '.jpg':
        case '.jpeg':
          mimeType = 'image/jpeg';
          break;
        case '.png':
          mimeType = 'image/png';
          break;
        case '.gif':
          mimeType = 'image/gif';
          break;
        case '.webp':
          mimeType = 'image/webp';
          break;
      }

      return {
        exists: true,
        size: stats.size,
        mimeType
      };
    } catch (error) {
      this.logger.error('Get file info error:', error);
      return { exists: false };
    }
  }

  async cleanupOrphanedFiles(): Promise<void> {
    try {
      // This would typically be run as a scheduled job
      // to clean up avatar files for deleted users
      this.logger.info('Avatar cleanup would run here');
    } catch (error) {
      this.logger.error('Avatar cleanup error:', error);
    }
  }

  getUploadPath(): string {
    return this.uploadPath;
  }

  getAllowedTypes(): string[] {
    return [...this.allowedTypes];
  }

  getMaxSize(): number {
    return this.maxSize;
  }

  getDefaultAvatarUrl(): string {
    // Use a data URL for a simple default avatar (gray circle with user icon)
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNTAiIGZpbGw9IiM2NjY2NjYiLz48Y2lyY2xlIGN4PSI1MCIgY3k9IjM1IiByPSIxNSIgZmlsbD0iI2ZmZmZmZiIvPjxwYXRoIGQ9Ik0yNSA3NSBRMjUgNTUgNTAgNTUgUTc1IDU1IDc1IDc1IiBmaWxsPSIjZmZmZmZmIi8+PC9zdmc+';
  }
}
