/**
 * Configuration for Auth Service
 * Loads configuration from environment variables and Vault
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
  JWT_EXPIRES_IN: string;

  // OAuth
  OAUTH_GITHUB_CLIENT_ID: string;
  OAUTH_GITHUB_CLIENT_SECRET: string;
  OAUTH_GITHUB_CALLBACK_URL: string;
  OAUTH_GOOGLE_CLIENT_ID: string;
  OAUTH_GOOGLE_CLIENT_SECRET: string;
  OAUTH_GOOGLE_CALLBACK_URL: string;

  // Vault
  VAULT_ADDR: string;
  VAULT_TOKEN: string;
  VAULT_MOUNT_PATH: string;

  // Security
  CORS_ORIGINS: string[];
  RATE_LIMIT_MAX: number;
  RATE_LIMIT_WINDOW: number;

  // Bcrypt
  BCRYPT_ROUNDS: number;

  // Frontend
  FRONTEND_BASE_URL: string;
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
  PORT: parseInt(getEnvVar('PORT', '3001'), 10),
  LOG_LEVEL: getEnvVar('LOG_LEVEL', 'info'),

  // Database configuration
  DB_HOST: getEnvVar('DB_HOST', 'localhost'),
  DB_PORT: parseInt(getEnvVar('DB_PORT', '5432'), 10),
  DB_NAME: getEnvVar('DB_NAME', 'ft_transcendence'),
  DB_USER: getEnvVarFromFile('DB_USER', 'postgres'),
  DB_PASSWORD: getEnvVarFromFile('DB_PASSWORD', 'password'),

  // JWT configuration
  JWT_EXPIRES_IN: getEnvVar('JWT_EXPIRES_IN', '24h'),

  // Frontend redirect configuration
  FRONTEND_BASE_URL: getEnvVar('FRONTEND_BASE_URL', 'https://localhost:4444'),

  // OAuth configuration
  OAUTH_GITHUB_CLIENT_ID: getEnvVarFromFile('OAUTH_GITHUB_CLIENT_ID', ''),
  OAUTH_GITHUB_CLIENT_SECRET: getEnvVarFromFile('OAUTH_GITHUB_CLIENT_SECRET', ''),
  OAUTH_GITHUB_CALLBACK_URL: getEnvVar('OAUTH_GITHUB_CALLBACK_URL', 'https://localhost:4444/api/auth/oauth/callback'),
  OAUTH_GOOGLE_CLIENT_ID: getEnvVarFromFile('OAUTH_GOOGLE_CLIENT_ID', ''),
  OAUTH_GOOGLE_CLIENT_SECRET: getEnvVarFromFile('OAUTH_GOOGLE_CLIENT_SECRET', ''),
  OAUTH_GOOGLE_CALLBACK_URL: getEnvVar('OAUTH_GOOGLE_CALLBACK_URL', 'https://localhost:4444/api/auth/oauth/callback'),

  // Vault configuration
  VAULT_ADDR: getEnvVar('VAULT_ADDR', 'http://vault:8200'),
  VAULT_TOKEN: getEnvVarFromFile('VAULT_TOKEN', 'dev-root-token'),
  VAULT_MOUNT_PATH: getEnvVar('VAULT_MOUNT_PATH', 'secret'),

  // Security configuration
  CORS_ORIGINS: getEnvVar('CORS_ORIGINS', 'https://localhost,http://localhost:3000').split(','),
  RATE_LIMIT_MAX: parseInt(getEnvVar('RATE_LIMIT_MAX', '100'), 10),
  RATE_LIMIT_WINDOW: parseInt(getEnvVar('RATE_LIMIT_WINDOW', '60000'), 10),

  // Bcrypt configuration
  BCRYPT_ROUNDS: parseInt(getEnvVar('BCRYPT_ROUNDS', '12'), 10)
};

// Validate configuration
if (config.BCRYPT_ROUNDS < 10) {
  throw new Error('BCRYPT_ROUNDS must be at least 10 for security');
}

if (config.PORT < 1 || config.PORT > 65535) {
  throw new Error('PORT must be between 1 and 65535');
}

if (config.DB_PORT < 1 || config.DB_PORT > 65535) {
  throw new Error('DB_PORT must be between 1 and 65535');
}

// Log configuration (excluding sensitive data)
console.log('Auth Service Configuration:', {
  NODE_ENV: config.NODE_ENV,
  PORT: config.PORT,
  LOG_LEVEL: config.LOG_LEVEL,
  DB_HOST: config.DB_HOST,
  DB_PORT: config.DB_PORT,
  DB_NAME: config.DB_NAME,
  DB_USER: config.DB_USER,
  VAULT_ADDR: config.VAULT_ADDR,
  CORS_ORIGINS: config.CORS_ORIGINS,
  RATE_LIMIT_MAX: config.RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW: config.RATE_LIMIT_WINDOW,
  BCRYPT_ROUNDS: config.BCRYPT_ROUNDS
});
