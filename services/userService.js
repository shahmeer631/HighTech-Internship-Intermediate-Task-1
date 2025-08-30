const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { databaseService } = require('./databaseService');
const emailService = require('./emailService');

class UserService {
  constructor() {
    this.bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
  }

  async registerUser(userData) {
    const { fullName, email, password, confirmPassword } = userData;

    // Check if passwords match
    if (password !== confirmPassword) {
      throw new Error('Passwords do not match');
    }

    // Check if user already exists
    const existingUser = await databaseService.get(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, this.bcryptRounds);

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Insert user into database
    const result = await databaseService.run(
      `INSERT INTO users (full_name, email, password_hash, verification_token, verification_expires) 
       VALUES (?, ?, ?, ?, ?)`,
      [fullName, email, passwordHash, verificationToken, verificationExpires.toISOString()]
    );

    const userId = result.id;

    // Send verification email
    try {
      await emailService.sendVerificationEmail(email, fullName, verificationToken);
    } catch (error) {
      console.error('Failed to send verification email:', error);
      // Don't fail registration if email fails, but log it
    }

    return {
      id: userId,
      fullName,
      email,
      emailVerified: false,
      message: 'Registration successful. Please check your email to verify your account.'
    };
  }

  async verifyEmail(verificationToken) {
    // Find user with this verification token
    const user = await databaseService.get(
      'SELECT id, email, full_name, verification_expires FROM users WHERE verification_token = ?',
      [verificationToken]
    );

    if (!user) {
      throw new Error('Invalid verification token');
    }

    // Check if token has expired
    if (new Date(user.verification_expires) < new Date()) {
      throw new Error('Verification token has expired');
    }

    // Update user as verified
    await databaseService.run(
      'UPDATE users SET email_verified = TRUE, verification_token = NULL, verification_expires = NULL WHERE id = ?',
      [user.id]
    );

    return {
      message: 'Email verified successfully! You can now log in to your account.',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name
      }
    };
  }

  async loginUser(credentials, rememberMe = false) {
    const { email, password } = credentials;

    // Find user by email
    const user = await databaseService.get(
      'SELECT id, full_name, email, password_hash, email_verified FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check if email is verified
    if (!user.email_verified) {
      throw new Error('Please verify your email before logging in');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate JWT token
    const tokenExpiry = rememberMe 
      ? process.env.JWT_REMEMBER_ME_EXPIRES_IN || '30d'
      : process.env.JWT_EXPIRES_IN || '24h';

    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        rememberMe 
      },
      process.env.JWT_SECRET || 'default-secret',
      { expiresIn: tokenExpiry }
    );

    // If remember me is enabled, store session in database
    if (rememberMe) {
      const sessionExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
      await databaseService.run(
        'INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)',
        [user.id, token, sessionExpires.toISOString()]
      );
    }

    return {
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        emailVerified: user.email_verified
      },
      token,
      expiresIn: tokenExpiry
    };
  }

  async logoutUser(token, userId) {
    // Remove session from database if it exists
    await databaseService.run(
      'DELETE FROM sessions WHERE token = ?',
      [token]
    );

    return { message: 'Logged out successfully' };
  }

  async validateToken(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
      
      // Check if token exists in sessions table (for remember me tokens)
      if (decoded.rememberMe) {
        const session = await databaseService.get(
          'SELECT * FROM sessions WHERE token = ? AND expires_at > ?',
          [token, new Date().toISOString()]
        );

        if (!session) {
          throw new Error('Session expired or invalid');
        }
      }

      return decoded;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  async getUserById(userId) {
    const user = await databaseService.get(
      'SELECT id, full_name, email, email_verified, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      throw new Error('User not found');
    }

    return {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      emailVerified: user.email_verified,
      createdAt: user.created_at
    };
  }

  async requestPasswordReset(email) {
    // Find user by email
    const user = await databaseService.get(
      'SELECT id, full_name FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      // Don't reveal if user exists or not for security
      return { message: 'If an account with that email exists, a password reset link has been sent.' };
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store reset token
    await databaseService.run(
      'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
      [user.id, resetToken, resetExpires.toISOString()]
    );

    // Send reset email
    try {
      await emailService.sendPasswordResetEmail(email, user.full_name, resetToken);
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      throw new Error('Failed to send password reset email');
    }

    return { message: 'If an account with that email exists, a password reset link has been sent.' };
  }

  async resetPassword(resetToken, newPassword) {
    // Find valid reset token
    const resetRecord = await databaseService.get(
      'SELECT user_id, expires_at FROM password_reset_tokens WHERE token = ?',
      [resetToken]
    );

    if (!resetRecord) {
      throw new Error('Invalid reset token');
    }

    // Check if token has expired
    if (new Date(resetRecord.expires_at) < new Date()) {
      throw new Error('Reset token has expired');
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, this.bcryptRounds);

    // Update user password
    await databaseService.run(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [passwordHash, resetRecord.user_id]
    );

    // Remove used reset token
    await databaseService.run(
      'DELETE FROM password_reset_tokens WHERE token = ?',
      [resetToken]
    );

    return { message: 'Password reset successfully' };
  }

  async changePassword(userId, currentPassword, newPassword) {
    // Get current user
    const user = await databaseService.get(
      'SELECT password_hash FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isCurrentPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, this.bcryptRounds);

    // Update password
    await databaseService.run(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [passwordHash, userId]
    );

    // Remove all sessions for this user (force re-login)
    await databaseService.run(
      'DELETE FROM sessions WHERE user_id = ?',
      [userId]
    );

    return { message: 'Password changed successfully. Please log in again.' };
  }

  async cleanupExpiredTokens() {
    const now = new Date().toISOString();
    
    // Clean up expired verification tokens
    await databaseService.run(
      'UPDATE users SET verification_token = NULL, verification_expires = NULL WHERE verification_expires < ?',
      [now]
    );

    // Clean up expired password reset tokens
    await databaseService.run(
      'DELETE FROM password_reset_tokens WHERE expires_at < ?',
      [now]
    );

    // Clean up expired sessions
    await databaseService.run(
      'DELETE FROM sessions WHERE expires_at < ?',
      [now]
    );
  }
}

module.exports = new UserService();
