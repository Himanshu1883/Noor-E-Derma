import nodemailer from "nodemailer"
import { Resend } from "resend"
import { invoiceFromOrder } from "@/lib/commerce/invoice"
import { renderInvoicePdf } from "@/lib/commerce/invoice-pdf"
import { ctaButton, emailLayout } from "@/lib/email/html"
import { buildOrderEmail, orderMailKindFromStatus, type OrderMailKind, type OrderMailSource } from "@/lib/email/order"
import { env } from "@/lib/env"
import { logger } from "@/lib/logger"
import { SITE_NAME } from "@/lib/seo"

type Attachment = { filename: string; content: Buffer; contentType?: string }

type Mail = {
  to: string
  subject: string
  html: string
  text?: string
  attachments?: Attachment[]
}

function textFromHtml(html: string) {
  return html.replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}

async function sendViaResend(mail: Mail) {
  const resend = new Resend(env.resendApiKey)
  const { error } = await resend.emails.send({
    from: env.mailFrom,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text ?? textFromHtml(mail.html),
    attachments: mail.attachments?.map((file) => ({
      filename: file.filename,
      content: file.content,
    })),
  })
  if (error) throw new Error(error.message)
}

function smtpTransport() {
  if (!env.smtpHost) return null
  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
  })
}

export async function sendMail(mail: Mail) {
  if (env.resendApiKey) {
    await sendViaResend(mail)
    return
  }
  const transport = smtpTransport()
  if (!transport) {
    logger.info("mail_console_fallback", { to: mail.to, subject: mail.subject })
    return
  }
  await transport.sendMail({
    from: env.mailFrom,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text ?? textFromHtml(mail.html),
    attachments: mail.attachments?.map((file) => ({
      filename: file.filename,
      content: file.content,
      contentType: file.contentType,
    })),
  })
}

export async function sendVerifyEmail(to: string, url: string) {
  await sendMail({
    to,
    subject: `Verify your ${SITE_NAME} account`,
    html: emailLayout({
      eyebrow: "Account",
      title: "Confirm your email",
      preheader: "Verify your NOOR E DERMA account to place orders.",
      body: `<p>Welcome. Confirm this address so you can place orders and track parcels.</p>${ctaButton(url, "Verify email")}<p>This link expires in 24 hours. If you did not create an account, you can ignore this email.</p>`,
    }),
  })
}

export async function sendResetEmail(to: string, url: string) {
  await sendMail({
    to,
    subject: `Reset your ${SITE_NAME} password`,
    html: emailLayout({
      eyebrow: "Account",
      title: "Password reset",
      preheader: "Choose a new password for your NOOR E DERMA account.",
      body: `<p>We received a request to reset your password.</p>${ctaButton(url, "Choose a new password")}<p>If you did not ask for this, you can ignore this email. The link expires in 60 minutes.</p>`,
    }),
  })
}

function asOrderSource(order: OrderMailSource | { toObject?: () => OrderMailSource }): OrderMailSource {
  if (order && "toObject" in order && typeof order.toObject === "function") return order.toObject()
  return order as OrderMailSource
}

async function invoiceAttachment(order: OrderMailSource) {
  try {
    const invoice = await invoiceFromOrder(order)
    const bytes = await renderInvoicePdf(invoice)
    return {
      filename: `NOOR-E-DERMA-Invoice-${order.orderNumber}.pdf`,
      content: Buffer.from(bytes),
      contentType: "application/pdf",
    } satisfies Attachment
  } catch (err) {
    logger.error("invoice_email_attach_failed", {
      orderNumber: order.orderNumber,
      err: err instanceof Error ? err.message : String(err),
    })
    return null
  }
}

export async function notifyOrder(
  orderInput: OrderMailSource | { toObject?: () => OrderMailSource },
  kind: OrderMailKind,
) {
  try {
    const order = asOrderSource(orderInput)
    if (!order.email) return
    const built = buildOrderEmail(order, kind)
    const attachments: Attachment[] = []
    if (built.attachInvoice) {
      const pdf = await invoiceAttachment(order)
      if (pdf) attachments.push(pdf)
    }
    await sendMail({
      to: order.email,
      subject: built.subject,
      html: built.html,
      attachments,
    })
  } catch (err) {
    logger.error("order_email_failed", { err: err instanceof Error ? err.message : String(err) })
  }
}

export async function notifyOrderStatus(orderInput: OrderMailSource | { toObject?: () => OrderMailSource }) {
  const order = asOrderSource(orderInput)
  const kind = orderMailKindFromStatus(order.status)
  if (!kind) return
  await notifyOrder(order, kind)
}
