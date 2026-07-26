import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload.turn_on_time !== "string" || typeof payload.turn_off_time !== "string") {
    return NextResponse.json({ detail: "invalid camera schedule payload" }, { status: 422 });
  }
  return NextResponse.json({ ok: true, camera_id: id, schedule: payload, mock: true });
}
