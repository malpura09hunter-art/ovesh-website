const admin = require('firebase-admin');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

function getAdmin() {
  if (!admin.apps.length) {
    let serviceAccount = null;
    const b64 = String(process.env.FIREBASE_SERVICE_ACCOUNT_B64 || '').trim();
    const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_ADMIN_CREDENTIALS || process.env.FIREBASE_SERVICE_ACCOUNT || '';
    if (b64) {
      serviceAccount = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
    } else if (rawJson) {
      serviceAccount = JSON.parse(rawJson);
    } else if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
      serviceAccount = {
        project_id: process.env.FIREBASE_PROJECT_ID || 'ovesh-malpura-cyber-lab',
        client_email: process.env.FIREBASE_CLIENT_EMAIL,
        private_key: String(process.env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, '\n')
      };
    } else {
      throw Object.assign(new Error('Firebase Admin credentials are not configured'), { code: 'FIREBASE_NOT_CONFIGURED' });
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id || 'ovesh-malpura-cyber-lab'
    });
  }

  return admin;
}

let transporter;

function getTransporter() {
  const user = String(process.env.ZOHO_USER || '').trim();
  const pass = String(process.env.ZOHO_APP_PASSWORD || '').trim();
  if (!user || !pass) {
    throw Object.assign(new Error('Zoho SMTP credentials are not configured'), { code: 'EMAIL_NOT_CONFIGURED' });
  }
  if (!transporter) {
    const port = Number(process.env.ZOHO_SMTP_PORT || 465);
    const secure = process.env.ZOHO_SMTP_SECURE !== undefined
      ? String(process.env.ZOHO_SMTP_SECURE) !== 'false'
      : port === 465;
    transporter = nodemailer.createTransport({
      host: String(process.env.ZOHO_SMTP_HOST || 'smtp.zoho.in').trim(),
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });
  }

  return transporter;
}

const RETRYABLE_ERROR_CODES = new Set([
  'ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'ECONNRESET', 'EDNS'
]);

