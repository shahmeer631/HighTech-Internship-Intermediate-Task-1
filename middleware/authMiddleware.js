const userService = require('../services/userService');

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
  try {
    // Get token from Authorization header or cookies
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : req.cookies.authToken;

    if (!token) {
      return res.status(401).json({ 
        error: 'Access token required',
        message: 'Please log in to access this resource'
      });
    }

    // Validate token
    const decoded = await userService.validateToken(token);
    
    // Add user info to request
    req.user = decoded;
    req.token = token;
    
    next();
  } catch (error) {
    return res.status(401).json({ 
      error: 'Invalid token',
      message: error.message || 'Token is invalid or expired'
    });
  }
};

// Middleware to check if user is verified
const requireVerifiedEmail = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        message: 'Please log in to access this resource'
      });
    }

    // Get user details to check verification status
    const user = await userService.getUserById(req.user.userId);
    
    if (!user.emailVerified) {
      return res.status(403).json({ 
        error: 'Email not verified',
        message: 'Please verify your email address before accessing this resource'
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({ 
      error: 'Server error',
      message: 'Failed to verify user status'
    });
  }
};

// Middleware to check if user is admin (example)
const requireAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        message: 'Please log in to access this resource'
      });
    }

    // This is a placeholder - you would implement your own admin logic
    // For example, check if user has admin role in database
    const user = await userService.getUserById(req.user.userId);
    
    // Example admin check (modify according to your needs)
    if (user.email !== 'admin@example.com') {
      return res.status(403).json({ 
        error: 'Admin access required',
        message: 'You do not have permission to access this resource'
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({ 
      error: 'Server error',
      message: 'Failed to verify admin status'
    });
  }
};

// Middleware to check if user owns the resource
const requireOwnership = (resourceField = 'userId') => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ 
          error: 'Authentication required',
          message: 'Please log in to access this resource'
        });
      }

      const resourceUserId = req.params[resourceField] || req.body[resourceField];
      
      if (!resourceUserId) {
        return res.status(400).json({ 
          error: 'Resource identifier required',
          message: 'Resource user ID is required'
        });
      }

      if (req.user.userId !== parseInt(resourceUserId)) {
        return res.status(403).json({ 
          error: 'Access denied',
          message: 'You can only access your own resources'
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({ 
        error: 'Server error',
        message: 'Failed to verify resource ownership'
      });
    }
  };
};

// Optional authentication middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : req.cookies.authToken;

    if (token) {
      const decoded = await userService.validateToken(token);
      req.user = decoded;
      req.token = token;
    }
    
    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};

// Middleware to refresh token if it's about to expire
const refreshTokenIfNeeded = async (req, res, next) => {
  try {
    if (req.user && req.token) {
      const decoded = req.user;
      const now = Math.floor(Date.now() / 1000);
      const exp = decoded.exp;
      
      // If token expires in less than 1 hour, refresh it
      if (exp - now < 3600) {
        const user = await userService.getUserById(decoded.userId);
        
        if (user) {
          const newToken = jwt.sign(
            { 
              userId: user.id, 
              email: user.email,
              rememberMe: decoded.rememberMe 
            },
            process.env.JWT_SECRET || 'default-secret',
            { expiresIn: decoded.rememberMe ? '30d' : '24h' }
          );
          
          // Set new token in cookie
          res.cookie('authToken', newToken, {
            httpOnly: process.env.COOKIE_HTTP_ONLY === 'true',
            secure: process.env.COOKIE_SECURE === 'true',
            sameSite: process.env.COOKIE_SAME_SITE || 'strict',
            maxAge: decoded.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000
          });
          
          req.token = newToken;
          req.user = jwt.verify(newToken, process.env.JWT_SECRET || 'default-secret');
        }
      }
    }
    
    next();
  } catch (error) {
    // Continue without refreshing token
    next();
  }
};

module.exports = {
  authenticateToken,
  requireVerifiedEmail,
  requireAdmin,
  requireOwnership,
  optionalAuth,
  refreshTokenIfNeeded
};
