# Ovesh Malpura Cyber Labs — Deployment Package

This archive is the complete website source package for GitHub + Vercel deployment. It contains the static public website, Vercel serverless API routes, backend libraries, admin files, configuration, and SEO/AEO/GEO content updates.

## Before deploying

1. Create/use a separate GitHub branch for preview testing (recommended: `pre-deployment-testing`).
2. Extract this ZIP and upload its **contents** to the repository root (do not upload the ZIP itself or create an extra nested folder).
3. In Vercel, use the existing project and deploy the testing branch as a Preview deployment.
4. Confirm the required environment variables are enabled for the Preview environment. Production-only variables are not automatically available to Preview.
5. Test public pages, API routes, authentication, email, storage, admin access and forms on the preview URL.
6. Merge to the production branch only after the preview tests pass.

## Source validation performed for this package

- All JavaScript files passed `node --check` using Node.js 22.16.0.
- `vercel.json` parsed as valid JSON.
- `sitemap.xml` parsed as valid XML and contains 26 URLs.
- The upload-experience JavaScript regex syntax defect was corrected; its progress matcher now uses valid regular-expression escapes.
- The archive was created and ZIP integrity-tested.

## Not claimed as tested

- No Vercel deployment was performed.
- No live API, Firebase, Firestore, Backblaze B2, SMTP, authentication, admin or upload/download transaction was executed.
- No production environment variables or credentials are included in this ZIP. Configure them in Vercel; never commit secrets.
- No live Google/Bing indexing, rankings, traffic or AI citations are guaranteed.

This is a source package prepared for deployment and preview validation, not proof that external services are configured or that end-to-end production tests have passed.
