// server/mailer.mjs - Stravotech Transactional Email Service
import { MailtrapClient } from 'mailtrap';

const MAILTRAP_TOKEN = process.env.MAILTRAP_TOKEN || '';
const MAILTRAP_SENDER_EMAIL = process.env.MAILTRAP_SENDER_EMAIL || 'hello@stravotech.in';
const MAILTRAP_SENDER_NAME = process.env.MAILTRAP_SENDER_NAME || 'Stravotech';

// Fallback provider configuration (if Mailtrap token is not present)
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const EMAIL_FROM = process.env.EMAIL_FROM || 'Stravotech <onboarding@resend.dev>';

let mailtrapClient = null;
if (MAILTRAP_TOKEN) {
  mailtrapClient = new MailtrapClient({ token: MAILTRAP_TOKEN });
}

// Temporary 10-minute pause for testing
let emailPausedUntil = Date.now() + 10 * 60 * 1000;

export function pauseEmails(minutes = 10) {
  emailPausedUntil = Date.now() + minutes * 60 * 1000;
  console.log(`[mailer] ⏸️ Emails paused for ${minutes} minutes (until ${new Date(emailPausedUntil).toLocaleTimeString()})`);
}

export function resumeEmails() {
  emailPausedUntil = 0;
  console.log('[mailer] ▶️ Emails resumed.');
}

export function isEmailPaused() {
  return Boolean(process.env.PAUSE_EMAILS === 'true' || Date.now() < emailPausedUntil);
}

/**
 * Normalizes recipient input into Mailtrap [{ email: string }] format
 */
function normalizeRecipients(to) {
  if (Array.isArray(to)) {
    return to.map((item) => (typeof item === 'string' ? { email: item.trim() } : item));
  }
  if (typeof to === 'string') {
    return [{ email: to.trim() }];
  }
  if (to && typeof to === 'object' && to.email) {
    return [to];
  }
  return [];
}

/**
 * Core sendEmail helper via Mailtrap API (with Resend fallback)
 */
export async function sendEmail({ to, subject, html, text = '', category = 'Notification' }) {
  const recipients = normalizeRecipients(to);
  if (!recipients.length) {
    console.warn('[mailer] sendEmail called without recipients.');
    return { ok: false, error: 'NO_RECIPIENTS' };
  }

  // Check if email sending is temporarily paused for testing
  if (isEmailPaused()) {
    const remainingMs = Math.max(0, emailPausedUntil - Date.now());
    const remainingMin = Math.ceil(remainingMs / 60000);
    console.log(`[mailer] ⏸️ Email paused for testing (${remainingMin}m remaining). Skipped sending to:`, recipients.map((r) => r.email).join(', '));
    return { ok: true, id: 'paused_test_mock', provider: 'paused', paused: true };
  }

  // 1. Primary Provider: Mailtrap
  if (mailtrapClient) {
    try {
      const response = await mailtrapClient.send({
        from: {
          email: MAILTRAP_SENDER_EMAIL,
          name: MAILTRAP_SENDER_NAME,
        },
        to: recipients,
        subject,
        text: text || 'Please view this email in an HTML-compatible client.',
        html,
        category,
      });

      console.log(`[mailer] Mailtrap sent successfully to ${recipients.map((r) => r.email).join(', ')}`, {
        messageIds: response?.message_ids,
        category,
        checkLogsAt: 'https://mailtrap.io/sending/email_logs',
      });
      return { ok: true, id: response?.message_ids?.[0] || 'mailtrap_ok', provider: 'mailtrap' };
    } catch (err) {
      console.error('[mailer] Mailtrap sending error:', err?.message || err);
      if (!RESEND_API_KEY) {
        return { ok: false, error: err?.message || 'MAILTRAP_SEND_FAILED' };
      }
      console.warn('[mailer] Falling back to secondary email provider...');
    }
  }

  // 2. Secondary Provider: Resend (Fallback)
  if (RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: EMAIL_FROM,
          to: recipients.map((r) => r.email),
          subject,
          html,
          text: text || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const errMsg = data?.message || res.statusText;
        console.warn(`[mailer] Resend fallback error (${res.status}): ${errMsg}`);
        return { ok: false, error: errMsg, status: res.status };
      }

      console.log(`[mailer] Fallback email sent via Resend (id: ${data.id})`);
      return { ok: true, id: data.id, provider: 'resend' };
    } catch (err) {
      console.error('[mailer] Fallback network error sending email:', err.message);
      return { ok: false, error: err.message };
    }
  }

  console.warn('[mailer] No email provider configured.');
  return { ok: false, error: 'NO_MAIL_PROVIDER_CONFIGURED' };
}

