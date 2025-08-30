# 🔐 Modular User Authentication System

A comprehensive, production-ready authentication system built with Node.js, Express, and modern security practices. This system demonstrates modular architecture, input validation, secure password handling, and industry-standard security features.

## 🚀 Features

### Core Authentication
- **User Registration** with email verification
- **Secure Login** with JWT tokens
- **Logout** with session invalidation
- **Remember Me** functionality with extended sessions
- **Password Reset** via email

### Security Features
- **bcrypt** password hashing (12 rounds by default)
- **JWT** token-based authentication
- **Rate limiting** on sensitive endpoints
- **Input validation** and sanitization
- **SQL injection prevention** with prepared statements
- **CORS** configuration
- **Helmet** security headers
- **HTTP-only cookies** for token storage

### Architecture
- **Modular design** with separated concerns
- **Routes** → **Controllers** → **Services** → **Database**
- **Middleware** for authentication and validation
- **Environment-based configuration**
- **SQLite** database (easily swappable)

## 🛠 Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: SQLite3
- **Authentication**: JWT, bcryptjs
- **Validation**: express-validator
- **Email**: Nodemailer
- **Security**: Helmet, CORS, Rate Limiting
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)

## 📁 Project Structure

```
├── server.js                 # Main server file
├── package.json             # Dependencies and scripts
├── env.example             # Environment variables template
├── README.md               # This file
├── routes/
│   └── authRoutes.js       # Authentication route definitions
├── controllers/
│   └── authController.js   # Request/response handling
├── services/
│   ├── databaseService.js  # Database operations
│   ├── userService.js      # User business logic
│   └── emailService.js     # Email functionality
├── middleware/
│   ├── authMiddleware.js   # Authentication checks
│   └── validationMiddleware.js # Input validation
└── public/
    └── index.html          # Test interface
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd modular-auth-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   PORT=3000
   JWT_SECRET=your-super-secret-jwt-key
   EMAIL_HOST=smtp.gmail.com
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   ```

4. **Start the server**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Production mode
   npm start
   ```

5. **Access the application**
   - **API**: http://localhost:3000/api/auth
   - **Test Interface**: http://localhost:3000/public/index.html
   - **Health Check**: http://localhost:3000/api/health

## 📧 Email Configuration

### Gmail Setup
1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password
3. Use the App Password in your `.env` file

### Other Email Providers
Update the `EMAIL_HOST`, `EMAIL_PORT`, and other email settings in your `.env` file according to your provider's SMTP settings.

## 🔌 API Endpoints

### Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/api/auth/register` | User registration | ❌ |
| `POST` | `/api/auth/login` | User login | ❌ |
| `POST` | `/api/auth/logout` | User logout | ✅ |
| `POST` | `/api/auth/verify-email` | Email verification | ❌ |
| `GET` | `/api/auth/profile` | Get user profile | ✅ |
| `PUT` | `/api/auth/profile` | Update user profile | ✅ |

### Password Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/api/auth/forgot-password` | Request password reset | ❌ |
| `POST` | `/api/auth/reset-password` | Reset password with token | ❌ |
| `POST` | `/api/auth/change-password` | Change password | ✅ |

### Utility Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/auth/health` | System health check | ❌ |
| `POST` | `/api/auth/refresh-token` | Refresh JWT token | ✅ |
| `GET` | `/api/auth/check-auth` | Check authentication status | ✅ |

## 📝 API Request Examples

### User Registration
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123!",
    "confirmPassword": "SecurePass123!"
  }'
```

### User Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!",
    "rememberMe": true
  }'
```

### Get Profile (Authenticated)
```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🔒 Security Features

### Password Requirements
- Minimum 8 characters
- Maximum 128 characters
- Must contain:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
  - At least one special character

### Rate Limiting
- **Authentication endpoints**: 5 requests per 15 minutes per IP
- **General API**: 100 requests per 15 minutes per IP

### Token Security
- **JWT tokens** with configurable expiration
- **Remember Me**: 30-day tokens stored in database
- **Regular sessions**: 24-hour tokens
- **HTTP-only cookies** for secure storage

## 🧪 Testing

### Manual Testing
Use the included HTML interface at `http://localhost:3000/public/index.html` to test all endpoints.

### API Testing
Use tools like Postman, Insomnia, or curl to test the API endpoints directly.

### Sample Test Credentials
After registration, you can use these credentials for testing:
- **Email**: `test@example.com`
- **Password**: `TestPass123!`

## 🚀 Deployment

### Environment Variables
Ensure all required environment variables are set in production:
- `NODE_ENV=production`
- `JWT_SECRET` (strong, unique secret)
- `COOKIE_SECURE=true` (for HTTPS)
- `EMAIL_*` settings for email functionality

### Database
The system uses SQLite by default. For production, consider:
- PostgreSQL
- MySQL
- MongoDB
- Update `databaseService.js` accordingly

### Hosting Platforms
- **Render**: Easy deployment with automatic HTTPS
- **Railway**: Simple container deployment
- **Heroku**: Traditional Node.js hosting
- **DigitalOcean**: VPS deployment
- **AWS**: EC2 or Lambda deployment

## 🔧 Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `NODE_ENV` | `development` | Environment mode |
| `JWT_SECRET` | `default-secret` | JWT signing secret |
| `JWT_EXPIRES_IN` | `24h` | JWT expiration time |
| `JWT_REMEMBER_ME_EXPIRES_IN` | `30d` | Remember me expiration |
| `BCRYPT_ROUNDS` | `12` | Password hashing rounds |
| `DB_PATH` | `./database/auth.db` | Database file path |
| `EMAIL_HOST` | - | SMTP host |
| `EMAIL_PORT` | `587` | SMTP port |
| `EMAIL_USER` | - | SMTP username |
| `EMAIL_PASS` | - | SMTP password |
| `COOKIE_SECRET` | `default-secret` | Cookie signing secret |

## 🐛 Troubleshooting

### Common Issues

1. **Email not sending**
   - Check SMTP credentials in `.env`
   - Verify email provider settings
   - Check firewall/network restrictions

2. **Database errors**
   - Ensure write permissions in database directory
   - Check if SQLite is properly installed

3. **JWT token issues**
   - Verify `JWT_SECRET` is set
   - Check token expiration settings

4. **CORS errors**
   - Update CORS origins in `server.js`
   - Check frontend URL configuration

### Logs
Check console output for detailed error messages and debugging information.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Express.js team for the excellent framework
- bcryptjs for secure password hashing
- JWT for token-based authentication
- express-validator for input validation
- Nodemailer for email functionality

## 📞 Support

For questions, issues, or contributions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

---

**⚠️ Security Notice**: This is a demonstration system. For production use, ensure:
- Strong, unique secrets for JWT and cookies
- HTTPS in production
- Regular security updates
- Proper logging and monitoring
- Database backup strategies
"# HighTech-Internship-Intermediate-Task-1" 
