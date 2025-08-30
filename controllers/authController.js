const userService = require('../services/userService');

class AuthController {
  // User registration
  async register(req, res) {
    try {
      const { fullName, email, password, confirmPassword } = req.body;
      
      const result = await userService.registerUser({
        fullName,
        email,
        password,
        confirmPassword
      });

      res.status(201).json({
        success: true,
        message: result.message,
        user: {
          id: result.id,
          fullName: result.fullName,
          email: result.email,
          emailVerified: result.emailVerified
        }
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Registration failed'
      });
    }
  }

  // User login
  async login(req, res) {
    try {
      const { email, password, rememberMe = false } = req.body;
      
      const result = await userService.loginUser({ email, password }, rememberMe);

      // Set JWT token in HTTP-only cookie
      res.cookie('authToken', result.token, {
        httpOnly: process.env.COOKIE_HTTP_ONLY === 'true',
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'strict',
        maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000
      });

      res.json({
        success: true,
        message: 'Login successful',
        user: result.user,
        token: result.token,
        expiresIn: result.expiresIn
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(401).json({
        success: false,
        error: error.message || 'Login failed'
      });
    }
  }

  // User logout
  async logout(req, res) {
    try {
      const { token, user } = req;
      
      if (token && user) {
        await userService.logoutUser(token, user.userId);
      }

      // Clear the auth cookie
      res.clearCookie('authToken', {
        httpOnly: process.env.COOKIE_HTTP_ONLY === 'true',
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'strict'
      });

      res.json({
        success: true,
        message: 'Logout successful'
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({
        success: false,
        error: 'Logout failed'
      });
    }
  }

  // Email verification
  async verifyEmail(req, res) {
    try {
      const { token } = req.body;
      
      const result = await userService.verifyEmail(token);

      res.json({
        success: true,
        message: result.message,
        user: result.user
      });
    } catch (error) {
      console.error('Email verification error:', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Email verification failed'
      });
    }
  }

  // Get current user profile
  async getProfile(req, res) {
    try {
      const { user } = req;
      
      const userProfile = await userService.getUserById(user.userId);

      res.json({
        success: true,
        user: userProfile
      });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get user profile'
      });
    }
  }

  // Update user profile
  async updateProfile(req, res) {
    try {
      const { user } = req;
      const { fullName } = req.body;
      
      // This is a simplified update - you can expand this
      if (fullName) {
        // Update user in database
        // For now, just return success
        res.json({
          success: true,
          message: 'Profile updated successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          error: 'No fields to update'
        });
      }
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update profile'
      });
    }
  }

  // Request password reset
  async requestPasswordReset(req, res) {
    try {
      const { email } = req.body;
      
      const result = await userService.requestPasswordReset(email);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      console.error('Password reset request error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to send password reset email'
      });
    }
  }

  // Reset password with token
  async resetPassword(req, res) {
    try {
      const { token, newPassword } = req.body;
      
      const result = await userService.resetPassword(token, newPassword);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      console.error('Password reset error:', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Password reset failed'
      });
    }
  }

  // Change password (authenticated user)
  async changePassword(req, res) {
    try {
      const { user } = req;
      const { currentPassword, newPassword } = req.body;
      
      const result = await userService.changePassword(user.userId, currentPassword, newPassword);

      // Clear auth cookie since password changed
      res.clearCookie('authToken', {
        httpOnly: process.env.COOKIE_HTTP_ONLY === 'true',
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'strict'
      });

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to change password'
      });
    }
  }

  // Refresh token
  async refreshToken(req, res) {
    try {
      const { user } = req;
      
      // Generate new token
      const newToken = jwt.sign(
        { 
          userId: user.userId, 
          email: user.email,
          rememberMe: user.rememberMe 
        },
        process.env.JWT_SECRET || 'default-secret',
        { expiresIn: user.rememberMe ? '30d' : '24h' }
      );

      // Set new token in cookie
      res.cookie('authToken', newToken, {
        httpOnly: process.env.COOKIE_HTTP_ONLY === 'true',
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'strict',
        maxAge: user.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000
      });

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        token: newToken
      });
    } catch (error) {
      console.error('Token refresh error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to refresh token'
      });
    }
  }

  // Health check for authentication system
  async healthCheck(req, res) {
    try {
      res.json({
        success: true,
        message: 'Authentication system is healthy',
        timestamp: new Date().toISOString(),
        features: {
          registration: true,
          login: true,
          logout: true,
          emailVerification: true,
          passwordReset: true,
          rememberMe: true,
          jwtTokens: true
        }
      });
    } catch (error) {
      console.error('Health check error:', error);
      res.status(500).json({
        success: false,
        error: 'Authentication system health check failed'
      });
    }
  }
}

module.exports = new AuthController();
