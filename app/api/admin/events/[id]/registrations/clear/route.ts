import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { assertAdminForApi } from "@/lib/auth";
import { isServiceRoleConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// The required default code is verified only on the server. Production can override
// it through REGISTRATION_CLEAR_CODE without shipping the code to browser bundles.
const DEFAULT_CODE_SHA256 = "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4";

function validClearCode(input: string): boolean {
  const expected = process.env.REGISTRATION_CLEAR_CODE
    ? createHash("sha256").update(process.env.REGISTRATION_CLEAR_CODE).digest()
    : Buffer.from(DEFAULT_CODE_SHA256, "hex");
  const received = createHash("sha256").update(input).digest();
  return timingSafeEqual(expected, received);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await assertAdminForApi();
    if (!isServiceRoleConfigured()) {
      return NextResponse.json({ error: "Supabase 尚未完成設定" }, { status: 503 });
    }

    const { id: eventId } = await params;
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "請輸入清除密碼並完成兩次確認" }, { status: 400 });
    }
    const payload = body as Record<string, unknown>;
    if (typeof payload.password !== "string" || payload.password.length > 128 ||
        payload.confirmFirst !== true || payload.confirmSecond !== true) {
      return NextResponse.json({ error: "請輸入清除密碼並完成兩次確認" }, { status: 400 });
    }
    if (!validClearCode(payload.password)) {
      return NextResponse.json({ error: "清除密碼不正確，未有刪除任何資料" }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: event, error: eventError } = await admin
      .from("events")
      .select("id")
      .eq("id", eventId)
      .maybeSingle();
    if (eventError) throw eventError;
    if (!event) return NextResponse.json({ error: "找不到活動" }, { status: 404 });

    // Event-scoped delete: one database statement, so an error rolls back the
    // whole deletion. Existing database triggers adjust confirmed counts for
    // both ordinary and V2 sub-activity sessions; Telegram queue rows cascade.
    const { error } = await admin.from("registrations").delete().eq("event_id", eventId);
    if (error) throw error;

    revalidatePath(`/admin/events/${eventId}/registrations`);
    revalidatePath(`/admin/events/${eventId}/edit`);
    revalidatePath("/admin");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "未獲授權" }, { status: 401 });
    }
    console.error("Clear registrations for an event failed", error);
    return NextResponse.json({ error: "清除失敗，未能完成操作。請檢查資料庫權限或稍後再試。" }, { status: 500 });
  }
}
