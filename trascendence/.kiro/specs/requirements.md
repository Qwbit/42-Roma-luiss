# User Stories e Acceptance Criteria (EARS)

## Epic 1: Core Platform & SPA

### US-001: Single Page Application
**As a** user
**I want** to navigate the website without page reloads
**So that** I have a smooth, responsive experience

**Acceptance Criteria (EARS):**
- **GIVEN** I am on any page of the website
- **WHEN** I click navigation links or use browser Back/Forward buttons
- **THEN** the page content updates without full page reload
- **AND** the URL changes appropriately
- **AND** browser history works correctly
- **AND** no unhandled errors or warnings appear in Firefox console

### US-002: Firefox Compatibility
**As a** user with Mozilla Firefox
**I want** full website functionality
**So that** I can use my preferred browser

**Acceptance Criteria (EARS):**
- **GIVEN** I am using the latest stable Firefox version
- **WHEN** I access any website feature
- **THEN** all functionality works as expected
- **AND** no JavaScript errors occur
- **AND** all CSS renders correctly
- **AND** WebSocket connections establish successfully

## Epic 2: Authentication & User Management

### US-003: Anonymous Tournament Participation
**As an** anonymous user
**I want** to join tournaments with just an alias
**So that** I can play without creating an account

**Acceptance Criteria (EARS):**
- **GIVEN** I am not logged in
- **WHEN** I join a tournament
- **THEN** I can enter a unique alias
- **AND** the alias is validated in real-time
- **AND** duplicate aliases are rejected with clear error message
- **AND** my alias resets when a new tournament begins
- **AND** I can participate in all tournament features

### US-004: User Registration
**As a** visitor
**I want** to create a secure account
**So that** I can have persistent stats and social features

**Acceptance Criteria (EARS):**
- **GIVEN** I am on the registration page
- **WHEN** I submit valid registration data
- **THEN** my password is hashed with bcrypt (≥12 salt rounds)
- **AND** duplicate email/username is rejected with clear message
- **AND** input validation prevents XSS attacks
- **AND** my account is created successfully
- **AND** I receive appropriate success feedback

### US-005: Secure Login
**As a** registered user
**I want** to log in securely
**So that** I can access my account features

**Acceptance Criteria (EARS):**
- **GIVEN** I have a registered account
- **WHEN** I submit correct login credentials
- **THEN** my password is verified against the hashed version
- **AND** I am authenticated and redirected appropriately
- **AND** invalid credentials show generic error message
- **AND** rate limiting prevents brute force attacks
- **AND** session is established securely

### US-006: OAuth2 Authentication
**As a** user
**I want** to login with GitHub/Google
**So that** I don't need to manage another password

**Acceptance Criteria (EARS):**
- **GIVEN** I choose OAuth login
- **WHEN** I complete the OAuth flow
- **THEN** Authorization Code with PKCE is used
- **AND** I am redirected to the provider securely
- **AND** callback handles token exchange properly
- **AND** my profile information is synced
- **AND** I am logged in and redirected to the app
- **AND** OAuth errors are handled gracefully

## Epic 3: Profile & Social Features

### US-007: Profile Management
**As a** registered user
**I want** to manage my profile
**So that** I can customize my identity

**Acceptance Criteria (EARS):**
- **GIVEN** I am logged in
- **WHEN** I update my profile
- **THEN** I can change my display name (with uniqueness validation)
- **AND** I can upload an avatar (max 5MB, jpg/png/gif only)
- **AND** a default avatar is provided if none uploaded
- **AND** changes are validated server-side
- **AND** updates are saved and reflected immediately

### US-008: Friend Management
**As a** registered user
**I want** to add and manage friends
**So that** I can see who's online and play with them

**Acceptance Criteria (EARS):**
- **GIVEN** I am logged in
- **WHEN** I search for other users
- **THEN** I can find them by display name
- **AND** I can send friend requests
- **AND** they receive notifications of requests
- **AND** they can accept or decline requests
- **AND** I can see friends' online status
- **AND** I can remove friends from my list

### US-009: User Statistics
**As a** registered user
**I want** to view my game statistics
**So that** I can track my progress

**Acceptance Criteria (EARS):**
- **GIVEN** I am logged in
- **WHEN** I view my profile
- **THEN** I can see my win/loss ratio
- **AND** I can see total games played
- **AND** I can see tournament participation count
- **AND** statistics update after each completed match
- **AND** data is accurate and persistent

