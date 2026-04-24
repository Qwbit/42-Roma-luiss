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

  // Sanitize input to prevent XSS
  private sanitizeString(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove < and > characters
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+=/gi, '') // Remove event handlers
      .trim();
  }

  validateRegistration(data: any): ValidationResult {
    const schema = Joi.object({
      email: Joi.string()
        .email({ minDomainSegments: 2 })
        .max(255)
        .required()
        .messages({
          'string.email': 'Please provide a valid email address',
          'string.max': 'Email must be less than 255 characters',
          'any.required': 'Email is required'
        }),

      password: Joi.string()
        .min(8)
        .max(128)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/)
        .required()
        .messages({
          'string.min': 'Password must be at least 8 characters long',
          'string.max': 'Password must be less than 128 characters',
          'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
          'any.required': 'Password is required'
        }),

      display_name: Joi.string()
        .min(2)
        .max(50)
        .pattern(/^[a-zA-Z0-9_\-]+$/)
        .required()
        .messages({
          'string.min': 'Display name must be at least 2 characters long',
          'string.max': 'Display name must be less than 50 characters',
          'string.pattern.base': 'Display name can only contain letters, numbers, hyphens, and underscores (no spaces)',
          'any.required': 'Display name is required'
        })
    });

    const { error, value } = schema.validate(data, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      this.logger.warn('Registration validation failed:', errors);
      return { isValid: false, errors };
    }

    // Sanitize strings
    const sanitized = {
      email: value.email.toLowerCase().trim(),
      password: value.password, // Don't sanitize password
      display_name: this.sanitizeString(value.display_name)
    };

    return { isValid: true, errors: [], sanitized };
  }

  validateLogin(data: any): ValidationResult {
    const schema = Joi.object({
      email: Joi.string()
        .email()
        .max(255)
        .required()
        .messages({
          'string.email': 'Please provide a valid email address',
          'string.max': 'Email must be less than 255 characters',
          'any.required': 'Email is required'
        }),

      password: Joi.string()
        .min(1)
        .max(128)
        .required()
        .messages({
          'string.min': 'Password is required',
          'string.max': 'Password must be less than 128 characters',
          'any.required': 'Password is required'
        })
    });

    const { error, value } = schema.validate(data, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      this.logger.warn('Login validation failed:', errors);
      return { isValid: false, errors };
    }

    const sanitized = {
      email: value.email.toLowerCase().trim(),
      password: value.password // Don't sanitize password
    };

    return { isValid: true, errors: [], sanitized };
  }

  validatePassword(password: string): ValidationResult {
    const schema = Joi.string()
      .min(8)
      .max(128)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters long',
        'string.max': 'Password must be less than 128 characters',
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
        'any.required': 'Password is required'
      });

    const { error } = schema.validate(password);

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return { isValid: false, errors };
    }

    return { isValid: true, errors: [] };
  }

  validateEmail(email: string): ValidationResult {
    const schema = Joi.string()
      .email({ minDomainSegments: 2 })
      .max(255)
      .required();

    const { error, value } = schema.validate(email);

    if (error) {
      return { isValid: false, errors: ['Invalid email address'] };
    }

    return {
      isValid: true,
      errors: [],
      sanitized: value.toLowerCase().trim()
    };
  }

  validateDisplayName(displayName: string): ValidationResult {
    const schema = Joi.string()
      .min(2)
      .max(50)
      .pattern(/^[a-zA-Z0-9_\-]+$/)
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

  validateOAuthState(state: string): ValidationResult {
    const schema = Joi.string()
      .alphanum()
      .length(32)
      .required();

    const { error } = schema.validate(state);

    if (error) {
      return { isValid: false, errors: ['Invalid OAuth state parameter'] };
    }

    return { isValid: true, errors: [] };
  }

  validateOAuthCode(code: string): ValidationResult {
    const schema = Joi.string()
      .min(10)
      .max(512)
      .required();

    const { error } = schema.validate(code);

    if (error) {
      return { isValid: false, errors: ['Invalid OAuth authorization code'] };
    }

    return { isValid: true, errors: [] };
  }

  // Generic sanitization for user input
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

  // Check for common XSS patterns
  containsXSS(input: string): boolean {
    const xssPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
      /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
      /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi,
      /expression\s*\(/gi,
      /vbscript:/gi,
      /data:text\/html/gi
    ];

    return xssPatterns.some(pattern => pattern.test(input));
  }

  // Check for SQL injection patterns
  containsSQLInjection(input: string): boolean {
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
      /['";\\|*%<>^[\]{}()]/gi,
      /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/gi,
      /\w*((\%27)|(\'))((\%6F)|o|(\%4F))((\%72)|r|(\%52))/gi,
      /((\%27)|(\'))union/gi
    ];

    return sqlPatterns.some(pattern => pattern.test(input));
  }
}
