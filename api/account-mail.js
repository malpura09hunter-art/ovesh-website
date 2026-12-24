'use strict';

// Shared mail endpoint: legacy public URLs are preserved by vercel.json rewrites.
// The implementation handlers remain separate modules so their existing behavior
// and security checks are unchanged while Hobby deploys only one function.
const sendReset = require('../lib/send-reset-handler');
const sendWelcome = require('../lib/send-welcome-handler');

module.exports = async function accountMailHandler(req, res) {
  const handler = String(req.query?.handler || '');
  if (handler === 'reset') return sendReset(req, res);
  if (handler === 'welcome') return sendWelcome(req, res);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(404).json({ error: 'Unknown mail operation.' });
};
