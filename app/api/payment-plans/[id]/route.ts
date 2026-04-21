import { NextRequest, NextResponse } from "next/server"
import {
  getPaymentPlanById,
  updatePaymentPlan,
  deletePaymentPlan,
  paymentPlanExists,
  sumInstallments,
} from "@/lib/models/paymentPlan"

type Params = { params: Promise<{ id: string }> }

// ─── GET ──────────────────────────────────────────────

export async function GET(_: NextRequest, { params }: Params) {
  try {
    const { id } = await params // ✅ FIX

    const plan = await getPaymentPlanById(id)
    if (!plan) return NextResponse.json({ error: "Not found." }, { status: 404 })

    return NextResponse.json(plan)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// ─── PATCH ────────────────────────────────────────────

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params // ✅ FIX
    const body = await req.json()
    const { planName, installments } = body

    if (installments !== undefined) {
      if (!Array.isArray(installments) || installments.length === 0) {
        return NextResponse.json(
          { error: "At least one installment is required." },
          { status: 400 }
        )
      }

      const total = sumInstallments(installments)
      if (total > 100) {
        return NextResponse.json(
          { error: `Total installment % cannot exceed 100%. Current total: ${total}%` },
          { status: 400 }
        )
      }
    }

    // Duplicate plan name check
    if (planName) {
      const existing = await getPaymentPlanById(id) // ✅ use id
      if (existing) {
        const dup = await paymentPlanExists(existing.projectId, planName, id)
        if (dup) {
          return NextResponse.json(
            { error: `A plan named "${planName}" already exists for this project.` },
            { status: 409 }
          )
        }
      }
    }

    const updated = await updatePaymentPlan(id, body) // ✅ use id
    if (!updated) {
      return NextResponse.json({ error: "Not found." }, { status: 404 })
    }

    return NextResponse.json(updated)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// ─── DELETE ───────────────────────────────────────────

export async function DELETE(_: NextRequest, { params }: Params) {
  try {
    const { id } = await params // ✅ FIX

    const result = await deletePaymentPlan(id)
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Not found." }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}