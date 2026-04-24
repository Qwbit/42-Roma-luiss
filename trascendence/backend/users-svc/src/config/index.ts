/**
 * Configuration for Users Service
 */

import { readFileSync } from 'fs';

interface Config {
  NODE_ENV: string;
  PORT: number;
  LOG_LEVEL: string;

  // Database
  DB_HOST: string;
  DB_PORT: number;
  DB_NAME: string;
  DB_USER: string;
  DB_PASSWORD: string;

  // JWT
  JWT_SECRET: string;

  // Security
  CORS_ORIGINS: string[];
  RATE_LIMIT_MAX: number;
  RATE_LIMIT_WINDOW: number;

  // File Upload
  UPLOAD_MAX_SIZE: number;
  UPLOAD_ALLOWED_TYPES: string[];
  UPLOAD_PATH: string;
}

function readSecretFile(filePath: string): string {
  try {
    return readFileSync(filePath, 'utf8').trim();
  } catch (error) {
    console.warn(`Could not read secret file ${filePath}:`, error);
    return '';
  }
}

function getEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name];
  if (value !== undefined) return value;
  if (defaultValue !== undefined) return defaultValue;
  throw new Error(`Environment variable ${name} is required`);
}

function getEnvVarFromFile(name: string, defaultValue?: string): string {
  const fileVar = `${name}_FILE`;
  const filePath = process.env[fileVar];

  if (filePath) {
    const fileContent = readSecretFile(filePath);
    if (fileContent) return fileContent;
  }

  return getEnvVar(name, defaultValue);
}

export const config: Config = {
  NODE_ENV: getEnvVar('NODE_ENV', 'development'),
  PORT: parseInt(getEnvVar('PORT', '3002'), 10),
  LOG_LEVEL: getEnvVar('LOG_LEVEL', 'info'),

  // Database configuration
  DB_HOST: getEnvVar('DB_HOST', 'localhost'),
  DB_PORT: parseInt(getEnvVar('DB_PORT', '5432'), 10),
  DB_NAME: getEnvVar('DB_NAME', 'ft_transcendence'),
  DB_USER: getEnvVarFromFile('DB_USER', 'postgres'),
  DB_PASSWORD: getEnvVarFromFile('DB_PASSWORD', 'password'),

  // JWT configuration
  JWT_SECRET: getEnvVarFromFile('JWT_SECRET', 'dev-jwt-secret-change-in-production'),

  // Security configuration
  CORS_ORIGINS: getEnvVar('CORS_ORIGINS', 'https://localhost,http://localhost:3000').split(','),
  RATE_LIMIT_MAX: parseInt(getEnvVar('RATE_LIMIT_MAX', '100'), 10),
  RATE_LIMIT_WINDOW: parseInt(getEnvVar('RATE_LIMIT_WINDOW', '60000'), 10),

  // File upload configuration
  UPLOAD_MAX_SIZE: parseInt(getEnvVar('UPLOAD_MAX_SIZE', '5242880'), 10), // 5MB
  UPLOAD_ALLOWED_TYPES: getEnvVar('UPLOAD_ALLOWED_TYPES', 'image/jpeg,image/png,image/gif').split(','),
  UPLOAD_PATH: getEnvVar('UPLOAD_PATH', '/app/uploads')
};

// Validate configuration
if (config.PORT < 1 || config.PORT > 65535) {
  throw new Error('PORT must be between 1 and 65535');
}

if (config.DB_PORT < 1 || config.DB_PORT > 65535) {
  throw new Error('DB_PORT must be between 1 and 65535');
}

if (config.UPLOAD_MAX_SIZE > 10 * 1024 * 1024) {
  throw new Error('UPLOAD_MAX_SIZE should not exceed 10MB');
}

// Log configuration (excluding sensitive data)
console.log('Users Service Configuration:', {
  NODE_ENV: config.NODE_ENV,
  PORT: config.PORT,
  LOG_LEVEL: config.LOG_LEVEL,
  DB_HOST: config.DB_HOST,
  DB_PORT: config.DB_PORT,
  DB_NAME: config.DB_NAME,
  DB_USER: config.DB_USER,
  CORS_ORIGINS: config.CORS_ORIGINS,
  RATE_LIMIT_MAX: config.RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW: config.RATE_LIMIT_WINDOW,
  UPLOAD_MAX_SIZE: config.UPLOAD_MAX_SIZE,
  UPLOAD_ALLOWED_TYPES: config.UPLOAD_ALLOWED_TYPES,
  UPLOAD_PATH: config.UPLOAD_PATH
});
