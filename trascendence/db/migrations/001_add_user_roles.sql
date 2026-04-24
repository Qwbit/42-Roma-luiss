-- Add role column to users table
-- Migration: 001_add_user_roles.sql

-- Add role column with default 'user'
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user' 
CHECK (role IN ('user', 'admin', 'moderator'));

-- Create index for role queries
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Delete old admin accounts (if any)
DELETE FROM users WHERE email LIKE '%admin%' OR display_name = 'admin' OR display_name = 'SystemAdmin';

-- Create admin user with credentials: admin@pong.com / admin123
INSERT INTO users (email, display_name, password_hash, role)
VALUES ('admin@pong.com', 'admin', '$2b$12$n40YJ07lENhXfvvHbf5BNu0mjKQq39JvX.yMo2rMOFLR73f7rGvZe', 'admin')
ON CONFLICT (email) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role;

-- Grant admin permissions
COMMENT ON COLUMN users.role IS 'User role: user (default), admin (full access), moderator (limited admin)';

COMMIT;
