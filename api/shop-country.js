'use strict';

// Vercel provides the visitor's country code on incoming requests when
// geolocation headers are available. No IP address is stored or returned.
module.exports = function shopCountry(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const raw = String(req.headers['x-vercel-ip-country'] || '').trim().toUpperCase();
  const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Vary', 'x-vercel-ip-country');
  return res.status(200).json({ country });
};
