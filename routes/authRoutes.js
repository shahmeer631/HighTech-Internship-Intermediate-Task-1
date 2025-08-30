const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { authenticateToken, requireVerifiedEmail } = require('../middleware/authMiddleware');
const {
  registerValidation,
  loginValidation,
  passwordResetRequestValidation,
  passwordResetValidation,
  changePasswordValidation,
  emailVerificationValidation,
  handleValidationErrors,
  sanitizeInput,
  sensitiveEndpointLimiter
} = require('../middleware/validationMiddleware');

const router = express.Router();

// Rate limiting for sensitive endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many authentication attempts from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Registration endpoint
router.post('/register',
  sanitizeInput,
  registerValidation,
  handleValidationErrors,
  authLimiter,
  authController.register
);

// Login endpoint
router.post('/login',
  sanitizeInput,
  loginValidation,
  handleValidationErrors,
  authLimiter,
  authController.login
);

// Logout endpoint
router.post('/logout',
  authenticateToken,
  authController.logout
);

// Email verification endpoint
router.post('/verify-email',
  emailVerificationValidation,
  handleValidationErrors,
  authController.verifyEmail
);

// Get user profile (authenticated)
router.get('/profile',
  authenticateToken,
  requireVerifiedEmail,
  authController.getProfile
);

// Update user profile (authenticated)
router.put('/profile',
  authenticateToken,
  requireVerifiedEmail,
  sanitizeInput,
  authController.updateProfile
);

// Request password reset
router.post('/forgot-password',
  sanitizeInput,
  passwordResetRequestValidation,
  handleValidationErrors,
  authLimiter,
  authController.requestPasswordReset
);

// Reset password with token
router.post('/reset-password',
  passwordResetValidation,
  handleValidationErrors,
  authLimiter,
  authController.resetPassword
);

// Change password (authenticated user)
router.post('/change-password',
  authenticateToken,
  requireVerifiedEmail,
  changePasswordValidation,
  handleValidationErrors,
  authController.changePassword
);

// Refresh token
router.post('/refresh-token',
  authenticateToken,
  authController.refreshToken
);

// Health check for authentication system
router.get('/health',
  authController.healthCheck
);

// Resend verification email (if needed)
router.post('/resend-verification',
  sanitizeInput,
  authLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({
          success: false,
          error: 'Email is required'
        });
      }

      // Check if user exists and needs verification
      const { databaseService } = require('../services/databaseService');
      const user = await databaseService.get(
        'SELECT id, full_name, email_verified FROM users WHERE email = ?',
        [email]
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      if (user.email_verified) {
        return res.status(400).json({
          success: false,
          error: 'Email is already verified'
        });
      }

      // Generate new verification token
      const crypto = require('crypto');
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      // Update user with new verification token
      await databaseService.run(
        'UPDATE users SET verification_token = ?, verification_expires = ? WHERE id = ?',
        [verificationToken, verificationExpires.toISOString(), user.id]
      );

      // Send new verification email
      const emailService = require('../services/emailService');
      await emailService.sendVerificationEmail(user.email, user.full_name, verificationToken);

      res.json({
        success: true,
        message: 'Verification email sent successfully'
      });
    } catch (error) {
      console.error('Resend verification error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to resend verification email'
      });
    }
  }
);

// Check if user is authenticated (for frontend use)
router.get('/check-auth',
  authenticateToken,
  (req, res) => {
    res.json({
      success: true,
      authenticated: true,
      user: {
        userId: req.user.userId,
        email: req.user.email
      }
    });
  }
);

// Get user by ID (admin only - example)
router.get('/user/:userId',
  authenticateToken,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const userService = require('../services/userService');
      const user = await userService.getUserById(userId);
      
      res.json({
        success: true,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt
        }
      });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
  }
);

// Delete user account (authenticated user)
router.delete('/account',
  authenticateToken,
  requireVerifiedEmail,
  async (req, res) => {
    try {
      const { user } = req;
      const { password } = req.body;
      
      if (!password) {
        return res.status(400).json({
          success: false,
          error: 'Password is required to delete account'
        });
      }

      // Verify password before deletion
      const userService = require('../services/userService');
      const currentUser = await userService.getUserById(user.userId);
      
      const bcrypt = require('bcryptjs');
      const isPasswordValid = await bcrypt.compare(password, currentUser.passwordHash);
      
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Invalid password'
        });
      }

      // Delete user account
      const { databaseService } = require('../services/databaseService');
      await databaseService.run('DELETE FROM users WHERE id = ?', [user.userId]);

      // Clear auth cookie
      res.clearCookie('authToken', {
        httpOnly: process.env.COOKIE_HTTP_ONLY === 'true',
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'strict'
      });

      res.json({
        success: true,
        message: 'Account deleted successfully'
      });
    } catch (error) {
      console.error('Delete account error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete account'
      });
    }
  }
);

module.exports = router;
