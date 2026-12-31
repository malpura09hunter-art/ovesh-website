const nodemailer = require('nodemailer');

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

const RETRYABLE_ERROR_CODES = new Set(['ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'ECONNRESET', 'EDNS']);

async function sendWithOneRetry(transport, mailOptions) {
  let info;
  try {
    info = await transport.sendMail(mailOptions);
  } catch (err) {
    if (RETRYABLE_ERROR_CODES.has(err.code)) {
      info = await transport.sendMail(mailOptions);
    } else {
      throw err;
    }
  }
  const accepted = Array.isArray(info?.accepted) ? info.accepted : [];
  const rejected = Array.isArray(info?.rejected) ? info.rejected : [];
  if (!accepted.length || rejected.length) {
    throw Object.assign(new Error('Email provider rejected recipient'), { code: 'SMTP_REJECTED' });
  }
  return info;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = async function handler(req, res) {
  // Restrict CORS to official origins only
  const allowedOrigins = [
    'https://oveshmalpura.tech',
    'https://www.oveshmalpura.tech',
    'https://malpuraovesh.vercel.app'
  ];
  const origin = String(req.headers.origin || '');
  const allowOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', allowOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Vary', 'Origin');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Vary', 'Origin');

  try {
    let body = req.body || {};
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (_) { return res.status(400).json({ error: 'Invalid JSON request body' }); }
    }
    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 180);
    const company = String(body.company || '').trim().slice(0, 120);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const enquiryType = String(body.enquiryType || '').trim().slice(0, 80);
    const serviceInterest = String(body.serviceInterest || '').trim().slice(0, 80);
    const budget = String(body.budget || '').trim().slice(0, 60);
    const timeline = String(body.timeline || '').trim().slice(0, 40);
    const message = String(body.message || '').trim().slice(0, 4000);
    const privacyConsent = !!body.privacyConsent;

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: 'Full name is required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Valid email is required' });
    }
    if (!enquiryType) {
      return res.status(400).json({ error: 'Enquiry type is required' });
    }
    // Detailed message is optional; empty values are accepted and handled safely
    if (!privacyConsent) {
      return res.status(400).json({ error: 'Privacy consent is required' });
    }

    // Basic rate-limit style guard (optional, in-memory is weak on serverless)
    // Prefer Vercel/Upstash rate limiting in production.

    const toCompany = String(process.env.CONTACT_TO || 'team.oveshmalpuracyberlabs@protonmail.com').trim();
    const from = String(process.env.ZOHO_USER || 'info.oveshmalpuracyberlab@zohomail.in').trim();

    const textBody = [
      'New website enquiry',
      '-------------------',
      'Name: ' + fullName,
      'Email: ' + email,
      company ? 'Company: ' + company : null,
      phone ? 'Phone: ' + phone : null,
      'Enquiry type: ' + enquiryType,
      serviceInterest ? 'Service interest: ' + serviceInterest : null,
      budget ? 'Budget: ' + budget : null,
      timeline ? 'Timeline: ' + timeline : null,
      '',
      message,
      '',
      'Source: ' + (body.source || 'contact-page'),
      'Page: ' + (body.page || ''),
      'Submitted: ' + (body.submittedAt || new Date().toISOString())
    ].filter(Boolean).join('\n');

    const htmlBody = `
      <h2>New website enquiry</h2>
      <p><strong>Name:</strong> ${escapeHtml(fullName)}<br>
      <strong>Email:</strong> ${escapeHtml(email)}<br>
      ${company ? '<strong>Company:</strong> ' + escapeHtml(company) + '<br>' : ''}
      ${phone ? '<strong>Phone:</strong> ' + escapeHtml(phone) + '<br>' : ''}
      <strong>Enquiry type:</strong> ${escapeHtml(enquiryType)}<br>
      ${serviceInterest ? '<strong>Service:</strong> ' + escapeHtml(serviceInterest) + '<br>' : ''}
      ${budget ? '<strong>Budget:</strong> ' + escapeHtml(budget) + '<br>' : ''}
      ${timeline ? '<strong>Timeline:</strong> ' + escapeHtml(timeline) + '<br>' : ''}
      </p>
      <hr>
      <p style="white-space:pre-wrap;">${escapeHtml(message)}</p>
    `;

    const transport = getTransporter();
    await sendWithOneRetry(transport, {
      from: `"Ovesh Malpura Cyber Labs" <${from}>`,
      to: toCompany,
      replyTo: email,
      subject: `[Enquiry] ${enquiryType}${serviceInterest ? ' — ' + serviceInterest : ''} — ${fullName}`,
      text: textBody,
      html: htmlBody
    });

    // Optional confirmation to the visitor
    let confirmationSent = false;
    try {
      await sendWithOneRetry(transport, {
        from: `"Ovesh Malpura Cyber Labs" <${from}>`,
        to: email,
        subject: 'We received your enquiry — Ovesh Malpura Cyber Labs',
        text: `Hi ${fullName},\n\nThank you for contacting Ovesh Malpura Cyber Labs. We have received your enquiry regarding ${enquiryType} and will reply as soon as possible.\n\n— Ovesh Malpura Cyber Labs\nhttps://oveshmalpura.tech/`
      });
      confirmationSent = true;
    } catch (confirmErr) {
      console.warn('Confirmation email failed:', confirmErr.message);
    }

    return res.status(200).json({ ok: true, message: 'Enquiry received', confirmationSent });
  } catch (err) {
    console.error('Contact API error:', err);
    return res.status(500).json({ error: 'Unable to send enquiry right now. Please email info.oveshmalpuracyberlab@zohomail.in directly.' });
  }
};
