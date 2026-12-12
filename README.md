# NOOR E DERMA

Next.js (App Router) + TypeScript design draft for the NOOR E DERMA landing page and product pages.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Switch **Variant A** / **Variant C** from the Draft v2 pill.

```bash
npm run build
npm start
```

## Razorpay production setup

1. In the hosting provider's Production environment, set `APP_URL=https://www.noorederma.com`, `RAZORPAY_KEY_ID` to the live Key ID, `RAZORPAY_KEY_SECRET` to its matching secret, and `RAZORPAY_WEBHOOK_SECRET` to a separate random value generated in your password manager. Keep both secrets server-side. Use separate test credentials, webhook secret and database for development and previews.
2. Deploy this revision with your existing MongoDB deployment. Checkout creates a pending order and applies stock changes after payment capture or COD confirmation. Standalone MongoDB is supported. Vercel Production requires an `rzp_live_` key. Vercel Preview requires an `rzp_test_` key. Local development defaults to test keys. To enable real payments on localhost, set `RAZORPAY_LOCAL_LIVE=true` in `.env.development.local`, use a loopback `APP_URL`, and configure a separate local database and webhook secret. Outside Vercel, the app uses `NODE_ENV` to identify production.
3. In the Razorpay Dashboard select Live Mode, then **Account & Settings → Payments Capture → Automatic Capture** and choose **Auto-capture all payments**. The store confirms the order once capture succeeds. [Capture settings](https://razorpay.com/docs/payments/payments/capture-settings/)
4. Under **Account & Settings → Website and app settings → Webhooks**, create an enabled webhook using the fields below. The URL must accept public HTTPS POST requests directly. [Webhook setup](https://razorpay.com/docs/webhooks/setup-edit-payments/)

| Dashboard field | Value |
| --- | --- |
| Webhook URL | `https://www.noorederma.com/api/payments/razorpay/webhook` |
| Secret | The same value as `RAZORPAY_WEBHOOK_SECRET` |
| Active Events | `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed` |
| Alert Email | A monitored operations inbox |

5. In the store's **Admin → Settings → Payments**, enable **Checkout enabled** and **Pay online (Razorpay)** and save. Place one small live purchase. Match the Razorpay payment ID and amount to the store order, confirm a successful webhook delivery, and check that the store shows **Paid / Confirmed** and deducts stock once.
6. If a capture arrives after cancellation or checkout expiry, the store records **Paid / Cancelled** and holds fulfillment. Review the payment and resolve it with the customer. Initiate any required refund in Razorpay. Admin Orders shows failed payment attempts and refund outcomes. Processed refunds are counted once per refund ID. A full refund of the captured payment marks the order refunded. Partial refunds preserve its fulfillment status.
