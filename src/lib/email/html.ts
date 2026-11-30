import { SITE_EMAIL, SITE_NAME, SITE_ORIGIN, SITE_TAGLINE } from "@/lib/seo"

const LOGO = `${SITE_ORIGIN}/assets/logo-nd-mark.png`

export function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function emailLayout(opts: {
  preheader?: string
  title: string
  eyebrow?: string
  body: string
  footerNote?: string
}) {
  const preheader = opts.preheader || opts.title
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background:#f3ead6;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ead6;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fffbf2;border-radius:24px;overflow:hidden;border:1px solid #efe2c6;">
          <tr><td style="height:6px;background:#b8860b;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td style="padding:28px 32px 8px;text-align:center;">
              <img src="${LOGO}" alt="${esc(SITE_NAME)}" height="52" style="height:52px;width:auto;border:0;" />
              <p style="margin:10px 0 0;font-family:Arial,Helvetica,sans-serif;letter-spacing:.32em;font-size:11px;color:#8a6212;">${esc(SITE_NAME)}</p>
              <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:13px;color:#6b5a3a;">${esc(SITE_TAGLINE)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 36px 0;">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;letter-spacing:.22em;text-transform:uppercase;font-size:11px;color:#8a6212;">${esc(opts.eyebrow || "NOOR E DERMA")}</p>
              <h1 style="margin:8px 0 0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.2;color:#2e2210;">${esc(opts.title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 36px 8px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#2e2210;">
              ${opts.body}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 36px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#6b5a3a;border-top:1px solid #efe2c6;">
              ${opts.footerNote || ""}
              <p style="margin:16px 0 8px;letter-spacing:.18em;text-transform:uppercase;font-size:10px;color:#8a6212;">Terms &amp; conditions</p>
              <p style="margin:0 0 10px;">By placing an order you agree to our Terms of service. You must be 18 or older (or shop with a parent or guardian). Product claims follow on-pack copy — always patch-test if skin is sensitive. Personal-care products are hygiene-sensitive; opened skincare is not returned. We replace wrong or damaged parcels when you write within 72 hours of delivery with photos and your order ID.</p>
              <p style="margin:0 0 10px;">
                <a href="${SITE_ORIGIN}/policies/terms" style="color:#8a6212;">Terms</a>
                &nbsp;·&nbsp;
                <a href="${SITE_ORIGIN}/policies/refund" style="color:#8a6212;">Refunds</a>
                &nbsp;·&nbsp;
                <a href="${SITE_ORIGIN}/policies/shipping" style="color:#8a6212;">Shipping</a>
                &nbsp;·&nbsp;
                <a href="${SITE_ORIGIN}/policies/privacy" style="color:#8a6212;">Privacy</a>
              </p>
              <p style="margin:18px 0 0;font-size:11px;color:#8a6212;">${esc(SITE_NAME)} · <a href="mailto:${SITE_EMAIL}" style="color:#8a6212;">${SITE_EMAIL}</a> · <a href="${SITE_ORIGIN}" style="color:#8a6212;">www.noorederma.com</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function ctaButton(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 8px;">
    <tr>
      <td style="border-radius:999px;background:#8a6212;">
        <a href="${esc(href)}" style="display:inline-block;padding:12px 22px;font-family:Arial,Helvetica,sans-serif;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#fffbf2;text-decoration:none;">${esc(label)}</a>
      </td>
    </tr>
  </table>`
}
