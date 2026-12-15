import nodemailer from 'nodemailer';

let cachedTransporter = null;

const createFreshTransporter = () => {
  if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD && process.env.EMAIL_USER !== 'demo@learnova.ai') {
    const port = Number(process.env.EMAIL_PORT) || 587;
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 10000,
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

const sendViaWebhook = async ({ to, subject, html }) => {
  const url = process.env.EMAIL_WEBHOOK_URL?.trim();
  if (!url) return null;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to,
      subject,
      html,
      secret: process.env.EMAIL_WEBHOOK_SECRET?.trim() || '',
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Webhook HTTP ${res.status}: ${text.slice(0, 160)}`);
  }
  const rawText = await res.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error('Email webhook returned non-JSON response (verify Apps Script "Who has access" is set to Anyone).');
  }
  if (data.success === false || data.ok === false) {
    throw new Error(data.message || 'Email webhook rejected request');
  }
  return true;
};

export const logEmailStatus = () => {
  const mode = process.env.EMAIL_WEBHOOK_URL?.trim()
    ? 'HTTPS Webhook (Port 443)'
    : process.env.BREVO_API_KEY?.trim()
      ? 'Brevo HTTP API (Port 443)'
      : process.env.RESEND_API_KEY?.trim()
        ? 'Resend HTTP API (Port 443)'
        : process.env.EMAIL_USER && process.env.EMAIL_PASSWORD && process.env.EMAIL_USER !== 'demo@learnova.ai'
          ? `SMTP (${process.env.EMAIL_HOST || 'smtp.gmail.com'}:${process.env.EMAIL_PORT || 587})`
          : 'Mock Console Logger';
  console.log(`📧 Email Transport: ${mode}`);
};

const sendViaBrevo = async ({ to, subject, html }) => {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) return null;

  const senderEmail = process.env.EMAIL_USER || 'no-reply@learnova.ai';
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { name: 'Learnova', email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Brevo API ${res.status}: ${text.slice(0, 160)}`);
  }
  return true;
};

const sendViaResend = async ({ to, subject, html }) => {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;

  const from = process.env.EMAIL_FROM || 'Learnova <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Resend API ${res.status}: ${text.slice(0, 160)}`);
  }
  return true;
};

