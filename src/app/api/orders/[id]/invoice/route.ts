import mongoose from "mongoose"
import { NextResponse } from "next/server"
import { ApiError, withHandler } from "@/lib/api"
import { getSessionLite } from "@/lib/auth/session"
import { invoiceFromOrder } from "@/lib/commerce/invoice"
import { renderInvoicePdf } from "@/lib/commerce/invoice-pdf"
import { canIssueInvoice, canViewOrder } from "@/lib/commerce/order-access"
import { connectDb } from "@/lib/db"
import { Order } from "@/models/Order"

export const runtime = "nodejs"

export const GET = withHandler(async (request, context) => {
  const { id } = await (context as { params: Promise<{ id: string }> }).params
  const url = new URL(request.url)
  const phone = url.searchParams.get("phone") ?? ""
  const preview = url.searchParams.get("preview") === "1" || url.searchParams.get("inline") === "1"
  await connectDb()
  const filter = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ orderNumber: id }, { _id: id }] }
    : { orderNumber: id.toUpperCase() }
  const [order, session] = await Promise.all([Order.findOne(filter).lean(), getSessionLite()])
  if (!order) throw new ApiError(404, "Order not found")
  if (
    !canViewOrder({
      orderUserId: order.userId ? String(order.userId) : undefined,
      orderPhone: order.phone,
      session,
      phone,
    })
  ) {
    throw new ApiError(403, "Enter the checkout phone number to download this invoice")
  }
  if (!canIssueInvoice(order)) {
    throw new ApiError(409, "Invoice is available after the order is confirmed")
  }

  const invoice = await invoiceFromOrder(order)
  const bytes = await renderInvoicePdf(invoice)
  const filename = `NOOR-E-DERMA-Invoice-${order.orderNumber}.pdf`
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${preview ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
})
