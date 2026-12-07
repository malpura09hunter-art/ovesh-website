# OV CLOUD PC Backup for Windows

A Windows desktop backup agent that lets a signed-in OV CLOUD owner select **any local folder** using the native Windows folder picker. It watches selected folders and uploads new or changed files to:

`OV CLOUD / PC BACKUP AUTO / <selected-folder-name> / <relative-file-path>`

## Safety and quota behaviour

- The application uses the existing OV CLOUD owner session cookie; the API validates its HMAC signature, expiry, and configured owner username. The desktop app does not store the cloud password or Backblaze credentials.
- The API signs short-lived Backblaze B2 upload URLs. File bytes travel directly from the PC to B2, not through a Vercel Function.
- Both PC Backup and the regular OV CLOUD Backblaze upload API check a **10 GB (10,000,000,000-byte) bucket-wide cap** before authorising a new file upload. All objects and retained versions in the configured B2 bucket count toward it, not just this PC backup.
- Re-uploading a changed file creates a new Backblaze object version at the same deterministic key. Every retained version is counted against the 10 GB quota. Backblaze keeps old versions by default, so repeated edits consume quota until old versions are removed by a lifecycle rule or manually in B2.
- A single PUT is limited to 5 GiB. Larger files need a future multipart-upload implementation.
- Removing a folder from the app only stops monitoring it. It does not delete the cloud copy.
- Deleting a local file does not delete the cloud copy.
- Symlinks are not followed.
- The app starts with Windows and can remain in the system tray. Transient upload errors receive bounded automatic retries; removing a watched folder cancels its queued uploads.

## Requirements

- Windows 10/11 x64
- Electron 45 stable runtime and electron-builder 26 stable toolchain
- Node.js 20 or newer for development
- Existing OV CLOUD owner sign-in and a working `ovesh_cloud_session` cookie
- Existing Vercel API environment variables: `OVESH_CLOUD_SESSION_SECRET` (or `OVESH_CLOUD_PASSWORD`), `B2_ENDPOINT`, `B2_REGION`, `B2_BUCKET`, `B2_KEY_ID`, and `B2_APPLICATION_KEY`

## Development

From this directory:

```bash
npm install
npm start
```

Use **Sign in to OV CLOUD** and complete the existing OV CLOUD login in the sign-in window. Then choose folders with **Add folder**.

## Build the Windows installer

```bash
npm run dist:win
```

The NSIS installer is written to `dist/`.

## Important release checks

1. Test sign-in and session expiry against the production OV CLOUD login before distributing.
2. Confirm the Backblaze application key is restricted to the intended bucket and permissions.
3. Confirm this configured B2 bucket is the only bucket using the account's free 10 GB allowance. This endpoint counts every object version in the configured bucket, including other OV CLOUD files.
4. Test quota exhaustion, interrupted uploads, external-drive removal, and app restart. The 10 GB application cap is a software guardrail; also set a Backblaze storage spending cap in the B2 console as an independent billing safeguard. Configure a lifecycle rule only after choosing how long you want old file versions retained.
5. Sign and code-sign the Windows installer before public distribution.
6. Add multipart uploads for files larger than 5 GiB before claiming support for them.

This first implementation is an owner-account backup agent. It intentionally uses the existing owner session flow; multi-user client-account support requires a separate Firebase ID-token authentication design and must not reuse the owner's session.
