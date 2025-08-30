const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    try {
      this.transporter = nodemailer.createTransporter({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
    } catch (error) {
      console.error('Failed to initialize email transporter:', error);
    }
  }

  async sendVerificationEmail(email, fullName, verificationToken) {
    if (!this.transporter) {
      throw new Error('Email service not configured');
    }

    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'noreply@yourapp.com',
      to: email,
      subject: 'Verify Your Email Address',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; text-align: center;">
            <h1 style="color: #333; margin: 0;">Welcome to Our App!</h1>
          </div>
          
          <div style="padding: 20px; background-color: white;">
            <h2 style="color: #333;">Hello ${fullName},</h2>
            
            <p style="color: #666; line-height: 1.6;">
              Thank you for registering with us! To complete your registration, 
              please verify your email address by clicking the button below:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationUrl}" 
                 style="background-color: #007bff; color: white; padding: 12px 30px; 
                        text-decoration: none; border-radius: 5px; display: inline-block;">
                Verify Email Address
              </a>
            </div>
            
            <p style="color: #666; line-height: 1.6;">
              If the button doesn't work, you can copy and paste this link into your browser:
            </p>
            
            <p style="color: #007bff; word-break: break-all;">
              ${verificationUrl}
            </p>
            
            <p style="color: #666; line-height: 1.6;">
              This verification link will expire in 24 hours. If you didn't create an account, 
              you can safely ignore this email.
            </p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              This is an automated email. Please do not reply to this message.
            </p>
          </div>
        </div>
      `,
      text: `
        Welcome to Our App!
        
        Hello ${fullName},
        
        Thank you for registering with us! To complete your registration, 
        please verify your email address by visiting this link:
        
        ${verificationUrl}
        
        This verification link will expire in 24 hours. If you didn't create an account, 
        you can safely ignore this email.
        
        Best regards,
        The App Team
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Verification email sent:', info.messageId);
      return true;
    } catch (error) {
      console.error('Error sending verification email:', error);
      throw error;
    }
  }

  async sendPasswordResetEmail(email, fullName, resetToken) {
    if (!this.transporter) {
      throw new Error('Email service not configured');
    }

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'noreply@yourapp.com',
      to: email,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; text-align: center;">
            <h1 style="color: #333; margin: 0;">Password Reset Request</h1>
          </div>
          
          <div style="padding: 20px; background-color: white;">
            <h2 style="color: #333;">Hello ${fullName},</h2>
            
            <p style="color: #666; line-height: 1.6;">
              We received a request to reset your password. If you didn't make this request, 
              you can safely ignore this email.
            </p>
            
            <p style="color: #666; line-height: 1.6;">
              To reset your password, click the button below:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background-color: #dc3545; color: white; padding: 12px 30px; 
                        text-decoration: none; border-radius: 5px; display: inline-block;">
                Reset Password
              </a>
            </div>
            
            <p style="color: #666; line-height: 1.6;">
              If the button doesn't work, you can copy and paste this link into your browser:
            </p>
            
            <p style="color: #007bff; word-break: break-all;">
              ${resetUrl}
            </p>
            
            <p style="color: #666; line-height: 1.6;">
              This reset link will expire in 1 hour. For security reasons, 
              please don't share this link with anyone.
            </p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              This is an automated email. Please do not reply to this message.
            </p>
          </div>
        </div>
      `,
      text: `
        Password Reset Request
        
        Hello ${fullName},
        
        We received a request to reset your password. If you didn't make this request, 
        you can safely ignore this email.
        
        To reset your password, visit this link:
        
        ${resetUrl}
        
        This reset link will expire in 1 hour. For security reasons, 
        please don't share this link with anyone.
        
        Best regards,
        The App Team
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Password reset email sent:', info.messageId);
      return true;
    } catch (error) {
      console.error('Error sending password reset email:', error);
      throw error;
    }
  }

  async testConnection() {
    if (!this.transporter) {
      return false;
    }

    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error('Email connection test failed:', error);
      return false;
    }
  }
}

module.exports = new EmailService();
