import nodemailer from 'nodemailer';

let cachedTransporter = null;

const createFreshTransporter = () => {
  if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD && process.env.EMAIL_USER !== 'demo@learnova.ai') {
    const port = Number(process.env.EMAIL_PORT) || 587;
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }
  return null;
};

const getTransporter = () => {
  if (!cachedTransporter) {
    cachedTransporter = createFreshTransporter();
  }
  return cachedTransporter;
};

export const sendEmail = async ({ to, subject, html }) => {
  const transporter = getTransporter();
  const fromAddress = process.env.EMAIL_FROM || (process.env.EMAIL_USER ? `"Learnova" <${process.env.EMAIL_USER}>` : '"Learnova" <no-reply@learnova.ai>');
  const mailOptions = {
    from: fromAddress,
    to,
    subject,
    html,
  };

  if (!transporter) {
    console.log(`[EMAIL SERVICE LOG] Mock sending email to: ${to} | Subject: ${subject}`);
    return true;
  }

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Email Sending Error (retrying once):', error.message);
    cachedTransporter = null;
    try {
      const retryTransporter = createFreshTransporter();
      if (!retryTransporter) return false;
      await retryTransporter.sendMail(mailOptions);
      cachedTransporter = retryTransporter;
      return true;
    } catch (retryError) {
      console.error('Email Retry Failed:', retryError.message);
      return false;
    }
  }
};

export const getWelcomeEmailTemplate = (name) => `
<div style="font-family: Arial, sans-serif; background-color: #f8fafc; color: #0f172a; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0;">
    <h2 style="color: #2563eb; margin: 0 0 12px 0;">Welcome to Learnova, ${name}</h2>
    <p style="font-size: 15px; line-height: 1.6; color: #475569;">
      Your account is verified and ready. Browse structured courses, track your progress, and use the built-in study tools anytime.
    </p>
    <p style="margin-top: 24px; color: #64748b; font-size: 13px;">The Learnova Team</p>
  </div>
</div>
`;

export const getPaymentReceiptEmailTemplate = (name, courseTitle, amount, orderId) => `
<div style="font-family: Arial, sans-serif; background-color: #f8fafc; color: #0f172a; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0;">
    <h2 style="color: #059669; margin: 0 0 12px 0;">Enrollment Confirmed</h2>
    <p style="color: #475569; font-size: 15px;">Hi ${name}, thank you for enrolling.</p>
    <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 18px 0; font-size: 14px; color: #334155;">
      <p style="margin: 4px 0;"><strong>Course:</strong> ${courseTitle}</p>
      <p style="margin: 4px 0;"><strong>Amount Paid:</strong> ₹${amount}</p>
      <p style="margin: 4px 0;"><strong>Order ID:</strong> ${orderId}</p>
      <p style="margin: 4px 0;"><strong>Status:</strong> Successful</p>
    </div>
    <p style="color: #475569; font-size: 14px;">You now have full access to all lessons, quizzes, and study tools.</p>
  </div>
</div>
`;

export const getVerificationEmailTemplate = (name, code) => `
<div style="font-family: Arial, sans-serif; background-color: #f8fafc; color: #0f172a; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0;">
    <h2 style="color: #0f172a; margin: 0 0 12px 0;">Verify your email address</h2>
    <p style="font-size: 15px; line-height: 1.6; color: #475569;">
      Hi ${name},<br/><br/>
      Use this 6-digit verification code to complete your Learnova sign up:
    </p>
    <div style="margin: 22px 0; padding: 16px; background-color: #f1f5f9; border-radius: 8px; text-align: center;">
      <span style="font-size: 30px; font-weight: bold; letter-spacing: 6px; color: #2563eb;">${code}</span>
    </div>
    <p style="font-size: 13px; color: #64748b;">
      This code expires in 5 minutes. If you did not request this, you can safely ignore this email.
    </p>
  </div>
</div>
`;

export const getPasswordResetEmailTemplate = (name, code) => `
<div style="font-family: Arial, sans-serif; background-color: #f8fafc; color: #0f172a; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0;">
    <h2 style="color: #0f172a; margin: 0 0 12px 0;">Reset your password</h2>
    <p style="font-size: 15px; line-height: 1.6; color: #475569;">
      Hi ${name},<br/><br/>
      Use the 6-digit code below to reset your Learnova password:
    </p>
    <div style="margin: 22px 0; padding: 16px; background-color: #f1f5f9; border-radius: 8px; text-align: center;">
      <span style="font-size: 30px; font-weight: bold; letter-spacing: 6px; color: #2563eb;">${code}</span>
    </div>
    <p style="font-size: 13px; color: #64748b;">
      This code expires in 5 minutes. Do not share this code with anyone.
    </p>
  </div>
</div>
`;

export const getPasswordResetConfirmationTemplate = (name) => `
<div style="font-family: Arial, sans-serif; background-color: #f8fafc; color: #0f172a; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0;">
    <h2 style="color: #059669; margin: 0 0 12px 0;">Password Updated</h2>
    <p style="font-size: 15px; line-height: 1.6; color: #475569;">
      Hi ${name},<br/><br/>
      Your Learnova password has been updated. You can now sign in with your new password.
    </p>
  </div>
</div>
`;
