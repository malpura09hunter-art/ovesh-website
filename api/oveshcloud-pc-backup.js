const crypto = require('crypto');
const path = require('path');
const {
  S3Client,
  ListObjectVersionsCommand,
  ListObjectsV2Command,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const QUOTA_BYTES = 10_000_000_000;
const MAX_SINGLE_PUT_BYTES = 5 * 1024 * 1024 * 1024;

function readSession(req) {
  const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.indexOf('=');
    return i < 0 ? [x, ''] : [x.slice(0, i), decodeURIComponent(x.slice(i + 1))];
  }));
  const token = cookies.ovesh_cloud_session || String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const [payload, signature] = String(token).split('.');
  const secret = process.env.OVESH_CLOUD_SESSION_SECRET || process.env.OVESH_CLOUD_PASSWORD;
  if (!payload || !signature || !secret) {
    throw Object.assign(new Error('Sign in to OV CLOUD on this device first.'), { statusCode: 401 });
  }
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw Object.assign(new Error('Your OV CLOUD session is invalid. Sign in again.'), { statusCode: 401 });
  }
  let data;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); }
  catch { throw Object.assign(new Error('Your OV CLOUD session is invalid.'), { statusCode: 401 }); }
  if (data.u !== (process.env.OVESH_CLOUD_USERNAME || 'OVESH')) {
    throw Object.assign(new Error('This OV CLOUD account is not authorised for PC Backup.'), { statusCode: 403 });
  }
  if (!data.exp || Date.now() > Number(data.exp)) {
    throw Object.assign(new Error('Your OV CLOUD session has expired. Sign in again.'), { statusCode: 401 });
  }
  return { uid: String(data.u || 'OVESH').replace(/[^a-zA-Z0-9._-]/g, '_') };
}

function storageConfig() {
  const endpoint = String(process.env.B2_ENDPOINT || '').trim().replace(/\/$/, '');
  const region = String(process.env.B2_REGION || '').trim();
  const bucket = String(process.env.B2_BUCKET || '').trim();
  const accessKeyId = String(process.env.B2_KEY_ID || '').trim();
  const secretAccessKey = String(process.env.B2_APPLICATION_KEY || '').trim();
  if (![endpoint, region, bucket, accessKeyId, secretAccessKey].every(Boolean)) {
    throw Object.assign(new Error('OV CLOUD storage is not configured.'), { statusCode: 503 });
  }
  return {
    bucket,
    s3: new S3Client({
      region, endpoint, forcePathStyle: false,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: { accessKeyId, secretAccessKey }
    })
  };
}

function safeSegment(value, fallback) {
  // S3 object keys are UTF-8: preserve real file names (including non-English text)
  // while removing path separators and control characters.
  const clean = String(value || '').normalize('NFC')
    .replace(/[\\/]+/g, '_')
    .replace(/[\u0000-\u001f\u007f]/g, '_')
    .trim().slice(0, 255);
  if (!clean || clean === '.' || clean === '..') return fallback;
  return clean;
}

function safeRelativePath(value) {
  const raw = String(value || '').replace(/\\/g, '/');
  const parts = raw.split('/');
  if (!raw || raw.startsWith('/') || parts.some(p => !p || p === '.' || p === '..' || p.includes(':'))) {
    throw Object.assign(new Error('The selected file path is invalid.'), { statusCode: 400 });
  }
  return parts.map(p => safeSegment(p, 'file')).join('/');
}

function contentTypeFor(name) {
  const ext = path.extname(name).toLowerCase();
  return ({
    '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.gif':'image/gif', '.webp':'image/webp',
    '.pdf':'application/pdf', '.txt':'text/plain', '.md':'text/markdown', '.csv':'text/csv',
    '.json':'application/json', '.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.mp4':'video/mp4', '.mov':'video/quicktime', '.mp3':'audio/mpeg', '.wav':'audio/wav',
    '.zip':'application/zip'
  })[ext] || 'application/octet-stream';
}

async function ensureBackupRoot(s3, bucket, uid) {
  const key = `users/${uid}/PC BACKUP AUTO/.ovesh-folder`;
  try {
    await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  } catch (error) {
    if (error?.name !== 'NotFound' && error?.name !== 'NoSuchKey' && error?.$metadata?.httpStatusCode !== 404) throw error;
    await s3.send(new PutObjectCommand({
      Bucket: bucket, Key: key, Body: Buffer.from(''),
      ContentType: 'application/x-ovesh-folder'
    }));
  }
}

