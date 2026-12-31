# Shop Enquiry & Customer Communication Update

## Implemented in this source package

- Keeps the existing Shop catalogue, country-based pricing, cart, authenticated checkout, Firebase `service_requests` collection, Client Service Agreement, and separate quotation/payment process.
- After the existing Firebase request is saved, `/api/send-shop-confirmation` verifies the signed-in Firebase user and checks that the saved request belongs to that user.
- Sends a personalised customer welcome/receipt email with the enquiry reference, selected services, estimate, next steps, Client Service Agreement PDF, and the preferred LinkedIn call-to-action: **Contact Ovesh on LinkedIn**.
- Sends a separate owner notification to `team.oveshmalpuracyberlabs@protonmail.com` with customer name, account email, phone, country, selected services, line-item estimates, total, project requirements, agreement acknowledgement, and a reply-to address set to the customer.
- Records customer and owner email delivery status on the matching Firestore service request. Existing confirmation email status fields are retained for compatibility. Already-sent emails are not sent again on a normal retry.
- Adds the LinkedIn CTA and business email alternative to the successful enquiry screen.
- Uses the existing LinkedIn profile: https://www.linkedin.com/in/ovesh-malpura/
- Extends agreement PDF currency formatting to INR, USD, GBP, CAD and AUD.

## Owner notification recipient

The server uses `SHOP_ENQUIRY_TO` when configured; otherwise it defaults to `team.oveshmalpuracyberlabs@protonmail.com`. The destination is server-side and is not accepted from browser input.

## Vercel environment variables

The existing Zoho SMTP credentials and Firebase server credentials must remain configured in Vercel. Verify these variable names are present in the appropriate environments (Production and Preview as required by your test process):

- `ZOHO_USER` — verified sender mailbox
- `ZOHO_APP_PASSWORD` — Zoho app password (never commit or share it)
- `ZOHO_SMTP_HOST` — normally `smtp.zoho.in`
- `ZOHO_SMTP_PORT` — normally `465`
- `ZOHO_SMTP_SECURE` — `true`
- `FIREBASE_WEB_API_KEY` — Firebase Web API key used by the existing authenticated email endpoint
- Firebase Admin credentials used by `api/shop-agreement.js` (`FIREBASE_SERVICE_ACCOUNT_JSON`, or the supported individual credential variables in that file)
- `SHOP_ENQUIRY_TO` — optional; if set, use `team.oveshmalpuracyberlabs@protonmail.com`
- `SITE_URL` — `https://oveshmalpura.tech`

Do not add real secrets to `.env.example`, GitHub, or the ZIP. Existing Vercel environment variables are not changed by this package.

## Important workflow detail

Adding a service to the cart does not send an email. The owner notification and customer welcome email are triggered only after the customer submits the checkout form and the Firebase service request has been saved successfully. This avoids notifications for abandoned or accidental carts.

## Verification performed

- JavaScript syntax checks (`node --check`) for project JavaScript files.
- JSON validation for `vercel.json` and `package.json`.
- ZIP integrity check.
- Static checks for the LinkedIn CTA, owner recipient, customer welcome email, request ownership check, and delivery-status fields.

## Not live-tested

No email was sent and no live Firebase or Vercel deployment was performed during packaging. Successful delivery still depends on the existing Vercel SMTP/Firebase environment variables, Firebase permissions, and the configured Zoho sender account. Test first in a Vercel Preview deployment with a controlled enquiry before promoting to Production.
