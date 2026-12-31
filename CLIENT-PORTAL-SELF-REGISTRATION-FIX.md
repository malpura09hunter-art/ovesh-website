# Client Portal self-registration fix

## What changed
- Replaced the disabled "Create account" placeholder in `client-access.html` with a working registration form.
- Added full name, email, password, and password confirmation fields.
- Added email/password registration through Firebase Authentication.
- Added Google sign-up through the existing Firebase Google provider.
- Creates/updates the signed-in user's own `users/{uid}` profile document with basic profile fields and `role: client`.
- Redirects successful registration/sign-in to `/dashboard.html`.

## Separation and security
- This uses the existing Client Portal Firebase Authentication and Firestore `users` collection.
- It does not call OV CLOUD access-request routes, `client_accounts`, OV CLOUD APIs, Backblaze, or OV CLOUD workspace logic.
- The ZIP's existing `admin/firestore.rules` already permits a signed-in user to create their own `/users/{uid}` document and restricts other users' documents. No rules were loosened.
- Admin status remains separately determined by the `admins/{uid}` collection; a self-registered account does not become an admin.

## Deployment checks required
- In Firebase Authentication, enable Email/Password sign-in. Google sign-in must also be enabled if Google registration is desired.
- Ensure the production domain is listed under Firebase Authentication authorized domains.
- Test registration and sign-in on the deployed HTTPS domain. Opening the HTML as a local `file://` URL is not a valid Firebase deployment test.
- No GitHub commit or deployment was made by this ZIP-only change.