### US-010: Match History
**As a** registered user
**I want** to view my match history
**So that** I can review past games

**Acceptance Criteria (EARS):**
- **GIVEN** I am logged in
- **WHEN** I access my match history
- **THEN** I can see all my 1v1 games
- **AND** each entry shows date, opponent, score, and result
- **AND** I can filter by date range or opponent
- **AND** history is paginated for performance
- **AND** data is accurate and complete

## Epic 4: Tournament System

### US-011: Tournament Creation & Joining
**As a** user (anonymous or registered)
**I want** to join tournaments
**So that** I can compete with multiple players

**Acceptance Criteria (EARS):**
- **GIVEN** a tournament is available
- **WHEN** I join the tournament
- **THEN** I am added to the participant list
- **AND** I can see the current bracket
- **AND** I can see who I'm playing against
- **AND** the system handles both alias and registered users
- **AND** tournament capacity limits are enforced

### US-012: Matchmaking System
**As a** tournament participant
**I want** clear match announcements
**So that** I know when and who to play

**Acceptance Criteria (EARS):**
- **GIVEN** I am in a tournament
- **WHEN** it's time for my match
- **THEN** I receive a clear announcement
- **AND** I can see my opponent's name
- **AND** I can see the match order and bracket position
- **AND** I have reasonable time to prepare
- **AND** the system handles no-shows appropriately

## Epic 5: Game Engine & Physics

### US-013: Pong Game Implementation
**As a** player
**I want** to play authentic Pong
**So that** I have the classic gaming experience

**Acceptance Criteria (EARS):**
- **GIVEN** I start a Pong match
- **WHEN** the game begins
- **THEN** the game follows original Pong (1972) rules
- **AND** paddle speed is identical for all players
- **AND** ball physics are consistent and predictable
- **AND** collision detection is accurate
- **AND** scoring works correctly
- **AND** game runs at stable 60 FPS

### US-014: Local Multiplayer
**As a** player
**I want** to play against someone on the same keyboard
**So that** we can have local competitions

**Acceptance Criteria (EARS):**
- **GIVEN** I start a local match
- **WHEN** both players use the same keyboard
- **THEN** controls are clearly defined (e.g., WASD vs Arrow keys)
- **AND** both paddles respond accurately to input
- **AND** paddle speed is identical for both players
- **AND** no input lag or conflicts occur
- **AND** game state is synchronized properly

### US-015: AI Opponent
**As a** player
**I want** to play against an AI
**So that** I can practice when no human opponent is available

**Acceptance Criteria (EARS):**
- **GIVEN** I choose to play against AI
- **WHEN** the match starts
- **THEN** AI refreshes its view only once per second
- **AND** AI simulates keyboard input like a human
- **AND** AI paddle speed matches human players exactly
- **AND** AI can win games occasionally (not always lose)
- **AND** AI does not use A* algorithm
- **AND** AI anticipates ball bounces and movements
- **AND** AI behavior appears human-like

## Epic 6: Remote Multiplayer

### US-016: Remote Player Matches
**As a** player
**I want** to play against someone on a different computer
**So that** I can compete with remote friends

**Acceptance Criteria (EARS):**
- **GIVEN** I want to play remotely
- **WHEN** I join a remote match
- **THEN** WebSocket connection is established securely (WSS)
- **AND** game state is synchronized between players
- **AND** input lag is minimized (<50ms target)
- **AND** paddle movements are smooth for both players
- **AND** ball position is consistent across clients
- **AND** match results are recorded accurately

### US-017: Network Issue Handling
**As a** remote player
**I want** graceful handling of network issues
**So that** temporary problems don't ruin my game

**Acceptance Criteria (EARS):**
- **GIVEN** I am in a remote match
- **WHEN** network issues occur
- **THEN** disconnections are detected quickly
- **AND** game pauses automatically on disconnect
- **AND** reconnection is attempted automatically
- **AND** game state is restored upon reconnection
- **AND** lag compensation keeps gameplay smooth
- **AND** persistent connection issues trigger appropriate fallbacks

## Epic 7: Security & Data Protection

### US-018: Password Security
**As a** user
**I want** my password to be stored securely
**So that** my account is protected

**Acceptance Criteria (EARS):**
- **GIVEN** I create or update my password
- **WHEN** it is stored in the database
- **THEN** it is hashed using bcrypt with ≥12 salt rounds
- **AND** the plain text password is never stored
- **AND** password strength requirements are enforced
- **AND** old passwords cannot be reused
- **AND** password reset is secure and time-limited

