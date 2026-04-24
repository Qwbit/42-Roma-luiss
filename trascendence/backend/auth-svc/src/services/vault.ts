/**
 * HashiCorp Vault Service - Secrets management
 */

import { Logger } from '../utils/logger.js';

export interface VaultConfig {
  endpoint: string;
  token: string;
  mountPath?: string;
}

export class VaultService {
  private config: VaultConfig;
  private logger: Logger;

  constructor(config: VaultConfig) {
    this.config = {
      ...config,
      mountPath: config.mountPath || 'secret'
    };
    this.logger = new Logger('VaultService');
  }

  async getSecret(key: string): Promise<string | null> {
    try {
      const url = `${this.config.endpoint}/v1/${this.config.mountPath}/data/${key}`;
      this.logger.info(`Fetching secret from URL: ${url}`);
      this.logger.info(`Using token: ${this.config.token ? 'configured' : 'missing'}`);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Vault-Token': this.config.token,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 404) {
        this.logger.warn(`Secret not found: ${key}`);
        return null;
      }

      if (!response.ok) {
        this.logger.error(`Failed to get secret ${key}: ${response.status} ${response.statusText}`);
        return null;
      }

      const data = await response.json();
      this.logger.info(`Vault response for ${key}:`, JSON.stringify(data, null, 2));
      const secretValue = data.data?.data?.value;

      if (!secretValue) {
        this.logger.warn(`Secret value not found for key: ${key}`);
        this.logger.warn(`Response structure:`, JSON.stringify(data, null, 2));
        return null;
      }

      this.logger.debug(`Retrieved secret: ${key}`);
      return secretValue;
    } catch (error) {
      this.logger.error(`Error retrieving secret ${key}:`, error);
      return null;
    }
  }

  async setSecret(key: string, value: string): Promise<boolean> {
    try {
      const url = `${this.config.endpoint}/v1/${this.config.mountPath}/data/${key}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'X-Vault-Token': this.config.token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data: {
            value: value
          }
        })
      });

      if (!response.ok) {
        this.logger.error(`Failed to set secret ${key}: ${response.status} ${response.statusText}`);
        return false;
      }

      this.logger.info(`Secret stored: ${key}`);
      return true;
    } catch (error) {
      this.logger.error(`Error storing secret ${key}:`, error);
      return false;
    }
  }

  async deleteSecret(key: string): Promise<boolean> {
    try {
      const url = `${this.config.endpoint}/v1/${this.config.mountPath}/metadata/${key}`;

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'X-Vault-Token': this.config.token
        }
      });

      if (!response.ok && response.status !== 404) {
        this.logger.error(`Failed to delete secret ${key}: ${response.status} ${response.statusText}`);
        return false;
      }

      this.logger.info(`Secret deleted: ${key}`);
      return true;
    } catch (error) {
      this.logger.error(`Error deleting secret ${key}:`, error);
      return false;
    }
  }

  async listSecrets(path: string = ''): Promise<string[]> {
    try {
      const url = `${this.config.endpoint}/v1/${this.config.mountPath}/metadata/${path}`;

      const response = await fetch(url, {
        method: 'LIST',
        headers: {
          'X-Vault-Token': this.config.token
        }
      });

      if (response.status === 404) {
        return [];
      }

      if (!response.ok) {
        this.logger.error(`Failed to list secrets at ${path}: ${response.status} ${response.statusText}`);
        return [];
      }

      const data = await response.json();
      return data.data?.keys || [];
    } catch (error) {
      this.logger.error(`Error listing secrets at ${path}:`, error);
      return [];
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const url = `${this.config.endpoint}/v1/sys/health`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Vault-Token': this.config.token
        }
      });

      // Vault returns 200 for initialized and unsealed, 429 for unsealed but standby
      const isHealthy = response.status === 200 || response.status === 429;

      if (isHealthy) {
        this.logger.debug('Vault health check passed');
      } else {
        this.logger.warn(`Vault health check failed: ${response.status}`);
      }

      return isHealthy;
    } catch (error) {
      this.logger.error('Vault health check error:', error);
      return false;
    }
  }

  async isInitialized(): Promise<boolean> {
    try {
      const url = `${this.config.endpoint}/v1/sys/init`;

      const response = await fetch(url, {
        method: 'GET'
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      return data.initialized === true;
    } catch (error) {
      this.logger.error('Error checking Vault initialization:', error);
      return false;
    }
  }

  async isSealed(): Promise<boolean> {
    try {
      const url = `${this.config.endpoint}/v1/sys/seal-status`;

      const response = await fetch(url, {
        method: 'GET'
      });

      if (!response.ok) {
        return true; // Assume sealed if we can't check
      }

      const data = await response.json();
      return data.sealed === true;
    } catch (error) {
      this.logger.error('Error checking Vault seal status:', error);
      return true; // Assume sealed if we can't check
    }
  }
}