async function sendWithOneRetry(transport, mailOptions) {
  let info;
  try {
    info = await transport.sendMail(mailOptions);
  } catch (err) {
    if (RETRYABLE_ERROR_CODES.has(err.code)) {
      console.warn('ZOHO SMTP transient failure, retrying once:', err.code);
      info = await transport.sendMail(mailOptions);
    } else {
      throw err;
    }
  }
  const accepted = Array.isArray(info?.accepted) ? info.accepted : [];
  const rejected = Array.isArray(info?.rejected) ? info.rejected : [];
  if (accepted.length === 0 || rejected.length > 0) {
    console.error('ZOHO SMTP RECIPIENT REJECTED:', JSON.stringify({ accepted, rejected, response: info?.response }));
    throw Object.assign(new Error('Email provider rejected the recipient'), { code: 'SMTP_REJECTED' });
  }
  return info;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function consumeResetRateLimit(firebase, email, ip) {
  const db = firebase.firestore();
  const now = Date.now();
  const windowMs = 30 * 60 * 1000;
  const emailKey = crypto.createHash('sha256').update(String(email).toLowerCase()).digest('hex');
  const ipKey = crypto.createHash('sha256').update(String(ip || 'unknown')).digest('hex');
  const refs = [
    db.collection('passwordResetRateLimits').doc('email-' + emailKey),
    db.collection('passwordResetRateLimits').doc('ip-' + ipKey)
  ];
  return db.runTransaction(async tx => {
    const snapshots = await Promise.all(refs.map(ref => tx.get(ref)));
    const limits = [3, 10];
    const current = snapshots.map((snap, index) => {
      const data = snap.exists ? snap.data() || {} : {};
      const start = Number(data.windowStart || 0);
      const count = start && now - start < windowMs ? Number(data.count || 0) : 0;
      return { start: count ? start : now, count, max: limits[index] };
    });
    if (current.some(x => x.count >= x.max)) return false;
    refs.forEach((ref, index) => tx.set(ref, {
      windowStart: current[index].start,
      count: current[index].count + 1,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true }));
    return true;
  });
}

const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

function htmlEmail(link) {
  const href = escapeHtml(link);
  const font = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Reset your password</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f7;color:#1d1d1f;font-family:${font};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Choose a new Client Portal password. The link expires in 2 hours.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f5f7" style="background:#f5f5f7;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
<tr><td style="padding:0 4px 16px;font-size:15px;font-weight:600;color:#1d1d1f;">Ovesh Malpura <span style="font-weight:500;color:#6e6e73;">Cyber Labs</span></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e8e8ed;border-radius:12px;padding:36px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="48" height="48" align="center" valign="middle" bgcolor="#1d1d1f" style="background:#1d1d1f;border-radius:12px;color:#ffffff;font-size:16px;font-weight:700;">OM</td>
</tr></table>
<h1 style="margin:28px 0 8px;font-size:28px;line-height:1.2;font-weight:600;letter-spacing:-0.5px;color:#1d1d1f;">Reset your password</h1>
<p style="margin:0 0 28px;font-size:15px;line-height:1.55;color:#6e6e73;">We received a request to reset the password for your Cyber Labs Client Portal account. Choose a new one using the button below.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="center" bgcolor="#1d1d1f" style="background:#1d1d1f;border-radius:10px;">
<a href="${href}" style="display:block;padding:14px 16px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">Reset Password</a>
</td></tr></table>
<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6e6e73;">This link expires in 2 hours and can be used only once. If you didn't request it, you can ignore this email. Your password stays the same.</p>
<p style="margin:20px 0 0;padding-top:20px;border-top:1px solid #e8e8ed;font-size:12px;line-height:1.6;color:#6e6e73;">Button not working? Copy this address into your browser:<br><a href="${href}" style="color:#0071e3;text-decoration:none;word-break:break-all;">${href}</a></p>
</td></tr>
<tr><td align="center" style="padding:20px 8px 0;font-size:12px;line-height:1.6;color:#6e6e73;">Ovesh Malpura Cyber Labs · Private Client Access<br>Automated security message. Please do not reply.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function textEmail(link) {
  return `
OveshMalpura Cyber Labs
Client Portal Security

Password Reset Request

We received a request to reset the password for your OveshMalpura Cyber Labs Client Portal account.

You can securely create or reset your Client Portal password using this link (works regardless of how
you originally signed in):

${link}

For your security, this link expires in 2 hours and can only be used once.

If you didn't request this, no action is required — your account is unaffected.

This is an automated security message from OveshMalpura Cyber Labs Client Portal.
`;
}

/**
 * Robust JSON body parser for Vercel Node.js serverless functions.
 * Handles cases where req.body is already parsed, is a string, is a Buffer,
 * or must be read from the request stream (common with rewrites / some runtimes).
 * This is critical for /api/verify-reset-token and /api/complete-reset which
 * are rewritten to this function — body must not be lost.
 */
async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body) && !Array.isArray(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body || '{}');
    } catch (_) {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8') || '{}');
    } catch (_) {
      return {};
    }
  }
  // Fallback: consume the readable stream (Node IncomingMessage)
  try {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (_) {
    return {};
  }
}