/**
 * Base HTML Email Layout based on STRAVOTECH Design System Guidelines:
 * - Background: #F5F5F2
 * - Email card: #FFFFFF
 * - Primary text: #171717
 * - Secondary text: #737373
 * - Button: #171717
 * - Font: Inter
 * - Rounded corners: 12px
 * - Width: 600px
 * - Responsive mobile layout
 */
function emailLayout({ title, previewText, content }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${title}</title>
  <!--[if mso]>
  <style>
    body,table,td {font-family: Arial, Helvetica, sans-serif !important;}
  </style>
  <![endif]-->
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    body {
      margin: 0;
      padding: 0;
      background-color: #F5F5F2;
      color: #171717;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      line-height: 1.6;
    }
    table {
      border-collapse: separate;
    }
    .wrapper-table {
      width: 100%;
      background-color: #F5F5F2;
      padding: 40px 16px;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background: #FFFFFF;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #EBEBE6;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
    }
    .email-header {
      padding: 32px 40px 24px;
      border-bottom: 1px solid #F0F0EC;
    }
    .brand-logo {
      font-size: 20px;
      font-weight: 700;
      letter-spacing: 0.5px;
      color: #171717;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .email-body {
      padding: 36px 40px 32px;
      color: #171717;
      font-size: 15px;
    }
    .email-body p {
      margin: 0 0 16px 0;
      color: #171717;
      line-height: 1.6;
    }
    .email-body p.secondary {
      color: #737373;
    }
    .btn {
      display: inline-block;
      background-color: #171717;
      color: #FFFFFF !important;
      padding: 13px 28px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      border-radius: 8px;
      margin: 16px 0 20px 0;
      text-align: center;
    }
    .code-box {
      background: #F9F9F8;
      border: 1px dashed #D4D4D4;
      border-radius: 8px;
      padding: 18px;
      text-align: center;
      margin: 20px 0;
    }
    .code-box .code-title {
      font-size: 12px;
      color: #737373;
      margin-bottom: 6px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .code-box .code-val {
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 5px;
      color: #171717;
    }
    .details-box {
      background: #F9F9F8;
      border: 1px solid #EBEBE6;
      border-radius: 8px;
      padding: 18px 22px;
      margin: 20px 0;
    }
    .details-box .title {
      font-weight: 600;
      color: #171717;
      margin-bottom: 8px;
      font-size: 14px;
    }
    .details-box ul {
      margin: 0;
      padding-left: 20px;
      color: #404040;
      font-size: 14px;
      line-height: 1.7;
    }
    .email-footer {
      padding: 28px 40px 32px;
      background-color: #FAFAFA;
      border-top: 1px solid #F0F0EC;
      text-align: center;
      font-size: 13px;
      color: #737373;
      line-height: 1.6;
    }
    .email-footer p {
      margin: 0 0 6px 0;
    }
    .email-footer a {
      color: #171717;
      text-decoration: none;
      font-weight: 500;
    }
    .email-footer a:hover {
      text-decoration: underline;
    }
    @media only screen and (max-width: 620px) {
      .email-header, .email-body, .email-footer {
        padding-left: 24px !important;
        padding-right: 24px !important;
      }
      .btn {
        display: block !important;
        width: 100% !important;
        box-sizing: border-box;
      }
    }
  </style>
</head>
<body>
  ${previewText ? `
  <div style="display:none;font-size:1px;color:#F5F5F2;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    ${previewText}
  </div>` : ''}

  <table class="wrapper-table" role="presentation" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center">
        <div class="email-container">
          <div class="email-header">
            <span class="brand-logo">🛡️ STRAVOTECH</span>
          </div>
          <div class="email-body">
            ${content}
          </div>
          <div class="email-footer">
            <p style="font-weight: 600; color: #171717;">Stravotech — Build smarter. Stay protected.</p>
            <p>You are receiving this email because you have an account with Stravotech.</p>
            <p>© 2026 Stravotech. All rights reserved.</p>
            <p style="margin-top: 10px;"><a href="https://stravotech.in">https://stravotech.in</a></p>
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Welcome Email
 * Subject: Welcome to Stravotech — You're all set!
 * Preview text: Your account is ready. Let's make your digital experience safer.
 */
export async function sendWelcomeEmail({ email, name = '', dashboardUrl = 'https://stravotech.in/dashboard' }) {
  const userName = name || 'there';
  const previewText = "Your account is ready. Let's make your digital experience safer.";
  const subject = "Welcome to Stravotech — You're all set!";

  const content = `
    <p>Hi ${userName},</p>
    <p>Welcome to Stravotech!</p>
    <p>We're glad to have you here.</p>
    <p>Your account has been successfully created. Stravotech helps businesses identify suspicious signups, detect disposable emails and understand potential user risks.</p>
    <p>Your account is ready.</p>
    <div style="margin: 24px 0;">
      <a href="${dashboardUrl}" class="btn">Go to Dashboard</a>
    </div>
    <p class="secondary" style="font-size: 14px; margin-top: 24px;">
      If you didn't create this account, please contact our support team.
    </p>
    <p style="margin-top: 24px;">
      Regards,<br>
      <strong>Team Stravotech</strong><br>
      <a href="https://stravotech.in" style="color: #171717; text-decoration: none;">https://stravotech.in</a>
    </p>
  `;

  return sendEmail({
    to: email,
    subject,
    html: emailLayout({ title: subject, previewText, content }),
    text: `Hi ${userName},\n\nWelcome to Stravotech! We're glad to have you here.\n\nYour account has been successfully created. Stravotech helps businesses identify suspicious signups, detect disposable emails and understand potential user risks.\n\nYour account is ready. Go to Dashboard: ${dashboardUrl}\n\nIf you didn't create this account, please contact our support team.\n\nRegards,\nTeam Stravotech\nhttps://stravotech.in`,
    category: 'Welcome Email',
  });
}

/**
 * 2. Password Reset Email
 * Subject: Reset your Stravotech password
 * Preview text: Follow the secure link to choose a new password.
 */
export async function sendPasswordResetEmail({ email, code, name = '', resetUrl = 'https://stravotech.in/login', expiryTime = '15 minutes' }) {
  const userName = name || 'there';
  const previewText = 'Follow the secure link to choose a new password.';
  const subject = 'Reset your Stravotech password';

  const content = `
    <p>Hi ${userName},</p>
    <p>We received a request to reset the password associated with your Stravotech account.</p>
    <p>Click the button below to create a new password:</p>
    <div style="margin: 24px 0;">
      <a href="${resetUrl}" class="btn">Reset Password</a>
    </div>
    ${code ? `
    <div class="code-box">
      <div class="code-title">Or enter this 6-digit verification code:</div>
      <div class="code-val">${code}</div>
    </div>
    ` : ''}
    <p style="margin-top: 20px; font-weight: 600;">Important:</p>
    <ul style="color: #737373; font-size: 14px; padding-left: 20px; line-height: 1.7; margin: 0 0 24px 0;">
      <li>This link expires in ${expiryTime}.</li>
      <li>If you didn't request a password reset, you can safely ignore this email.</li>
      <li>Never share your password or reset link with anyone.</li>
    </ul>
    <p>
      Regards,<br>
      <strong>Stravotech Security Team</strong><br>
      <a href="https://stravotech.in" style="color: #171717; text-decoration: none;">https://stravotech.in</a>
    </p>
  `;

  return sendEmail({
    to: email,
    subject,
    html: emailLayout({ title: subject, previewText, content }),
    text: `Hi ${userName},\n\nWe received a request to reset the password associated with your Stravotech account.\n\nReset Password link: ${resetUrl}\n${code ? `Verification Code: ${code}\n` : ''}\nImportant:\n- This link expires in ${expiryTime}.\n- If you didn't request a password reset, you can safely ignore this email.\n- Never share your password or reset link with anyone.\n\nRegards,\nStravotech Security Team\nhttps://stravotech.in`,
    category: 'Password Reset',
  });
}

/**
 * 3. Email Verification
 * Subject: Verify your email address — Stravotech
 * Preview text: One quick step to activate your account.
 */
export async function sendVerificationEmail({ email, code, name = '', verifyUrl = 'https://stravotech.in/login', expiryTime = '15 minutes' }) {
  const userName = name || 'there';
  const previewText = 'One quick step to activate your account.';
  const subject = 'Verify your email address — Stravotech';

  const content = `
    <p>Hi ${userName},</p>
    <p>Thanks for signing up for Stravotech!</p>
    <p>Please verify your email address to confirm that it belongs to you.</p>
    <div style="margin: 24px 0;">
      <a href="${verifyUrl}" class="btn">Verify Email Address</a>
    </div>
    ${code ? `
    <div class="code-box">
      <div class="code-title">Or enter this 6-digit verification code:</div>
      <div class="code-val">${code}</div>
    </div>
    ` : ''}
    <p class="secondary" style="font-size: 14px; margin-top: 16px;">
      This verification link expires in ${expiryTime}.
    </p>
    <p class="secondary" style="font-size: 14px;">
      If you didn't create a Stravotech account, you can ignore this email.
    </p>
    <p style="margin-top: 24px;">
      Regards,<br>
      <strong>Team Stravotech</strong>
    </p>
  `;

  return sendEmail({
    to: email,
    subject,
    html: emailLayout({ title: subject, previewText, content }),
    text: `Hi ${userName},\n\nThanks for signing up for Stravotech!\n\nPlease verify your email address to confirm that it belongs to you.\n\nVerify Link: ${verifyUrl}\n${code ? `Verification code: ${code}\n` : ''}\nThis verification link expires in ${expiryTime}.\n\nIf you didn't create a Stravotech account, you can ignore this email.\n\nRegards,\nTeam Stravotech`,
    category: 'Email Verification',
  });
}

/**
 * 4. Password Changed Confirmation
 * Subject: Your Stravotech password has been changed
 * Preview text: A security update has been made to your account.
 */
export async function sendPasswordChangedEmail({ email, name = '', eventTime = '' }) {
  const userName = name || 'there';
  const userEmail = email;
  const timeString = eventTime || new Date().toUTCString();
  const previewText = 'A security update has been made to your account.';
  const subject = 'Your Stravotech password has been changed';

  const content = `
    <p>Hi ${userName},</p>
    <p>This is a confirmation that your Stravotech account password was successfully changed.</p>
    <div class="details-box">
      <ul style="list-style-type: none; padding-left: 0;">
        <li><strong>Account:</strong> ${userEmail}</li>
        <li><strong>Time:</strong> ${timeString}</li>
      </ul>
    </div>
    <p>If you made this change, no further action is needed.</p>
    <p class="secondary" style="font-size: 14px; margin-top: 16px;">
      If you don't recognize this activity, please contact our support team immediately.
    </p>
    <p style="margin-top: 24px;">
      Regards,<br>
      <strong>Stravotech Security Team</strong><br>
      <a href="https://stravotech.in" style="color: #171717; text-decoration: none;">https://stravotech.in</a>
    </p>
  `;

  return sendEmail({
    to: email,
    subject,
    html: emailLayout({ title: subject, previewText, content }),
    text: `Hi ${userName},\n\nThis is a confirmation that your Stravotech account password was successfully changed.\n\nAccount: ${userEmail}\nTime: ${timeString}\n\nIf you made this change, no further action is needed.\n\nIf you don't recognize this activity, please contact our support team immediately.\n\nRegards,\nStravotech Security Team\nhttps://stravotech.in`,
    category: 'Security Alert',
  });
}

/**
 * 5. New Login Notification
 * Subject: New sign-in to your Stravotech account
 * Preview text: Your account was accessed from a new session.
 */
export async function sendNewLoginNotificationEmail({ email, name = '', eventTime = '', location = 'Unknown', deviceInfo = 'Desktop Browser', loginUrl = 'https://stravotech.in/login' }) {
  const userName = name || 'there';
  const userEmail = email;
  const timeString = eventTime || new Date().toUTCString();
  const previewText = 'Your account was accessed from a new session.';
  const subject = 'New sign-in to your Stravotech account';

  const content = `
    <p>Hi ${userName},</p>
    <p>A new sign-in to your Stravotech account was detected.</p>
    <div class="details-box">
      <div class="title">Sign-in details</div>
      <ul>
        <li><strong>Email:</strong> ${userEmail}</li>
        <li><strong>Time:</strong> ${timeString}</li>
        <li><strong>Location:</strong> ${location}</li>
        <li><strong>Device:</strong> ${deviceInfo}</li>
      </ul>
    </div>
    <p>If this was you, no action is needed.</p>
    <p class="secondary" style="font-size: 14px; margin-top: 16px;">
      If you don't recognize this activity, secure your account by changing your password.
    </p>
    <div style="margin: 24px 0;">
      <a href="${loginUrl}" class="btn">Go to Stravotech</a>
    </div>
    <p style="margin-top: 24px;">
      Regards,<br>
      <strong>Stravotech Security Team</strong>
    </p>
  `;

  return sendEmail({
    to: email,
    subject,
    html: emailLayout({ title: subject, previewText, content }),
    text: `Hi ${userName},\n\nA new sign-in to your Stravotech account was detected.\n\nSign-in details:\n- Email: ${userEmail}\n- Time: ${timeString}\n- Location: ${location}\n- Device: ${deviceInfo}\n\nIf this was you, no action is needed.\n\nIf you don't recognize this activity, secure your account by changing your password: ${loginUrl}\n\nRegards,\nStravotech Security Team`,
    category: 'Security Alert',
  });
}
