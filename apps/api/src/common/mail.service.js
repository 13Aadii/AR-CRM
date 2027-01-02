const nodemailer = require('nodemailer');
const { logger } = require('./logger');

let customTransporterFactory = null;

function setTransporterFactory(factory) {
  customTransporterFactory = factory;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const from = (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim();
  const timeoutMs = Number(process.env.SMTP_TIMEOUT_MS || 10000);
  const isProd = process.env.NODE_ENV === 'production';

  return { host, port, user, pass, from, timeoutMs, isProd };
}

function createTransporter() {
  if (customTransporterFactory) {
    return customTransporterFactory();
  }

  const { host, port, user, pass, timeoutMs, isProd } = getSmtpConfig();

  if (!host || !user || !pass) {
    if (isProd) {
      const err = new Error('SMTP configuration is missing in production.');
      err.code = 'SMTP_NOT_CONFIGURED';
      throw err;
    }
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
    connectionTimeout: timeoutMs,
    greetingTimeout: timeoutMs,
    socketTimeout: timeoutMs,
  });
}

function sanitizeSmtpError(err) {
  return {
    code: err?.code || 'SMTP_ERROR',
    command: err?.command || undefined,
    responseCode: err?.responseCode || undefined,
    message: err?.message || 'SMTP delivery failed',
  };
}

async function verifySmtpConnection() {
  try {
    const transporter = createTransporter();
    if (!transporter) {
      return { ok: false, mocked: true, reason: 'SMTP not configured in non-production environment' };
    }
    await transporter.verify();
    return { ok: true, mocked: false };
  } catch (err) {
    const info = sanitizeSmtpError(err);
    logger.error('SMTP verification failed', info);
    return { ok: false, mocked: false, error: info.code };
  }
}

async function sendViaBrevo({ from, to, replyTo, subject, text, html }) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { email: from, name: 'AR.CRM' },
      to: [{ email: to }],
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body?.message || `Brevo API error (${res.status})`);
    err.code = body?.code || `BREVO_${res.status}`;
    err.responseCode = res.status;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  return { mocked: false, accepted: true, messageId: data?.messageId };
}

async function sendOtpEmail({ to, name, otp }) {
  const { from, isProd } = getSmtpConfig();
  const sender = from || 'no-reply@ar-crm.local';

  const subject = `Your AR.CRM Verification Code: ${otp}`;
  const text = `Hi ${name || 'there'},\n\nYour verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not request this, please ignore this email.`;
  const html = wrapEmailLayout(
    'Email Verification',
    `
      <p style="margin-top:0;">Hi <strong>${escapeHtml(name || 'there')}</strong>,</p>
      <p>Use the 6-digit verification code below to continue:</p>
      <div style="margin:20px 0;padding:16px;background:#FAF9F6;border:1px solid #EDE5D8;border-radius:10px;text-align:center;">
        <span style="font-size:26px;font-weight:700;letter-spacing:6px;color:#292821;">${escapeHtml(otp)}</span>
      </div>
      <p style="font-size:12px;color:#7a776d;margin-bottom:0;">
        This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
      </p>
    `
  );

  if (process.env.BREVO_API_KEY?.trim() && !customTransporterFactory) {
    try {
      return await sendViaBrevo({ from: sender, to, subject, text, html });
    } catch (err) {
      logger.error('OTP email delivery failed via Brevo', { to, ...sanitizeSmtpError(err) });
      throw err;
    }
  }

  let transporter;
  try {
    transporter = createTransporter();
  } catch (err) {
    const info = sanitizeSmtpError(err);
    logger.error('SMTP transport initialization failed', info);
    throw err;
  }

  if (!transporter) {
    if (isProd) {
      const err = new Error('SMTP configuration is missing in production.');
      err.code = 'SMTP_NOT_CONFIGURED';
      throw err;
    }
    logger.warn('SMTP not configured in non-production; OTP email mocked', { to });
    return { mocked: true, accepted: true };
  }

  try {
    const info = await transporter.sendMail({ from: sender, to, subject, text, html });
    const accepted = Array.isArray(info?.accepted) ? info.accepted.length > 0 : true;
    if (!accepted) {
      const rejectErr = new Error('SMTP server did not accept recipient.');
      rejectErr.code = 'SMTP_REJECTED';
      throw rejectErr;
    }
    return { mocked: false, accepted: true, messageId: info?.messageId };
  } catch (err) {
    const info = sanitizeSmtpError(err);
    logger.error('OTP email delivery failed', { to, ...info });
    throw err;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapEmailLayout(title, bodyHtml) {
  return `
    <div style="background-color:#FAF9F6;padding:32px 16px;font-family:Inter,Arial,sans-serif;color:#292821;">
      <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #EDE5D8;border-radius:14px;overflow:hidden;">
        <div style="background:#292821;padding:20px 24px;border-bottom:2px solid #C6A15B;">
          <span style="font-size:18px;font-weight:600;color:#FAF9F6;letter-spacing:-0.01em;">
            AR<span style="color:#C6A15B;">.</span>CRM
          </span>
          <p style="margin:4px 0 0;font-size:11px;text-transform:uppercase;letter-spacing:0.14em;color:#C6A15B;">
            ${escapeHtml(title)}
          </p>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.6;color:#292821;">
          ${bodyHtml}
        </div>
        <div style="padding:14px 24px;background:#FAF9F6;border-top:1px solid #EDE5D8;font-size:11px;color:#7a776d;text-align:center;">
          AR.CRM &bull; Fleet &amp; Compliance Management Platform
        </div>
      </div>
    </div>
  `;
}

async function sendContactEmail({ name, email, topic, message }) {
  const { from } = getSmtpConfig();
  const transporter = createTransporter();
  const to = process.env.CONTACT_EMAIL || process.env.SMTP_USER || process.env.SMTP_FROM;
  const sender = from || 'no-reply@ar-crm.local';

  if (!transporter || !to) {
    throw new Error('Email service is not configured.');
  }

  const html = wrapEmailLayout(
    'New Contact Inquiry',
    `
      <p style="margin-top:0;">You received a new message from the <strong>AR.CRM</strong> contact form:</p>
      <div style="background:#FAF9F6;border:1px solid #EDE5D8;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:13px;">
        <p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p style="margin:0 0 6px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p style="margin:0;"><strong>Topic:</strong> ${escapeHtml(topic)}</p>
      </div>
      <div style="padding:14px 16px;border-left:3px solid #C6A15B;background:#ffffff;border-radius:4px;white-space:pre-wrap;font-size:13px;color:#292821;">${escapeHtml(message)}</div>
    `
  );

  await transporter.sendMail({
    from: sender,
    to,
    replyTo: email,
    subject: `New Contact Message: ${topic} (from ${name})`,
    text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`,
    html,
  });
}

module.exports = {
  sendOtpEmail,
  sendContactEmail,
  verifySmtpConnection,
  setTransporterFactory,
};
