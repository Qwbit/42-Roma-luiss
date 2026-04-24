/**
 * Authentication Service - Password hashing and user authentication
 */

import bcrypt from 'bcrypt';
import { DatabaseService, User } from './database.js';
import { Logger } from '../utils/logger.js';
import { ValidationService } from '../utils/validation.js';

export interface RegisterData {
  email: string;
  password: string;
  display_name: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResult {
  success: boolean;
  user?: Omit<User, 'password_hash'>;
  error?: string;
}

export class AuthService {
  private db: DatabaseService;
  private logger: Logger;
  private validation: ValidationService;
  private readonly saltRounds = 12; // bcrypt salt rounds ≥12 as required

  constructor(database: DatabaseService) {
    this.db = database;
    this.logger = new Logger('AuthService');
    this.validation = new ValidationService();
  }

  async register(data: RegisterData): Promise<AuthResult> {
    try {
      // Validate input
      const validation = this.validation.validateRegistration(data);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.errors.join(', ')
        };
      }

      // Check if user already exists
      const existingUser = await this.db.getUserByEmail(data.email);
      if (existingUser) {
        return {
          success: false,
          error: 'User with this email already exists'
        };
      }

      // Hash password with bcrypt (≥12 salt rounds)
      const passwordHash = await bcrypt.hash(data.password, this.saltRounds);

      // Create user
      const user = await this.db.createUser({
        email: data.email.toLowerCase().trim(),
        password_hash: passwordHash,
        display_name: data.display_name.trim()
      });

      // Remove password hash from response
      const { password_hash, ...userWithoutPassword } = user;

      this.logger.info(`User registered successfully: ${user.email}`);

