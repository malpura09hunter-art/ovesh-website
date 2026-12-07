const crypto = require('crypto');
const path = require('path');
const {
  S3Client, ListObjectVersionsCommand, HeadObjectCommand, PutObjectCommand, DeleteObjectCommand
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const QUOTA_BYTES = 10 * 1024 * 1024 * 1024;
const MAX_SINGLE_PUT_BYTES = 5 * 1024 * 1024 * 1024;

function readSession(req) {
  const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.indexOf('=');
    return i < 0 ? [x, ''] : [x.slice(0, i), decodeURIComponent(x.slice(i + 1))];
  }));
  const token = cookies.ovesh_cloud_session || String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const [payload, signature] = String(token).split('.');
  const secret = process.env.OVESH_CLOUD_SESSION_SECRET || process.env.OVESH_CLOUD_PASSWORD;
  if (!payload || !signature || !secret) throw Object.assign(new Error('Sign in to OV CLOUD on this device first.'), { statusCode: 401 });
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw Object.assign(new Error('Your OV CLOUD session is invalid. Sign in again.'), { statusCode: 401 });
  let data;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { throw Object.assign(new Error('Your OV CLOUD session is invalid.'), { statusCode: 401 }); }
  if (!data.exp || Date.now() > Number(data.exp)) throw Object.assign(new Error('Your OV CLOUD session has expired. Sign in again.'), { statusCode: 401 });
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
  const clean = String(value || '').normalize('NFKC').replace(/[\\/]+/g, '_').replace(/[^a-zA-Z0-9._ -]/g, '_').trim().replace(/\s+/g, ' ').slice(0, 100);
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
    '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp',
    '.pdf':'application/pdf','.txt':'text/plain','.md':'text/markdown','.csv':'text/csv',
    '.json':'application/json','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.mp4':'video/mp4','.mov':'video/quicktime','.mp3':'audio/mpeg','.wav':'audio/wav',
    '.zip':'application/zip'
  })[ext] || 'application/octet-stream';
}

async function listKeyVersions(s3, bucket, key) {
  let keyMarker, versionIdMarker;
  const versions = [];
  do {
    const page = await s3.send(new ListObjectVersionsCommand({
      Bucket: bucket, Prefix: key, KeyMarker: keyMarker,
      VersionIdMarker: versionIdMarker, MaxKeys: 1000
    }));
    for (const item of page.Versions || []) if (item.Key === key) versions.push({
      versionId: item.VersionId, size: Number(item.Size || 0)
    });
    for (const item of page.DeleteMarkers || []) if (item.Key === key) versions.push({
      versionId: item.VersionId, size: 0, deleteMarker: true
    });
    keyMarker = page.IsTruncated ? page.NextKeyMarker : undefined;
    versionIdMarker = page.IsTruncated ? page.NextVersionIdMarker : undefined;
  } while (keyMarker || versionIdMarker);
  return versions;
}

async function getUsage(s3, bucket, uid) {
  const prefix = `users/${uid}/`;
  let keyMarker, versionIdMarker, usedBytes = 0, fileCount = 0;
  do {
    const page = await s3.send(new ListObjectVersionsCommand({
      Bucket: bucket, Prefix: prefix, KeyMarker: keyMarker,
      VersionIdMarker: versionIdMarker, MaxKeys: 1000
    }));
    for (const item of page.Versions || []) {
      const key = String(item.Key || '');
      if (!key || key.endsWith('/.ovesh-folder')) continue;
      usedBytes += Number(item.Size || 0);
      fileCount += 1;
    }
    keyMarker = page.IsTruncated ? page.NextKeyMarker : undefined;
    versionIdMarker = page.IsTruncated ? page.NextVersionIdMarker : undefined;
  } while (keyMarker || versionIdMarker);
  return {
    quotaBytes: QUOTA_BYTES, usedBytes,
    remainingBytes: Math.max(0, QUOTA_BYTES - usedBytes), fileCount
  };
}