export const sendEmail = async ({ to, subject, html }) => {
  // 1. HTTPS-based delivery (works on Render Free Tier where SMTP ports 25/465/587 are blocked)
  try {
    if (process.env.EMAIL_WEBHOOK_URL?.trim()) {
      await sendViaWebhook({ to, subject, html });
      return true;
    }
    if (process.env.BREVO_API_KEY?.trim()) {
      await sendViaBrevo({ to, subject, html });
      return true;
    }
    if (process.env.RESEND_API_KEY?.trim()) {
      await sendViaResend({ to, subject, html });
      return true;
    }
  } catch (httpErr) {
    console.error('HTTPS Email Delivery Error:', httpErr.message);
    return false;
  }

  // 2. Fallback to SMTP (local dev or paid cloud plans)
  const transporter = getTransporter();
  const fromAddress =
    process.env.EMAIL_FROM ||
    (process.env.EMAIL_USER ? `"Learnova" <${process.env.EMAIL_USER}>` : '"Learnova" <no-reply@learnova.ai>');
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
    console.error('SMTP Email Sending Error (note: Render Free Tier blocks ports 25/465/587):', error.message);
    cachedTransporter = null;
    try {
      const retryTransporter = createFreshTransporter();
      if (!retryTransporter) return false;
      await retryTransporter.sendMail(mailOptions);
      cachedTransporter = retryTransporter;
      return true;
    } catch (retryError) {
      console.error('SMTP Retry Failed:', retryError.message);
      return false;
    }
  }
};

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const wrapEmailLayout = ({ preheader = '', accentColor = '#2563eb', bodyHtml }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f6f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;background-color:#ffffff;border:1px solid #e2e8f0;border-top:3px solid ${accentColor};border-radius:10px;overflow:hidden;">
          <tr>
            <td style="padding:24px 32px 18px 32px;border-bottom:1px solid #f1f5f9;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="width:28px;height:28px;background-color:#2563eb;border-radius:6px;text-align:center;vertical-align:middle;color:#ffffff;font-weight:700;font-size:15px;">
                    L
                  </td>
                  <td style="padding-left:10px;font-size:17px;font-weight:700;color:#0f172a;letter-spacing:-0.2px;">
                    Learnova
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 30px 32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">
              This is an automated security and account notification from Learnova. Please do not reply directly to this message.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const otpCodeBlock = (code) => `
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0;">
  <tr>
    <td align="center" style="background-color:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:18px 16px;">
      <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0f172a;line-height:1.2;">
        ${escapeHtml(code)}
      </div>
      <div style="margin-top:8px;font-size:12px;font-weight:500;color:#64748b;">
        Expires in 5 minutes
      </div>
    </td>
  </tr>
</table>
`;

export const getVerificationEmailTemplate = (name, code) =>
  wrapEmailLayout({
    preheader: `Your Learnova verification code is ${code}`,
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:700;color:#0f172a;letter-spacing:-0.2px;">
        Verify your email address
      </h1>
      <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
        Hi ${escapeHtml(name)},
      </p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
        Enter the 6-digit verification code below to finish creating your Learnova account:
      </p>
      ${otpCodeBlock(code)}
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
        For your security, never share this code with anyone. If you did not create a Learnova account, you can safely ignore this email.
      </p>
    `,
  });

export const getPasswordResetEmailTemplate = (name, code) =>
  wrapEmailLayout({
    preheader: `Your Learnova password reset code is ${code}`,
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:700;color:#0f172a;letter-spacing:-0.2px;">
        Reset your password
      </h1>
      <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
        Hi ${escapeHtml(name)},
      </p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
        We received a request to reset the password for your Learnova account. Use the 6-digit verification code below to continue:
      </p>
      ${otpCodeBlock(code)}
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
        If you didn't request a password reset, no action is needed and your current password will remain unchanged.
      </p>
    `,
  });

export const getPasswordResetConfirmationTemplate = (name) =>
  wrapEmailLayout({
    preheader: 'Your Learnova password has been updated.',
    accentColor: '#059669',
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:700;color:#0f172a;letter-spacing:-0.2px;">
        Password updated
      </h1>
      <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
        Hi ${escapeHtml(name)},
      </p>
      <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#475569;">
        Your Learnova account password was changed successfully. You can now sign in with your new password.
      </p>
      <div style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:12px 16px;font-size:13px;color:#065f46;">
        If you did not make this change, please reset your password immediately or contact your administrator.
      </div>
    `,
  });

export const getWelcomeEmailTemplate = (name) =>
  wrapEmailLayout({
    preheader: 'Welcome to Learnova — your account is verified.',
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:700;color:#0f172a;letter-spacing:-0.2px;">
        Welcome to Learnova, ${escapeHtml(name)}
      </h1>
      <p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#475569;">
        Your email has been verified and your student account is ready. You can now browse courses, track lesson progress, take module quizzes, and organize your study schedule.
      </p>
      <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;font-size:13px;line-height:1.6;color:#334155;">
        <strong style="color:#0f172a;">Getting started:</strong> Open the Course Catalog to enroll in a course, or visit Study Tools to generate practice quizzes and study plans.
      </div>
    `,
  });

export const getPaymentReceiptEmailTemplate = (name, courseTitle, amount, orderId) =>
  wrapEmailLayout({
    preheader: `Enrollment confirmed for ${courseTitle}`,
    accentColor: '#059669',
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:700;color:#0f172a;letter-spacing:-0.2px;">
        Enrollment confirmed
      </h1>
      <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#475569;">
        Hi ${escapeHtml(name)}, your payment was verified and you now have full access to your course.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;">
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;width:36%;">Course</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600;">${escapeHtml(courseTitle)}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;">Amount Paid</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600;">₹${escapeHtml(amount)}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;">Order ID</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#334155;font-family:'SFMono-Regular',Consolas,monospace;font-size:12px;">${escapeHtml(orderId)}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;color:#64748b;">Status</td>
          <td style="padding:12px 16px;color:#059669;font-weight:600;">Successful</td>
        </tr>
      </table>
    `,
  });