      return {
        success: true,
        user: userWithoutPassword
      };
    } catch (error) {
      this.logger.error('Registration error:', error);
      return {
        success: false,
        error: 'Registration failed. Please try again.'
      };
    }
  }

  async login(data: LoginData): Promise<AuthResult> {
    try {
      // Validate input
      const validation = this.validation.validateLogin(data);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.errors.join(', ')
        };
      }

      // Get user by email
      const user = await this.db.getUserByEmail(data.email.toLowerCase().trim());
      if (!user || !user.password_hash) {
        return {
          success: false,
          error: 'Invalid email or password'
        };
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(data.password, user.password_hash);
      if (!isValidPassword) {
        this.logger.warn(`Failed login attempt for: ${data.email}`);
        return {
          success: false,
          error: 'Invalid email or password'
        };
      }

      // Remove password hash from response
      const { password_hash, ...userWithoutPassword } = user;

      this.logger.info(`User logged in successfully: ${user.email}`);

      return {
        success: true,
        user: userWithoutPassword
      };
    } catch (error) {
      this.logger.error('Login error:', error);
      return {
        success: false,
        error: 'Login failed. Please try again.'
      };
    }
  }

  async getUserById(id: number): Promise<Omit<User, 'password_hash'> | null> {
    try {
      const user = await this.db.getUserById(id);
      if (!user) return null;

      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    } catch (error) {
      this.logger.error('Get user error:', error);
      return null;
    }
  }

  async updatePassword(userId: number, currentPassword: string, newPassword: string): Promise<AuthResult> {
    try {
      // Validate new password
      const validation = this.validation.validatePassword(newPassword);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.errors.join(', ')
        };
      }

      // Get current user
      const user = await this.db.getUserById(userId);
      if (!user || !user.password_hash) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isValidPassword) {
        return {
          success: false,
          error: 'Current password is incorrect'
        };
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, this.saltRounds);

      // Update password
      const updatedUser = await this.db.updateUser(userId, {
        password_hash: newPasswordHash
      });

      if (!updatedUser) {
        return {
          success: false,
          error: 'Failed to update password'
        };
      }

      this.logger.info(`Password updated for user: ${user.email}`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Update password error:', error);
      return {
        success: false,
        error: 'Failed to update password. Please try again.'
      };
    }
  }

  async deleteAccount(userId: number, password: string): Promise<AuthResult> {
    try {
      // Get current user
      const user = await this.db.getUserById(userId);
      if (!user || !user.password_hash) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      // Verify password before deletion
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return {
          success: false,
          error: 'Incorrect password'
        };
      }

      // Soft delete user (set is_active = false)
      const result = await this.db.deleteUser(userId);
      if (!result) {
        return {
          success: false,
          error: 'Failed to delete account'
        };
      }

      this.logger.info(`Account deleted for user: ${user.email}`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Delete account error:', error);
      return {
        success: false,
        error: 'Failed to delete account. Please try again.'
      };
    }
  }

  async deactivateUser(userId: number): Promise<boolean> {
    try {
      const result = await this.db.deleteUser(userId);
      if (result) {
        this.logger.info(`User deactivated: ${userId}`);
      }
      return result;
    } catch (error) {
      this.logger.error('Deactivate user error:', error);
      return false;
    }
  }

  async getAllUsers(page: number = 1, limit: number = 20): Promise<{
    success: boolean;
    users?: Omit<User, 'password_hash'>[];
    total?: number;
    page?: number;
    totalPages?: number;
    error?: string;
  }> {
    try {
      const offset = (page - 1) * limit;
      const users = await this.db.getAllUsers(limit, offset);
      const total = await this.db.getUserCount();
      const totalPages = Math.ceil(total / limit);

      // Remove password hashes from all users
      const safeUsers = users.map(user => {
        const { password_hash, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });

      return {
        success: true,
        users: safeUsers,
        total,
        page,
        totalPages
      };
    } catch (error) {
      this.logger.error('Get all users error:', error);
      return {
        success: false,
        error: 'Failed to fetch users'
      };
    }
  }

  async deleteUserByIdentifier(identifier: string): Promise<AuthResult> {
    try {
      let user: User | null = null;

      // Try to find user by ID first (if identifier is numeric)
      if (/^\d+$/.test(identifier)) {
        user = await this.db.getUserById(parseInt(identifier));
      }

      // If not found by ID, try by display name
      if (!user) {
        user = await this.db.getUserByDisplayName(identifier);
      }

      // If still not found, try by email
      if (!user) {
        user = await this.db.getUserByEmail(identifier);
      }

      if (!user) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      const result = await this.db.deleteUser(user.id);
      if (!result) {
        return {
          success: false,
          error: 'Failed to delete user'
        };
      }

      this.logger.info(`User soft deleted by admin: ${user.email} (ID: ${user.id})`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Delete user by identifier error:', error);
      return {
        success: false,
        error: 'Failed to delete user'
      };
    }
  }

  async reactivateUserByIdentifier(identifier: string): Promise<AuthResult> {
    try {
      // Find user by ID, email, or display_name (including inactive users)
      let userId: number | null = null;
      let userEmail: string | null = null;

      if (/^\d+$/.test(identifier)) {
        // Identifier is numeric, treat as ID
        const result = await this.db.query(
          'SELECT id, email FROM users WHERE id = $1',
          [parseInt(identifier)]
        );
        if (result.rows.length > 0) {
          userId = result.rows[0].id;
          userEmail = result.rows[0].email;
        }
      } else {
        // Try by email or display_name
        const result = await this.db.query(
          'SELECT id, email FROM users WHERE email = $1 OR display_name = $2 LIMIT 1',
          [identifier, identifier]
        );
        if (result.rows.length > 0) {
          userId = result.rows[0].id;
          userEmail = result.rows[0].email;
        }
      }

      if (!userId) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      const result = await this.db.reactivateUser(userId);
      if (!result) {
        return {
          success: false,
          error: 'Failed to reactivate user'
        };
      }

      this.logger.info(`User reactivated by admin: ${userEmail} (ID: ${userId})`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Reactivate user by identifier error:', error);
      return {
        success: false,
        error: 'Failed to reactivate user'
      };
    }
  }

  async hardDeleteUserByIdentifier(identifier: string): Promise<AuthResult> {
    try {
      let user: User | null = null;

      // Try to find user by ID first (if identifier is numeric)
      if (/^\d+$/.test(identifier)) {
        // For hard delete, we need to query without is_active filter
        const query = 'SELECT * FROM users WHERE id = $1';
        const result = await this.db.query<User>(query, [parseInt(identifier)]);
        user = result.rows[0] || null;
      }

      // If not found by ID, try by display name (including inactive users)
      if (!user) {
        const query = 'SELECT * FROM users WHERE display_name = $1';
        const result = await this.db.query<User>(query, [identifier]);
        user = result.rows[0] || null;
      }

      // If still not found, try by email (including inactive users)
      if (!user) {
        const query = 'SELECT * FROM users WHERE email = $1';
        const result = await this.db.query<User>(query, [identifier]);
        user = result.rows[0] || null;
      }

      if (!user) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      const result = await this.db.hardDeleteUser(user.id);
      if (!result) {
        return {
          success: false,
          error: 'Failed to permanently delete user'
        };
      }

      this.logger.warn(`User PERMANENTLY deleted by admin: ${user.email} (ID: ${user.id})`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Hard delete user by identifier error:', error);
      return {
        success: false,
        error: 'Failed to permanently delete user'
      };
    }
  }

  // Friendship management
  async createFriendRequest(requesterIdentifier: string, addresseeIdentifier: string): Promise<AuthResult> {
    try {
      // Find requester
      let requester = await this.findUserByIdentifier(requesterIdentifier);
      if (!requester) {
        return { success: false, error: 'Requester not found' };
      }

      // Find addressee
      let addressee = await this.findUserByIdentifier(addresseeIdentifier);
      if (!addressee) {
        return { success: false, error: 'Addressee not found' };
      }

      // Check if friendship already exists
      const existing = await this.db.getFriendship(requester.id, addressee.id);
      if (existing) {
        return { success: false, error: 'Friendship request already exists' };
      }

      // Create friendship
      const friendship = await this.db.createFriendship(requester.id, addressee.id);

      this.logger.info(`Friendship created: ${requester.display_name} → ${addressee.display_name}`);

      return { success: true };
    } catch (error) {
      this.logger.error('Create friendship error:', error);
      return { success: false, error: 'Failed to create friendship' };
    }
  }

  async updateFriendshipStatus(requesterIdentifier: string, addresseeIdentifier: string, status: string): Promise<AuthResult> {
    try {
      // Find users
      let requester = await this.findUserByIdentifier(requesterIdentifier);
      if (!requester) {
        return { success: false, error: 'Requester not found' };
      }

      let addressee = await this.findUserByIdentifier(addresseeIdentifier);
      if (!addressee) {
        return { success: false, error: 'Addressee not found' };
      }

      // Update friendship
      const friendship = await this.db.updateFriendshipStatus(requester.id, addressee.id, status);
      if (!friendship) {
        return { success: false, error: 'Friendship not found' };
      }

      this.logger.info(`Friendship updated: ${requester.display_name} → ${addressee.display_name} (${status})`);

      return { success: true };
    } catch (error) {
      this.logger.error('Update friendship error:', error);
      return { success: false, error: 'Failed to update friendship' };
    }
  }

  async getAllFriendships(page: number = 1, limit: number = 50): Promise<any> {
    try {
      const offset = (page - 1) * limit;
      const friendships = await this.db.getAllFriendships(limit, offset);
      const total = await this.db.getFriendshipCount();
      const totalPages = Math.ceil(total / limit);

      return {
        success: true,
        friendships,
        total,
        page,
        totalPages
      };
    } catch (error) {
      this.logger.error('Get all friendships error:', error);
      return {
        success: false,
        error: 'Failed to fetch friendships'
      };
    }
  }

  async deleteFriendship(requesterIdentifier: string, addresseeIdentifier: string): Promise<AuthResult> {
    try {
      // Find users
      let requester = await this.findUserByIdentifier(requesterIdentifier);
      if (!requester) {
        return { success: false, error: 'Requester not found' };
      }

      let addressee = await this.findUserByIdentifier(addresseeIdentifier);
      if (!addressee) {
        return { success: false, error: 'Addressee not found' };
      }

      // Delete friendship
      const result = await this.db.deleteFriendship(requester.id, addressee.id);
      if (!result) {
        return { success: false, error: 'Friendship not found' };
      }

      this.logger.info(`Friendship deleted: ${requester.display_name} → ${addressee.display_name}`);

      return { success: true };
    } catch (error) {
      this.logger.error('Delete friendship error:', error);
      return { success: false, error: 'Failed to delete friendship' };
    }
  }

  private async findUserByIdentifier(identifier: string): Promise<User | null> {
    // Try by ID
    if (/^\d+$/.test(identifier)) {
      const user = await this.db.getUserById(parseInt(identifier));
      if (user) return user;
    }

    // Try by display name
    let user = await this.db.getUserByDisplayName(identifier);
    if (user) return user;

    // Try by email
    user = await this.db.getUserByEmail(identifier);
    return user;
  }

  async searchUsers(searchTerm: string, currentUserId: number): Promise<{
    success: boolean;
    users?: any[];
    error?: string;
  }> {
    try {
      if (!searchTerm || searchTerm.trim().length < 2) {
        return {
          success: false,
          error: 'Search term must be at least 2 characters'
        };
      }

      const users = await this.db.searchUsersByDisplayName(searchTerm.trim());

      // Filter out current user
      const filteredUsers = users
        .filter(user => user.id !== currentUserId)
        .map(user => ({
          id: user.id,
          displayName: user.display_name,
          avatarUrl: user.avatar_url || '/default-avatar.svg',
          isOnline: user.is_online || false
        }));

      return {
        success: true,
        users: filteredUsers
      };
    } catch (error) {
      this.logger.error('Search users error:', error);
      return {
        success: false,
        error: 'Failed to search users'
      };
    }
  }

  async sendFriendRequest(requesterId: number, addresseeDisplayName: string): Promise<AuthResult> {
    try {
      // Find addressee by display name
      const addressee = await this.db.getUserByDisplayName(addresseeDisplayName);
      if (!addressee) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      // Check if trying to add self
      if (requesterId === addressee.id) {
        return {
          success: false,
          error: 'Cannot add yourself as a friend'
        };
      }

      // Check if friendship already exists (in either direction)
      const existing1 = await this.db.getFriendship(requesterId, addressee.id);
      const existing2 = await this.db.getFriendship(addressee.id, requesterId);

      if (existing1 || existing2) {
        return {
          success: false,
          error: 'Friend request already exists or you are already friends'
        };
      }

      // Create friend request
      await this.db.createFriendship(requesterId, addressee.id);

      this.logger.info(`Friend request sent: ${requesterId} → ${addressee.id}`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Send friend request error:', error);
      return {
        success: false,
        error: 'Failed to send friend request'
      };
    }
  }

  async getPendingRequests(userId: number): Promise<{
    success: boolean;
    requests?: any[];
    error?: string;
  }> {
    try {
      const requests = await this.db.getPendingFriendRequests(userId);

      const formattedRequests = requests.map(req => ({
        id: req.id,
        requesterId: req.requester_id,
        requesterName: req.requester_name,
        requesterAvatar: req.requester_avatar || '/default-avatar.svg',
        requesterOnline: req.requester_online || false,
        createdAt: req.created_at
      }));

      return {
        success: true,
        requests: formattedRequests
      };
    } catch (error) {
      this.logger.error('Get pending requests error:', error);
      return {
        success: false,
        error: 'Failed to get pending requests'
      };
    }
  }

  async respondToFriendRequest(addresseeId: number, requesterId: number, accept: boolean): Promise<AuthResult> {
    try {
      let result: boolean;

      if (accept) {
        result = await this.db.acceptFriendRequest(requesterId, addresseeId);
      } else {
        result = await this.db.declineFriendRequest(requesterId, addresseeId);
      }

      if (!result) {
        return {
          success: false,
          error: 'Friend request not found or already processed'
        };
      }

      this.logger.info(`Friend request ${accept ? 'accepted' : 'declined'}: ${requesterId} → ${addresseeId}`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Respond to friend request error:', error);
      return {
        success: false,
        error: 'Failed to respond to friend request'
      };
    }
  }

  // Tournament management
  async createTournament(name: string, maxParticipants: number, createdBy?: number): Promise<{
    success: boolean;
    tournament?: any;
    error?: string;
  }> {
    try {
      const tournament = await this.db.createTournament({
        name,
        max_participants: maxParticipants,
        created_by: createdBy
      });

      this.logger.info(`Tournament created: ${tournament.name} (ID: ${tournament.id})`);

      return {
        success: true,
        tournament
      };
    } catch (error) {
      this.logger.error('Create tournament error:', error);
      return {
        success: false,
        error: 'Failed to create tournament'
      };
    }
  }

  async getCurrentTournament(): Promise<{
    success: boolean;
    tournament?: any;
    participants?: any[];
    matches?: any[];
    error?: string;
  }> {
    try {
      const tournament = await this.db.getCurrentTournament();

      if (!tournament) {
        return {
          success: true,
          tournament: null,
          participants: [],
          matches: []
        };
      }

      const participants = await this.db.getTournamentParticipants(tournament.id);
      const matches = await this.db.getTournamentMatches(tournament.id);

      return {
        success: true,
        tournament,
        participants,
        matches
      };
    } catch (error) {
      this.logger.error('Get current tournament error:', error);
      return {
        success: false,
        error: 'Failed to get tournament'
      };
    }
  }

  async getAllTournaments(limit: number = 20, offset: number = 0): Promise<{
    success: boolean;
    tournaments?: any[];
    error?: string;
  }> {
    try {
      const tournaments = await this.db.getAllTournaments(limit, offset);

      // For each tournament, get participants, matches, and creator name
      const tournamentsWithDetails = await Promise.all(
        tournaments.map(async (tournament) => {
          const participants = await this.db.getTournamentParticipants(tournament.id);
          const matches = await this.db.getTournamentMatches(tournament.id);

          // Get creator name
          let creatorName = 'Unknown';
          if (tournament.created_by) {
            const creator = await this.db.getUserById(tournament.created_by);
            if (creator) {
              creatorName = creator.display_name;
            }
          } else {
            creatorName = 'Admin';
          }

          return {
            ...tournament,
            creator_name: creatorName,
            participants,
            matches
          };
        })
      );

      return {
        success: true,
        tournaments: tournamentsWithDetails
      };
    } catch (error) {
      this.logger.error('Get all tournaments error:', error);
      return {
        success: false,
        error: 'Failed to get tournaments'
      };
    }
  }

  async joinTournament(userId: number): Promise<AuthResult> {
    try {
      // Get user to use their display_name as alias
      const user = await this.db.getUserById(userId);
      if (!user) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      const alias = user.display_name;

      // Validate alias (should always be valid since it's from user table)
      if (!/^[A-Za-z0-9_//-]{2,30}$/.test(alias)) {
        return {
          success: false,
          error: 'Invalid display name format. Please update your profile.'
        };
      }

      // Get current tournament
      const tournament = await this.db.getCurrentTournament();
      if (!tournament) {
        return {
          success: false,
          error: 'No active tournament available'
        };
      }

      if (tournament.status !== 'open') {
        return {
          success: false,
          error: 'Tournament is not accepting new participants'
        };
      }

      // Check if user is already in tournament
      const existingParticipant = await this.db.getParticipantByUserId(tournament.id, userId);
      if (existingParticipant) {
        return {
          success: false,
          error: 'You are already in this tournament'
        };
      }

      // Check if alias is already taken by another user
      const existingAlias = await this.db.getParticipantByAlias(tournament.id, alias);
      if (existingAlias) {
        return {
          success: false,
          error: 'Alias already taken in this tournament'
        };
      }

      // Check if user is already in tournament
      if (userId) {
        const isAlreadyIn = await this.db.isUserInTournament(tournament.id, userId);
        if (isAlreadyIn) {
          return {
            success: false,
            error: 'You are already in this tournament'
          };
        }
      }

      // Check participant limit
      const participants = await this.db.getTournamentParticipants(tournament.id);
      if (participants.length >= tournament.max_participants) {
        return {
          success: false,
          error: 'Tournament is full'
        };
      }

      // Join tournament
      await this.db.joinTournament(tournament.id, userId || null, alias);

      this.logger.info(`User joined tournament: ${alias} (Tournament ID: ${tournament.id})`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Join tournament error:', error);
      return {
        success: false,
        error: 'Failed to join tournament'
      };
    }
  }

  async startTournament(tournamentId: number): Promise<AuthResult> {
    try {
      const tournament = await this.db.getTournamentById(tournamentId);
      if (!tournament) {
        return {
          success: false,
          error: 'Tournament not found'
        };
      }

      if (tournament.status !== 'open') {
        return {
          success: false,
          error: 'Tournament cannot be started'
        };
      }

      const participants = await this.db.getTournamentParticipants(tournamentId);
      if (participants.length < 2) {
        return {
          success: false,
          error: 'Need at least 2 participants to start tournament'
        };
      }

      // Generate bracket (single elimination)
      await this.generateBracket(tournamentId, participants);

      // Update tournament status
      await this.db.updateTournamentStatus(tournamentId, 'in_progress');

      this.logger.info(`Tournament started: ${tournament.name} (ID: ${tournamentId})`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Start tournament error:', error);
      return {
        success: false,
        error: 'Failed to start tournament'
      };
    }
  }

  private async generateBracket(tournamentId: number, participants: any[]): Promise<void> {
    // Shuffle participants for random seeding
    const shuffled = [...participants].sort(() => Math.random() - 0.5);

    // Create first round matches
    const roundNumber = 1;
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 < shuffled.length) {
        await this.db.createMatch({
          tournament_id: tournamentId,
          player1_id: shuffled[i].user_id,
          player2_id: shuffled[i + 1].user_id,
          player1_alias: shuffled[i].alias,
          player2_alias: shuffled[i + 1].alias,
          round_number: roundNumber,
          match_number: Math.floor(i / 2) + 1
        });
      }
    }
  }

  async getNextMatch(tournamentId: number): Promise<{
    success: boolean;
    match?: any;
    error?: string;
  }> {
    try {
      const match = await this.db.getNextPendingMatch(tournamentId);

      return {
        success: true,
        match
      };
    } catch (error) {
      this.logger.error('Get next match error:', error);
      return {
        success: false,
        error: 'Failed to get next match'
      };
    }
  }

  async recordMatchResult(matchId: number, winnerId: number | null, winnerAlias: string, player1Score: number, player2Score: number): Promise<AuthResult> {
    try {
      await this.db.updateMatchResult(matchId, {
        player1_score: player1Score,
        player2_score: player2Score,
        winner_id: winnerId,
        winner_alias: winnerAlias,
        status: 'completed'
      });

      this.logger.info(`Match result recorded: Match ${matchId}, Winner: ${winnerAlias}`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Record match result error:', error);
      return {
        success: false,
        error: 'Failed to record match result'
      };
    }
  }

  async leaveTournament(tournamentId: number, userId: number): Promise<AuthResult> {
    try {
      const tournament = await this.db.getTournamentById(tournamentId);
      if (!tournament) {
        return {
          success: false,
          error: 'Tournament not found'
        };
      }

      if (tournament.status !== 'open') {
        return {
          success: false,
          error: 'Cannot leave tournament that has already started'
        };
      }

      // Get participant by user_id
      const participant = await this.db.getParticipantByUserId(tournamentId, userId);
      if (!participant) {
        return {
          success: false,
          error: 'You are not in this tournament'
        };
      }

      const result = await this.db.leaveTournamentByUserId(tournamentId, userId);
      if (!result) {
        return {
          success: false,
          error: 'Failed to leave tournament'
        };
      }

      this.logger.info(`User ${userId} left tournament (Tournament ID: ${tournamentId})`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Leave tournament error:', error);
      return {
        success: false,
        error: 'Failed to leave tournament'
      };
    }
  }

  async deleteTournament(tournamentId: number, userId?: number, isAdmin: boolean = false): Promise<AuthResult> {
    try {
      const tournament = await this.db.getTournamentById(tournamentId);
      if (!tournament) {
        return {
          success: false,
          error: 'Tournament not found'
        };
      }

      // Check permissions
      if (!isAdmin) {
        // User must be authenticated
        if (!userId) {
          return {
            success: false,
            error: 'Authentication required'
          };
        }

        // User can only delete if they created it and it's still open
        if (tournament.status !== 'open') {
          return {
            success: false,
            error: 'Cannot delete tournament that has already started'
          };
        }

        if (tournament.created_by !== userId) {
          this.logger.warn(`Delete denied: Tournament ${tournamentId} created_by=${tournament.created_by}, userId=${userId}`);
          return {
            success: false,
            error: 'You can only delete tournaments you created'
          };
        }

        this.logger.info(`Delete allowed: Tournament ${tournamentId} created_by=${tournament.created_by}, userId=${userId}`);
      }
      // Admin can delete any tournament at any status

      const result = await this.db.deleteTournament(tournamentId);
      if (!result) {
        return {
          success: false,
          error: 'Failed to delete tournament'
        };
      }

      this.logger.info(`Tournament deleted: ${tournament.name} (ID: ${tournamentId}) by ${isAdmin ? 'admin' : `user ${userId}`}`);

      return {
        success: true
      };
    } catch (error) {
      this.logger.error('Delete tournament error:', error);
      return {
        success: false,
        error: 'Failed to delete tournament'
      };
    }
  }


}
