/**
 * OAuth Service - GitHub and Google OAuth2/PKCE implementation
 */

import { createHash, randomBytes } from 'node:crypto';
import { DatabaseService, User } from './database.js';
import { Logger } from '../utils/logger.js';
import { config } from '../config/index.js';

export interface OAuthConfig {
	clientId: string;
	clientSecret: string;
	redirectUri: string;
	scope: string;
}

export interface OAuthProvider {
	name: string;
	authUrl: string;
	tokenUrl: string;
	userUrl: string;
	config: OAuthConfig;
}

export interface PKCEChallenge {
	codeVerifier: string;
	codeChallenge: string;
	codeChallengeMethod: string;
}

export interface OAuthState {
	provider: string;
	codeVerifier: string;
	redirectUrl?: string;
	timestamp: number;
}

export interface OAuthUserInfo {
	id: string;
	email: string;
	name: string;
	avatar_url?: string;
}

export class OAuthService {
	private db: DatabaseService;
	private logger: Logger;
	private providers: Map<string, OAuthProvider> = new Map();

	constructor(database: DatabaseService) {
		this.db = database;
		this.logger = new Logger('OAuthService');
	}

	async initialize(): Promise<void> {
		await this.initializeProviders();
	}

	private async initializeProviders(): Promise<void> {
		try {
			this.logger.info('Starting OAuth provider initialization...');
			this.logger.info(`Config GitHub client ID: "${config.OAUTH_GITHUB_CLIENT_ID}"`);
			this.logger.info(`Config GitHub client secret: "${config.OAUTH_GITHUB_CLIENT_SECRET}"`);

			// GitHub OAuth Provider - use config which reads from files
			const githubConfig: OAuthConfig = {
				clientId: config.OAUTH_GITHUB_CLIENT_ID,
				clientSecret: config.OAUTH_GITHUB_CLIENT_SECRET,
				redirectUri: config.OAUTH_GITHUB_CALLBACK_URL,
				scope: 'user:email'
			};

			this.providers.set('github', {
				name: 'GitHub',
				authUrl: 'https://github.com/login/oauth/authorize',
				tokenUrl: 'https://github.com/login/oauth/access_token',
				userUrl: 'https://api.github.com/user',
				config: githubConfig
			});

			// Google OAuth Provider - use config which reads from files
			const googleConfig: OAuthConfig = {
				clientId: config.OAUTH_GOOGLE_CLIENT_ID,
				clientSecret: config.OAUTH_GOOGLE_CLIENT_SECRET,
				redirectUri: config.OAUTH_GOOGLE_CALLBACK_URL,
				scope: 'openid email profile'
			};

			this.providers.set('google', {
				name: 'Google',
				authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
				tokenUrl: 'https://oauth2.googleapis.com/token',
				userUrl: 'https://www.googleapis.com/oauth2/v2/userinfo',
				config: googleConfig
			});

			this.logger.info('OAuth providers initialized');
			this.logger.info(`GitHub client ID: ${githubConfig.clientId ? githubConfig.clientId.substring(0, 10) + '...' : 'MISSING'}`);
			this.logger.info(`GitHub client secret: ${githubConfig.clientSecret ? 'configured' : 'MISSING'}`);
			this.logger.info(`Google client ID: ${googleConfig.clientId ? googleConfig.clientId.substring(0, 10) + '...' : 'MISSING'}`);
			this.logger.info(`Google client secret: ${googleConfig.clientSecret ? 'configured' : 'MISSING'}`);
		} catch (error) {
			this.logger.error('Failed to initialize OAuth providers:', error);
		}
	}

	generatePKCEChallenge(): PKCEChallenge {
		const codeVerifier = randomBytes(32).toString('base64url');
		const codeChallenge = createHash('sha256')
			.update(codeVerifier)
			.digest('base64url');

		return {
			codeVerifier,
			codeChallenge,
			codeChallengeMethod: 'S256'
		};
	}