module.exports = async (req, res) => {
  const allowedOrigins = [
    'https://oveshmalpura.tech',
    'https://www.oveshmalpura.tech',
    'https://malpuraovesh.vercel.app'
  ];
  const origin = String(req.headers.origin || '');
  const allowOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  let body = {};
  try {
    body = await parseJsonBody(req);
  } catch (_) {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (!body || typeof body !== 'object') body = {};

  // Prefer original / matched path when present (Vercel rewrite headers)
  const rawUrl = String(
    req.headers['x-matched-path'] ||
    req.headers['x-invoke-path'] ||
    req.headers['x-vercel-original-url'] ||
    req.url ||
    ''
  );
  const reqPath = rawUrl.split('?')[0];

  // Complete the first-party reset flow in this existing function so the
  // site does not need another Vercel serverless function.
  if (body.mode === 'complete' || reqPath.endsWith('/complete-reset') || reqPath.endsWith('/api/complete-reset')) {
    let token = typeof body.token === 'string' ? body.token : '';
    try { token = decodeURIComponent(token); } catch (_) {}
    token = String(token || '').replace(/[\s"']/g, '').trim();
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!token || token.length < 16 || token.length > 256 || !/^[a-fA-F0-9]+$/.test(token)) {
      return res.status(400).json({ ok: false, message: 'This reset link is invalid.' });
    }
    if (newPassword.length < 6 || newPassword.length > 128) return res.status(400).json({ ok: false, message: 'Password must be between 6 and 128 characters.' });
    try {
      const firebase = getAdmin();
      const tokenHash = hashToken(token);
      const ref = firebase.firestore().collection('passwordResetTokens').doc(tokenHash);
      // Claim the token in the same transaction that validates it, so two
      // simultaneous requests cannot both use one link.
      const result = await firebase.firestore().runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists) return { status: 'invalid' };
        const data = snap.data() || {};
        if (data.used) return { status: 'used' };
        if (!Number.isFinite(Number(data.expiresAt)) || Date.now() > Number(data.expiresAt)) return { status: 'expired' };
        if (typeof data.uid !== 'string' || !data.uid) return { status: 'invalid' };
        tx.update(ref, { used: true, usedAt: admin.firestore.FieldValue.serverTimestamp() });
        return { status: 'ready', uid: data.uid };
      });
      if (!result || result.status !== 'ready') {
        const status = result && result.status;
        const message = status === 'expired' ? 'This password reset link has expired.' : status === 'used' ? 'This password reset link has already been used.' : 'This reset link is invalid.';
        return res.status(400).json({ ok: false, message });
      }
      try {
        await firebase.auth().updateUser(result.uid, { password: newPassword });
      } catch (updateError) {
        // Release the claim so a rejected password does not burn the link.
        await ref.update({ used: false }).catch(e => console.error('RESET TOKEN RELEASE FAILED:', e.code || e.message));
        throw updateError;
      }
      // Retire any other links previously emailed to this account. The password
      // is already changed, so a cleanup failure must not report failure.
      try {
        const others = await firebase.firestore().collection('passwordResetTokens').where('uid', '==', result.uid).get();
        await Promise.all(others.docs.filter(d => !(d.data() || {}).used).map(d => d.ref.update({ used: true })));
      } catch (cleanupError) {
        console.error('RESET TOKEN CLEANUP FAILED:', cleanupError.code || cleanupError.message);
      }
      console.log('PASSWORD RESET COMPLETED');
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error('PASSWORD RESET COMPLETION FAILED:', error.code || error.message);
      const weak = error.code === 'auth/weak-password';
      return res.status(weak ? 400 : 500).json({ ok: false, message: weak ? 'Choose a stronger password.' : 'Could not update your password. Request a new reset link if the problem continues.' });
    }
  }

  // Verification mode keeps /api/verify-reset-token working without a
  // separate Vercel Function, which is important for Hobby's function cap.
  if (body.mode === 'verify' || reqPath.endsWith('/verify-reset-token') || reqPath.endsWith('/api/verify-reset-token')) {
    let token = typeof body.token === 'string' ? body.token : '';
    try { token = decodeURIComponent(token); } catch (_) {}
    token = String(token || '').replace(/[\s"']/g, '').trim();
    if (!token || token.length < 16 || token.length > 256 || !/^[a-fA-F0-9]+$/.test(token)) {
      console.log('VERIFY RESET TOKEN: missing or malformed token len=' + (token ? token.length : 0));
      return res.status(200).json({ valid: false, reason: 'invalid' });
    }

    try {
      const firebase = getAdmin();
      const tokenHash = hashToken(token);
      const doc = await firebase.firestore().collection('passwordResetTokens').doc(tokenHash).get();

      if (!doc.exists) {
        console.log('VERIFY RESET TOKEN: not found for hash prefix ' + tokenHash.slice(0, 8));
        return res.status(200).json({ valid: false, reason: 'invalid' });
      }

      const data = doc.data() || {};
      if (data.used === true) {
        console.log('VERIFY RESET TOKEN: already used');
        return res.status(200).json({ valid: false, reason: 'used' });
      }

      const expiresAt = Number(data.expiresAt);
      if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
        console.log('VERIFY RESET TOKEN: expired');
        return res.status(200).json({ valid: false, reason: 'expired' });
      }

      if (typeof data.uid !== 'string' || !data.uid) {
        console.log('VERIFY RESET TOKEN: missing uid on record');
        return res.status(200).json({ valid: false, reason: 'invalid' });
      }

      console.log('VERIFY RESET TOKEN: valid');
      return res.status(200).json({ valid: true });
    } catch (error) {
      console.error('VERIFY RESET TOKEN FAILED:', error.code || error.message);
      return res.status(500).json({ valid: false, reason: 'error' });
    }
  }

  const rawEmail = body.email;

  const email =
    typeof rawEmail === 'string'
      ? rawEmail.trim().toLowerCase()
      : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      error: 'Valid email is required'
    });
  }

  console.log('PASSWORD RESET REQUEST RECEIVED');

  // Preview deployments link back to themselves; everything else uses production.
  // These are Vercel system variables, never taken from request headers.
  const previewHost = process.env.VERCEL_ENV === 'preview'
    ? String(process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL || '').trim()
    : '';
  const siteUrl = previewHost ? `https://${previewHost}` : 'https://oveshmalpura.tech';

  try {

    const firebase = getAdmin();
    const requestIp = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim().slice(0, 100);
    const rateAllowed = await consumeResetRateLimit(firebase, email, requestIp);
    if (!rateAllowed) return res.status(429).json({ ok: true, message: 'If the account is eligible, a reset email will be sent. Please wait before trying again.' });

    /*
     * Find the account. This now applies to EVERY account regardless of
     * which provider(s) it has — Google, Microsoft, password, or any
     * combination. Setting a Client Portal password is always allowed;
     * it's simply added as another sign-in method on the same UID.
     */
    let user;

    try {
      user = await firebase.auth().getUserByEmail(email);
      console.log('PASSWORD RESET: account found, uid=' + user.uid + ', providers=' + JSON.stringify((user.providerData || []).map(p => p.providerId)));
    } catch (error) {

      // Don't reveal whether the account exists.
      if (error.code === 'auth/user-not-found') {
        console.log('PASSWORD RESET: no account found for this email — skipping silently');
        return res.status(200).json({
          ok: true
        });
      }

      console.error('PASSWORD RESET: unexpected error during account lookup:', error.code || error.message);
      throw error;
    }

    /*
     * Generate our own cryptographically secure, single-use token.
     * Only a SHA-256 hash of it is stored — the raw token exists only in
     * the email link itself, never persisted anywhere.
     */
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    const expiresAt = Date.now() + TOKEN_TTL_MS;

    await firebase.firestore().collection('passwordResetTokens').doc(tokenHash).set({
      uid: user.uid,
      expiresAt,
      used: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('PASSWORD RESET: token issued, expires in 2 hours');

    const resetLink = `${siteUrl}/client-reset-password.html?token=${encodeURIComponent(token)}`;

    /*
     * ZOHO IS THE ONLY EMAIL SENDER.
     */
    console.log('ZOHO SMTP SEND STARTED');

    const zohoUser = String(process.env.ZOHO_USER || '').trim();
    const result =
      await sendWithOneRetry(getTransporter(), {
        from: `"OveshMalpura Cyber Labs" <${zohoUser}>`,
        to: email,
        replyTo: zohoUser,
        subject: 'Reset Your OveshMalpura Cyber Labs Client Portal Password',
        text: textEmail(resetLink),
        html: htmlEmail(resetLink),
        headers: { 'X-Auto-Response-Suppress': 'All' }
      });

    console.log('ZOHO SMTP MESSAGE ACCEPTED:', result.messageId);

    return res.status(200).json({
      ok: true
    });

  } catch (error) {

    console.error('PASSWORD RESET SEND FAILED:', error.code || error.message);

    return res.status(500).json({
      error: 'Could not send reset email'
    });
  }
};