async function getUsage(s3, bucket) {
  let keyMarker, versionIdMarker, usedBytes = 0, fileCount = 0;
  do {
    const page = await s3.send(new ListObjectVersionsCommand({
      Bucket: bucket,
      KeyMarker: keyMarker,
      VersionIdMarker: versionIdMarker,
      MaxKeys: 1000
    }));
    for (const item of page.Versions || []) {
      const key = String(item.Key || '');
      if (!key || key.endsWith('/.ovesh-folder')) continue;
      usedBytes += Number(item.Size || 0);
      fileCount += 1;
    }
    if (!page.IsTruncated) break;
    keyMarker = page.NextKeyMarker;
    versionIdMarker = page.NextVersionIdMarker;
  } while (keyMarker || versionIdMarker);

  return {
    quotaBytes: QUOTA_BYTES,
    usedBytes,
    remainingBytes: Math.max(0, QUOTA_BYTES - usedBytes),
    fileCount
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed.' });

  try {
    const user = readSession(req);
    const { bucket, s3 } = storageConfig();
    const body = req.body || {};

    if (body.action === 'status') {
      await ensureBackupRoot(s3, bucket, user.uid);
      const storage = await getUsage(s3, bucket);
      return res.status(200).json({ ok: true, storage, backupRoot: 'PC BACKUP AUTO' });
    }


    if (body.action === 'list') {
      const prefix = `users/${user.uid}/PC BACKUP AUTO/`;
      let continuationToken; const files = [];
      do {
        const page = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: continuationToken, MaxKeys: 1000 }));
        for (const item of page.Contents || []) {
          const key = String(item.Key || '');
          if (!key || key.endsWith('/.ovesh-folder')) continue;
          const relative = key.slice(prefix.length).split('/');
          const folder = relative.shift() || 'PC';
          const relativePath = relative.join('/');
          const name = relative[relative.length - 1] || folder;
          files.push({ objectKey:key, folder, relativePath, name, size:Number(item.Size||0), lastModified:item.LastModified||null });
        }
        continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (continuationToken);
      files.sort((a,b)=>String(b.lastModified||'').localeCompare(String(a.lastModified||'')));
      const storage = await getUsage(s3,bucket);
      return res.status(200).json({ok:true,files,storage});
    }

    if (body.action === 'download') {
      const objectKey = String(body.objectKey || '');
      if (!objectKey.startsWith(`users/${user.uid}/PC BACKUP AUTO/`) || objectKey.includes('..')) {
        return res.status(403).json({ok:false,error:'Backup object access denied.'});
      }
      const command = new GetObjectCommand({Bucket:bucket,Key:objectKey,ResponseContentDisposition:`attachment; filename="${path.basename(objectKey).replace(/["\\\\]/g,'_')}"`});
      return res.status(200).json({ok:true,downloadUrl:await getSignedUrl(s3,command,{expiresIn:900})});
    }

    if (body.action === 'presign') {
      const size = Number(body.size);
      if (!Number.isSafeInteger(size) || size < 0) {
        return res.status(400).json({ ok: false, error: 'Invalid file size.' });
      }
      if (size > MAX_SINGLE_PUT_BYTES) {
        return res.status(413).json({ ok: false, code: 'FILE_TOO_LARGE', error: 'This file is larger than the 5 GB single-upload limit.' });
      }

      const folder = safeSegment(body.folderName, 'Selected folder');
      const relativePath = safeRelativePath(body.relativePath);
      const objectKey = `users/${user.uid}/PC BACKUP AUTO/${folder}/${relativePath}`;
      const storage = await getUsage(s3, bucket);

      // B2 retains previous versions of overwritten objects. Count the complete
      // incoming version so the quota reflects actual stored bytes, not just latest files.
      if (storage.usedBytes + size > QUOTA_BYTES) {
        return res.status(413).json({
          ok: false,
          code: 'STORAGE_QUOTA_EXCEEDED',
          error: 'The configured OV CLOUD storage bucket has reached its 10 GB limit. Remove cloud data to make space.',
          storage
        });
      }

      const contentType = contentTypeFor(relativePath);
      const command = new PutObjectCommand({ Bucket: bucket, Key: objectKey, ContentType: contentType });
      const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 900 });
      return res.status(200).json({
        ok: true, uploadUrl, objectKey, contentType, expectedSize: size, expiresIn: 900, storage
      });
    }

    if (body.action === 'verify') {
      const objectKey = String(body.objectKey || '');
      const expectedSize = Number(body.size);
      if (!objectKey.startsWith(`users/${user.uid}/PC BACKUP AUTO/`) || objectKey.includes('..')) {
        return res.status(403).json({ ok: false, error: 'Backup object access denied.' });
      }
      if (!Number.isSafeInteger(expectedSize) || expectedSize < 0) {
        return res.status(400).json({ ok: false, error: 'Invalid expected file size.' });
      }
      const head = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }));
      const actualSize = Number(head.ContentLength || 0);
      if (actualSize !== expectedSize) {
        return res.status(409).json({ ok: false, error: 'Uploaded file size verification failed.' });
      }
      // Presign already performed the bucket-wide quota scan. Keep verification to a
      // single-object HEAD so large folder backups do not rescan the whole bucket twice per file.
      return res.status(200).json({ ok: true, verified: true, objectKey, size: actualSize });
    }

    return res.status(400).json({ ok: false, error: 'Unknown PC backup action.' });
  } catch (error) {
    console.error('OV CLOUD PC BACKUP AUTO:', error);
    const status = Number(error?.statusCode) || 500;
    const message = status >= 500
      ? 'OV CLOUD could not complete this backup request. Try again later.'
      : String(error.message || 'Request failed.');
    return res.status(status).json({ ok: false, error: message });
  }
};
