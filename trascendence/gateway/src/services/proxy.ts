/**
 * Proxy Service - Routes requests to appropriate microservices
 */

import { Logger } from '../utils/logger';

export interface ServiceUrls {
  authService: string;
  usersService: string;
  matchmakingService: string;
  gameService: string;
  aiService: string;
}

export class ProxyService {
  private services: ServiceUrls;
  private logger: Logger;

  constructor(services: ServiceUrls) {
    this.services = services;
    this.logger = new Logger('ProxyService');
  }

  async proxyRequest(
    service: keyof ServiceUrls,
    path: string,
    method: string = 'GET',
    headers: Record<string, any> = {},
    body?: any
  ): Promise<{
    status: number;
    data: any;
    headers: Record<string, string>;
  }> {
    const serviceUrl = this.getServiceUrl(service);
    if (!serviceUrl) {
      throw new Error(`Unknown service: ${service}`);
    }

    const url = `${serviceUrl}${path}`;
    const startTime = Date.now();

    try {
      // Prepare headers (remove host and other proxy-specific headers)
      const proxyHeaders: Record<string, string> = {};

      Object.entries(headers).forEach(([key, value]) => {
        const lowerKey = key.toLowerCase();
        if (!['host', 'connection', 'content-length'].includes(lowerKey) && value) {
          // Avoid duplicate content-type headers
          if (lowerKey === 'content-type' && proxyHeaders['Content-Type']) {
            return;
          }
          proxyHeaders[key] = String(value);
        }
      });

      // Add service identification
      proxyHeaders['X-Forwarded-By'] = 'ft-transcendence-gateway';

      const options: RequestInit = {
        method,
        headers: proxyHeaders,
        redirect: 'manual' // Don't follow redirects automatically
      };

      if (body && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
        if (typeof body === 'object') {
          options.body = JSON.stringify(body);
          // Only set Content-Type if not already present
          if (!proxyHeaders['Content-Type'] && !proxyHeaders['content-type']) {
            proxyHeaders['Content-Type'] = 'application/json';
          }
        } else {
          options.body = body;
        }
      }

      const response = await fetch(url, options);
      const duration = Date.now() - startTime;

      // Get response data
      let data: any;
      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        data = await response.json();
      } else if (contentType.startsWith('text/')) {
        data = await response.text();
      } else {
        data = await response.arrayBuffer();
      }

      // Get response headers
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      this.logger.debug(`Proxied ${method} ${path} to ${service}`, {
        status: response.status,
        duration,
        service,
        url
      });

      return {
        status: response.status,
        data,
        headers: responseHeaders
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(`Proxy request failed: ${method} ${path} to ${service}`, error, {
        duration,
        service,
        url
      });

      throw new Error(`Service ${service} unavailable`);
    }
  }

  private getServiceUrl(service: keyof ServiceUrls): string | null {
    switch (service) {
      case 'authService':
        return this.services.authService;
      case 'usersService':
        return this.services.usersService;
      case 'matchmakingService':
        return this.services.matchmakingService;
      case 'gameService':
        return this.services.gameService;
      case 'aiService':
        return this.services.aiService;
      default:
        return null;
    }
  }

  async healthCheck(): Promise<Record<string, boolean>> {
    const services = Object.keys(this.services) as (keyof ServiceUrls)[];
    const results: Record<string, boolean> = {};

    await Promise.all(
      services.map(async (service) => {
        try {
          const result = await this.proxyRequest(service, '/health', 'GET');
          results[service] = result.status === 200;
        } catch (error) {
          this.logger.warn(`Health check failed for ${service}:`, error);
          results[service] = false;
        }
      })
    );

    return results;
  }

  getServiceUrls(): ServiceUrls {
    return { ...this.services };
  }

  updateServiceUrl(service: keyof ServiceUrls, url: string): void {
    this.services[service] = url;
    this.logger.info(`Updated ${service} URL to: ${url}`);
  }

  // Helper methods for common proxy patterns
  async proxyGet(service: keyof ServiceUrls, path: string, headers: Record<string, any> = {}) {
    return this.proxyRequest(service, path, 'GET', headers);
  }

  async proxyPost(service: keyof ServiceUrls, path: string, body: any, headers: Record<string, any> = {}) {
    return this.proxyRequest(service, path, 'POST', headers, body);
  }

  async proxyPut(service: keyof ServiceUrls, path: string, body: any, headers: Record<string, any> = {}) {
    return this.proxyRequest(service, path, 'PUT', headers, body);
  }

  async proxyDelete(service: keyof ServiceUrls, path: string, body?: any, headers: Record<string, any> = {}) {
    return this.proxyRequest(service, path, 'DELETE', headers, body);
  }

  // Stream proxy for file uploads/downloads
  async proxyStream(
    service: keyof ServiceUrls,
    path: string,
    method: string,
    headers: Record<string, any>,
    stream?: ReadableStream
  ): Promise<Response> {
    const serviceUrl = this.getServiceUrl(service);
    if (!serviceUrl) {
      throw new Error(`Unknown service: ${service}`);
    }

    const url = `${serviceUrl}${path}`;

    const proxyHeaders: Record<string, string> = {};
    Object.entries(headers).forEach(([key, value]) => {
      const lowerKey = key.toLowerCase();
      if (!['host', 'connection'].includes(lowerKey) && value) {
        proxyHeaders[key] = String(value);
      }
    });

    const options: RequestInit = {
      method,
      headers: proxyHeaders
    };

    if (stream) {
      options.body = stream;
    }

    return fetch(url, options);
  }
}
