const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendOTP = async (email, otp) => {
  const mailOptions = {
    from: `"HOPE Placement Portal" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your Verification Code - HOPE Placement Portal',
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; background: linear-gradient(135deg, #0f0c29, #302b63, #24243e); border-radius: 16px; overflow: hidden;">
        <div style="padding: 40px 30px; text-align: center;">
          <h1 style="color: #a78bfa; margin: 0 0 8px 0; font-size: 24px; letter-spacing: 1px;">HOPE Placement</h1>
          <p style="color: #94a3b8; margin: 0 0 30px 0; font-size: 14px;">Email Verification</p>
          <div style="background: rgba(255,255,255,0.08); border-radius: 12px; padding: 30px; margin-bottom: 24px;">
            <p style="color: #e2e8f0; font-size: 14px; margin: 0 0 16px 0;">Your 4-digit verification code is:</p>
            <div style="font-size: 36px; font-weight: 700; letter-spacing: 12px; color: #a78bfa; background: rgba(167,139,250,0.1); border: 2px dashed #a78bfa; border-radius: 8px; padding: 16px; display: inline-block;">
              ${otp}
            </div>
            <p style="color: #94a3b8; font-size: 12px; margin: 16px 0 0 0;">This code expires in <strong style="color: #f59e0b;">10 minutes</strong></p>
          </div>
          <p style="color: #64748b; font-size: 12px; margin: 0;">If you didn't request this, please ignore this email.</p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`OTP sent to ${email}: ${otp}`);
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    throw new Error('Failed to send verification email');
  }
};

module.exports = { sendOTP };
