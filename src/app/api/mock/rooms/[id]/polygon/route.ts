import { NextRequest, NextResponse } from "next/server";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const payload = await request.json().catch(() => null);
  if (!payload || !Array.isArray(payload.polygon_points) || payload.polygon_points.length < 3) {
    return NextResponse.json({ detail: "polygon_points must contain at least three points" }, { status: 422 });
  }
  return NextResponse.json({ ok: true, room_id: Number(id), ...payload, mock: true });
}
