'use strict';

// Consolidated mail/public utility endpoint. Existing public API URLs are
// preserved by vercel.json rewrites so client code does not need to change.
const sendReset = require('../lib/send-reset-handler');
const sendWelcome = require('../lib/send-welcome-handler');
const sendContact = require('../lib/contact-handler');

module.exports = async function accountMailHandler(req, res) {
  const handler = String(req.query?.handler || '');
  if (handler === 'reset') return sendReset(req, res);
  if (handler === 'welcome') return sendWelcome(req, res);
  if (handler === 'contact') return sendContact(req, res);
  if (handler === 'country') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ error: 'Method not allowed' });
    }
    const raw = String(req.headers['x-vercel-ip-country'] || '').trim().toUpperCase();
    const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('Vary', 'x-vercel-ip-country');
    return res.status(200).json({ country });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(404).json({ error: 'Unknown mail operation.' });
};
