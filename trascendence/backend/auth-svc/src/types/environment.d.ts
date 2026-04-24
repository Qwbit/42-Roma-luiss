declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV?: string;
    PORT?: string;
    HOST?: string;
    LOG_LEVEL?: string;
    CORS_ORIGINS?: string;
    RATE_LIMIT_MAX?: string;
    RATE_LIMIT_WINDOW?: string;
    JWT_EXPIRES_IN?: string;
  FRONTEND_BASE_URL?: string;
    DB_HOST?: string;
    DB_PORT?: string;
    DB_NAME?: string;
    DB_USER_FILE?: string;
    DB_PASSWORD_FILE?: string;
    JWT_SECRET_FILE?: string;
    OAUTH_GITHUB_CLIENT_ID?: string;
    OAUTH_GITHUB_CLIENT_SECRET?: string;
    OAUTH_GITHUB_CALLBACK_URL?: string;
    OAUTH_GOOGLE_CLIENT_ID?: string;
    OAUTH_GOOGLE_CLIENT_SECRET?: string;
    OAUTH_GOOGLE_CALLBACK_URL?: string;
    VAULT_ADDR?: string;
    VAULT_TOKEN?: string;
  }
}
