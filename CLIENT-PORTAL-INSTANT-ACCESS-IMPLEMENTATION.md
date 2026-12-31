# Client Portal instant-access implementation

## Behaviour
- New clients can register with email/password or Google from `client-access.html`.
- Registration creates the Firebase Authentication identity and the client's own `users/{uid}` profile.
- Successful registration immediately redirects to `/dashboard.html`; no owner approval or OV CLOUD provisioning is involved.
- Existing users can sign in and are routed to the same Client Portal dashboard.
- The page now explains instant access and removes OV CLOUD access-request links from the Client Portal entry screen.

## Separation
- Client Portal continues to use its Firebase Authentication + `users/{uid}` profile flow.
- No `client_accounts`, OV CLOUD API, Backblaze, OV CLOUD workspace, or OV CLOUD approval flow is used by Client Portal registration.
- `client-login.html` and OV CLOUD authentication flow are left unchanged.
- `admin/firestore.rules` is unchanged. Admin identity remains based on the protected `admins/{uid}` collection, not a client-editable profile role.

## Checks
- Confirmed the Client Portal registration handler calls Firebase `createUserWithEmailAndPassword` and creates the profile before redirecting.
- Confirmed the dashboard checks Firebase Authentication and sends signed-out users back to `client-access.html`.
- Confirmed no OV CLOUD access-request URL remains in `client-access.html`.
- No serverless functions or dependencies added.

## Firebase deployment requirements
- Enable Email/Password in Firebase Authentication.
- Enable Google provider if Google sign-up is wanted.
- Add `oveshmalpura.tech` (and any preview domain used for testing) to Firebase Authentication authorized domains.
- Deploy the ZIP and test over HTTPS; local `file://` testing is not a valid Firebase auth test.

This is a ZIP-only change. No GitHub commit or Vercel deployment was performed.
