import { NextRequest, NextResponse } from "next/server"
import {
  createPaymentPlan,
  getPaymentPlans,
  paymentPlanExists,
  sumInstallments,
} from "@/lib/models/paymentPlan"

// ─── GET /api/payment-plans?projectId=xxx ──────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const projectId = req.nextUrl.searchParams.get("projectId") ?? undefined
    const plans = await getPaymentPlans(projectId)
    return NextResponse.json(plans)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// ─── POST /api/payment-plans ───────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { projectId, projectName, planName, installments } = body

    if (!projectId || !planName) {
      return NextResponse.json({ error: "projectId and planName are required." }, { status: 400 })
    }

    if (!Array.isArray(installments) || installments.length === 0) {
      return NextResponse.json({ error: "At least one installment is required." }, { status: 400 })
    }

    const total = sumInstallments(installments)
    if (total > 100) {
      return NextResponse.json(
        { error: `Total installment % cannot exceed 100%. Current total: ${total}%` },
        { status: 400 }
      )
    }

    // Check duplicate plan name for same project
    const exists = await paymentPlanExists(projectId, planName)
    if (exists) {
      return NextResponse.json(
        { error: `A plan named "${planName}" already exists for this project.` },
        { status: 409 }
      )
    }

    const plan = await createPaymentPlan({ projectId, projectName, planName, installments })
    return NextResponse.json(plan, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}