	async generateAuthUrl(providerName: string, redirectUrl?: string): Promise<string | null> {
		const provider = this.providers.get(providerName.toLowerCase());
		if (!provider) {
			this.logger.error(`Unknown OAuth provider: ${providerName}`);
			return null;
		}

		if (!provider.config.clientId) {
			this.logger.error(`OAuth client ID not configured for ${providerName}`);
			return null;
		}

		try {
			// Generate state parameter
			const state = randomBytes(16).toString('hex');

			// Generate PKCE challenge only for Google
			let pkce = null;
			this.logger.info(`Provider name: "${provider.name}", checking for Google`);
			if (provider.name === 'Google') {
				this.logger.info('Generating PKCE for Google');
				pkce = this.generatePKCEChallenge();
			} else {
				this.logger.info('Skipping PKCE for non-Google provider');
			}

			// Store state and PKCE verifier
			const stateData: OAuthState = {
				provider: providerName.toLowerCase(),
				codeVerifier: pkce?.codeVerifier || '',
				redirectUrl,
				timestamp: Date.now()
			};

			const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
			await this.db.storeOAuthState(state, stateData, expiresAt);

			// Build authorization URL
			const params = new URLSearchParams({
				client_id: provider.config.clientId,
				redirect_uri: provider.config.redirectUri,
				scope: provider.config.scope,
				response_type: 'code',
				state
			});

			// Add PKCE only for Google
			if (pkce) {
				params.append('code_challenge', pkce.codeChallenge);
				params.append('code_challenge_method', pkce.codeChallengeMethod);
			}

			// Add provider-specific parameters
			if (providerName.toLowerCase() === 'google') {
				params.append('access_type', 'offline');
				params.append('prompt', 'consent');
			}

			const authUrl = `${provider.authUrl}?${params.toString()}`;
			this.logger.info(`Generated OAuth URL for ${providerName}`);

			return authUrl;
		} catch (error) {
			this.logger.error(`Failed to generate OAuth URL for ${providerName}:`, error);
			return null;
		}
	}

	async handleCallback(code: string, state: string): Promise<{
		success: boolean;
		user?: Omit<User, 'password_hash'>;
		redirectUrl?: string;
		error?: string;
	}> {
		try {
			this.logger.info(`Processing OAuth callback with state: ${state}, code: ${code.substring(0, 10)}...`);

			// Retrieve and validate state
			const stateData = await this.db.getOAuthState(state);
			if (!stateData) {
				this.logger.error(`OAuth state not found for: ${state}`);
				return {
					success: false,
					error: 'Invalid or expired OAuth state'
				};
			}

			this.logger.info(`Found OAuth state for provider: ${stateData.provider}`);

			// Clean up state
			await this.db.deleteOAuthState(state);

			const provider = this.providers.get(stateData.provider);
			if (!provider) {
				return {
					success: false,
					error: 'Invalid OAuth provider'
				};
			}

			// Exchange code for access token
			this.logger.info(`Exchanging OAuth code for access token with ${provider.name}`);
			const tokenData = await this.exchangeCodeForToken(provider, code, stateData.codeVerifier);

			if (!tokenData) {
				this.logger.error(`Failed to exchange code for token with ${provider.name}`);
				return {
					success: false,
					error: 'Failed to exchange authorization code for access token'
				};
			}

			this.logger.info(`Successfully obtained access token from ${provider.name}`);

			// Get user information from OAuth provider
			const userInfo = await this.getUserInfo(provider, tokenData.access_token);

			if (!userInfo) {
				this.logger.error(`Failed to get user info from ${provider.name}`);
				return {
					success: false,
					error: 'Failed to retrieve user information from OAuth provider'
				};
			}

			this.logger.info(`Retrieved user info from ${provider.name}: ${userInfo.email} (${userInfo.name})`);

			// Ensure display name has no spaces (database constraint)
			const sanitizedName = userInfo.name.replace(/\s+/g, '');
			userInfo.name = sanitizedName;

			// Find or create user with real OAuth data
			let user = await this.db.getUserByOAuth(stateData.provider, userInfo.id);

			if (!user) {
				// Check if user exists with same email
				const existingUser = await this.db.getUserByEmail(userInfo.email);
				if (existingUser) {
					// Link OAuth account to existing user
					this.logger.info(`Linking ${stateData.provider} OAuth to existing user: ${existingUser.email}`);
					user = await this.db.updateUser(existingUser.id, {
						oauth_provider: stateData.provider,
						oauth_id: userInfo.id,
						avatar_url: userInfo.avatar_url || existingUser.avatar_url
					});
				} else {
					// Create new user with real OAuth data
					this.logger.info(`Creating new user from ${stateData.provider} OAuth: ${userInfo.email}`);
					user = await this.db.createUser({
						email: userInfo.email,
						display_name: userInfo.name,
						oauth_provider: stateData.provider,
						oauth_id: userInfo.id,
						avatar_url: userInfo.avatar_url
					});
				}
			} else {
				// Update existing OAuth user with latest info
				this.logger.info(`Updating existing ${stateData.provider} OAuth user: ${user.email}`);
				user = await this.db.updateUser(user.id, {
					display_name: userInfo.name,
					avatar_url: userInfo.avatar_url || user.avatar_url
				});
			}

			if (!user) {
				return {
					success: false,
					error: 'Failed to create or update user'
				};
			}

			// Remove password hash from response
			const { password_hash, ...userWithoutPassword } = user;

			this.logger.info(`✅ OAuth login successful for ${userInfo.email} via ${stateData.provider} (real user data)`);

			return {
				success: true,
				user: userWithoutPassword,
				redirectUrl: stateData.redirectUrl
			};


		} catch (error) {
			this.logger.error('OAuth callback error:', error);
			return {
				success: false,
				error: 'OAuth authentication failed'
			};
		}
	}