### US-019: Input Validation & XSS Protection
**As a** user
**I want** protection from malicious input
**So that** the application is secure

**Acceptance Criteria (EARS):**
- **GIVEN** I submit any form or input
- **WHEN** the data is processed
- **THEN** all input is validated server-side
- **AND** XSS attempts are blocked and sanitized
- **AND** SQL injection is prevented
- **AND** malicious file uploads are rejected
- **AND** error messages don't reveal system information
- **AND** rate limiting prevents abuse

### US-020: HTTPS/WSS Enforcement
**As a** user
**I want** all communications to be encrypted
**So that** my data is protected in transit

**Acceptance Criteria (EARS):**
- **GIVEN** I access any part of the application
- **WHEN** data is transmitted
- **THEN** all HTTP connections use HTTPS
- **AND** all WebSocket connections use WSS
- **AND** security headers are properly set
- **AND** mixed content is prevented
- **AND** certificate validation is enforced

## Epic 8: Infrastructure & DevOps

### US-021: Single Command Deployment
**As a** developer
**I want** to start the entire application with one command
**So that** deployment is simple and consistent

**Acceptance Criteria (EARS):**
- **GIVEN** I have the project code
- **WHEN** I run the deployment command
- **THEN** all services start in Docker containers
- **AND** all dependencies are resolved automatically
- **AND** database is initialized with schema
- **AND** all services are healthy and accessible
- **AND** the application is ready for use
- **AND** logs are available for monitoring

### US-022: Rootless Container Support
**As a** developer in a campus cluster
**I want** the application to work in rootless environments
**So that** I can deploy in restricted environments

**Acceptance Criteria (EARS):**
- **GIVEN** I am in a rootless container environment
- **WHEN** I deploy the application
- **THEN** containers run without requiring root privileges
- **AND** runtime works in /goinfre or /sgoinfre
- **AND** no bind-mount volumes are used with non-root UIDs
- **AND** alternative strategies are documented
- **AND** all functionality remains available

### US-023: WAF & Security Hardening
**As a** system administrator
**I want** comprehensive security protection
**So that** the application is protected from attacks

**Acceptance Criteria (EARS):**
- **GIVEN** the application is deployed
- **WHEN** it receives traffic
- **THEN** ModSecurity with OWASP CRS is active
- **AND** common web attacks are blocked
- **AND** security headers are properly configured
- **AND** rate limiting is enforced
- **AND** suspicious activity is logged
- **AND** false positives are minimized

### US-024: Secrets Management
**As a** developer
**I want** secure secrets management
**So that** credentials are never exposed

**Acceptance Criteria (EARS):**
- **GIVEN** the application needs secrets
- **WHEN** services start
- **THEN** secrets are retrieved from HashiCorp Vault
- **AND** no secrets are stored in code or environment files
- **AND** .env files are ignored by git
- **AND** secrets are encrypted at rest
- **AND** access to secrets is logged and audited

### US-025: Logging & Monitoring
**As a** system administrator
**I want** comprehensive logging and monitoring
**So that** I can troubleshoot issues and monitor performance

**Acceptance Criteria (EARS):**
- **GIVEN** the application is running
- **WHEN** events occur
- **THEN** structured JSON logs are generated
- **AND** logs are collected by Logstash
- **AND** logs are indexed in Elasticsearch
- **AND** Kibana dashboards show key metrics
- **AND** log retention policies are enforced
- **AND** alerts are configured for critical issues

## Edge Cases & Error Scenarios

### US-026: Error Handling
**As a** user
**I want** clear error messages and graceful failures
**So that** I understand what went wrong and how to fix it

**Acceptance Criteria (EARS):**
- **GIVEN** an error occurs
- **WHEN** I encounter the error
- **THEN** I receive a user-friendly error message
- **AND** technical details are hidden from users
- **AND** errors are logged for debugging
- **AND** the application remains stable
- **AND** I can recover or retry the action
- **AND** no sensitive information is exposed

### US-027: Performance Under Load
**As a** user
**I want** consistent performance even with many players
**So that** my experience doesn't degrade

**Acceptance Criteria (EARS):**
- **GIVEN** multiple tournaments are running
- **WHEN** many players are active simultaneously
- **THEN** response times remain under 200ms
- **AND** WebSocket latency stays under 50ms
- **AND** game frame rate maintains 60 FPS
- **AND** database queries are optimized
- **AND** resource usage is monitored
- **AND** auto-scaling works if implemented
