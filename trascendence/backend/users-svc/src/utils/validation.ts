/**
 * Input Validation Service - Joi-based validation with XSS protection
 */

import Joi from 'joi';
import { Logger } from './logger.js';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  sanitized?: any;
}

export class ValidationService {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('ValidationService');
  }

  private sanitizeString(input: string): string {
    return input
      .replace(/[<>]/g, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+=/gi, '')
      .trim();
  }

  validateProfileUpdate(data: any): ValidationResult {
    // Accept both camelCase and snake_case for compatibility
    const schema = Joi.object({
      display_name: Joi.string()
        .min(2)
        .max(50)
        .pattern(/^[a-zA-Z0-9_\-\s]+$/)
        .optional()
        .messages({
          'string.min': 'Display name must be at least 2 characters long',
          'string.max': 'Display name must be less than 50 characters',
          'string.pattern.base': 'Display name can only contain letters, numbers, spaces, hyphens, and underscores'
        }),

      displayName: Joi.string()
        .min(2)
        .max(50)
        .pattern(/^[a-zA-Z0-9_\-\s]+$/)
        .optional()
        .messages({
          'string.min': 'Display name must be at least 2 characters long',
          'string.max': 'Display name must be less than 50 characters',
          'string.pattern.base': 'Display name can only contain letters, numbers, spaces, hyphens, and underscores'
        }),

      email: Joi.string()
        .email()
        .optional()
        .messages({
          'string.email': 'Invalid email format'
        }),

      bio: Joi.string()
        .max(500)
        .optional()
        .allow('')
        .messages({
          'string.max': 'Bio must be less than 500 characters'
        }),

      avatar_url: Joi.string()
        .uri()
        .optional()
        .allow(null, '')
        .messages({
          'string.uri': 'Invalid avatar URL format'
        }),

      avatarUrl: Joi.string()
        .uri()
        .optional()
        .allow(null, '')
        .messages({
          'string.uri': 'Invalid avatar URL format'
        })
    });

    const { error, value } = schema.validate(data, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      this.logger.warn('Profile update validation failed:', errors);
      return { isValid: false, errors };
    }

    const sanitized: any = {};

    // Handle both camelCase and snake_case, convert to snake_case
    if (value.display_name !== undefined) {
      sanitized.display_name = this.sanitizeString(value.display_name);
    } else if (value.displayName !== undefined) {
      sanitized.display_name = this.sanitizeString(value.displayName);
    }

    if (value.email !== undefined) {
      sanitized.email = value.email.toLowerCase().trim();
    }

    if (value.bio !== undefined) {
      sanitized.bio = this.sanitizeString(value.bio);
    }

    if (value.avatar_url !== undefined) {
      sanitized.avatar_url = value.avatar_url;
    } else if (value.avatarUrl !== undefined) {
      sanitized.avatar_url = value.avatarUrl;
    }

    return { isValid: true, errors: [], sanitized };
  }

  validateDisplayName(displayName: string): ValidationResult {
    const schema = Joi.string()
      .min(2)
      .max(50)
      .pattern(/^[a-zA-Z0-9_\-\s]+$/)
      .required();

    const { error, value } = schema.validate(displayName);

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return { isValid: false, errors };
    }

    return {
      isValid: true,
      errors: [],
      sanitized: this.sanitizeString(value)
    };
  }

  validateSearchQuery(query: string): ValidationResult {
    const schema = Joi.string()
      .min(1)
      .max(100)
      .required();

    const { error, value } = schema.validate(query);

    if (error) {
      return { isValid: false, errors: ['Invalid search query'] };
    }

    return {
      isValid: true,
      errors: [],
      sanitized: this.sanitizeString(value)
    };
  }

  validateUserId(userId: any): ValidationResult {
    const schema = Joi.number()
      .integer()
      .positive()
      .required();

    const { error, value } = schema.validate(userId);

    if (error) {
      return { isValid: false, errors: ['Invalid user ID'] };
    }

    return { isValid: true, errors: [], sanitized: value };
  }

  validateFriendRequest(data: any): ValidationResult {
    const schema = Joi.object({
      displayName: Joi.string()
        .min(2)
        .max(50)
        .pattern(/^[a-zA-Z0-9_\-\s]+$/)
        .required()
        .messages({
          'string.min': 'Display name must be at least 2 characters long',
          'string.max': 'Display name must be less than 50 characters',
          'string.pattern.base': 'Display name can only contain letters, numbers, spaces, hyphens, and underscores',
          'any.required': 'Display name is required'
        })
    });

    const { error, value } = schema.validate(data, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      this.logger.warn('Friend request validation failed:', errors);
      return { isValid: false, errors };
    }

    return { isValid: true, errors: [], sanitized: value };
  }

  validatePagination(limit?: any, offset?: any): ValidationResult {
    const schema = Joi.object({
      limit: Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(20),
      offset: Joi.number()
        .integer()
        .min(0)
        .default(0)
    });

    const { error, value } = schema.validate({ limit, offset });

    if (error) {
      return { isValid: false, errors: ['Invalid pagination parameters'] };
    }

    return { isValid: true, errors: [], sanitized: value };
  }

  sanitizeInput(input: any): any {
    if (typeof input === 'string') {
      return this.sanitizeString(input);
    }

    if (Array.isArray(input)) {
      return input.map(item => this.sanitizeInput(item));
    }

    if (typeof input === 'object' && input !== null) {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(input)) {
        sanitized[key] = this.sanitizeInput(value);
      }
      return sanitized;
    }

    return input;
  }
}

// Standalone validation functions for backward compatibility
const validationService = new ValidationService();

export const validateProfileUpdate = (data: any): ValidationResult => {
  return validationService.validateProfileUpdate(data);
};

export const validateFriendRequest = (data: any): ValidationResult => {
  return validationService.validateFriendRequest(data);
};

export const validatePagination = (limit?: any, offset?: any): ValidationResult => {
  return validationService.validatePagination(limit, offset);
};