	private async exchangeCodeForToken(
		provider: OAuthProvider,
		code: string,
		codeVerifier: string
	): Promise<{ access_token: string; token_type: string } | null> {
		try {
			const params = new URLSearchParams({
				client_id: provider.config.clientId,
				client_secret: provider.config.clientSecret,
				code,
				grant_type: 'authorization_code',
				redirect_uri: provider.config.redirectUri
			});

			// Only add code_verifier for providers that support PKCE (Google)
			if (provider.name === 'Google' && codeVerifier) {
				params.append('code_verifier', codeVerifier);
			}

			this.logger.info(`Token exchange request to ${provider.tokenUrl} with client_id: ${provider.config.clientId.substring(0, 10)}...`);

			const response = await fetch(provider.tokenUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded',
					'Accept': 'application/json'
				},
				body: params.toString()
			});

			if (!response.ok) {
				const errorText = await response.text();
				this.logger.error(`Token exchange failed: ${response.status} ${response.statusText} - ${errorText}`);
				return null;
			}

			const tokenData = await response.json();
			return tokenData;
		} catch (error) {
			this.logger.error('Token exchange error:', error);
			return null;
		}
	}

	private async getUserInfo(provider: OAuthProvider, accessToken: string): Promise<OAuthUserInfo | null> {
		try {
			this.logger.info(`Fetching user info from ${provider.name} API...`);

			const response = await fetch(provider.userUrl, {
				headers: {
					'Authorization': `Bearer ${accessToken}`,
					'Accept': 'application/json',
					'User-Agent': 'ft-transcendence/1.0'
				}
			});

			if (!response.ok) {
				const errorText = await response.text();
				this.logger.error(`User info request failed: ${response.status} ${response.statusText} - ${errorText}`);
				return null;
			}

			const userData = await response.json();
			this.logger.info(`Raw user data from ${provider.name}:`, JSON.stringify(userData, null, 2));

			// Normalize user data based on provider
			if (provider.name === 'GitHub') {
				// For GitHub, we might need to fetch email separately if it's private
				let email = userData.email;

				if (!email) {
					this.logger.info('GitHub email is private, fetching from emails endpoint...');
					const emailResponse = await fetch('https://api.github.com/user/emails', {
						headers: {
							'Authorization': `Bearer ${accessToken}`,
							'Accept': 'application/json',
							'User-Agent': 'ft-transcendence/1.0'
						}
					});

					if (emailResponse.ok) {
						const emails = await emailResponse.json();
						const primaryEmail = emails.find((e: any) => e.primary);
						email = primaryEmail ? primaryEmail.email : emails[0]?.email;
					}
				}

				return {
					id: userData.id.toString(),
					email: email || `${userData.login}@users.noreply.github.com`,
					name: userData.name || userData.login,
					avatar_url: userData.avatar_url
				};
			} else if (provider.name === 'Google') {
				return {
					id: userData.id || userData.sub,
					email: userData.email,
					name: userData.name || userData.given_name || userData.email.split('@')[0],
					avatar_url: userData.picture
				};
			}

			this.logger.error(`Unknown provider for user info normalization: ${provider.name}`);
			return null;
		} catch (error) {
			this.logger.error('Get user info error:', error);
			return null;
		}
	}

	async unlinkOAuth(userId: number): Promise<boolean> {
		try {
			const user = await this.db.updateUser(userId, {
				oauth_provider: null,
				oauth_id: null
			});

			if (user) {
				this.logger.info(`OAuth unlinked for user: ${userId}`);
				return true;
			}

			return false;
		} catch (error) {
			this.logger.error('Unlink OAuth error:', error);
			return false;
		}
	}

	getAvailableProviders(): string[] {
		return Array.from(this.providers.keys());
	}
}
