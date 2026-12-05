
import { withSupabase } from "npm:@supabase/server@1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
    },
  });

async function sha(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(
  withSupabase({ auth: "none" }, async (req, ctx) => {
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: cors });
    }

    if (req.method !== "POST") {
      return reply(
        { ok: false, message: "Method not allowed." },
        405,
      );
    }

    try {
      // Supabase server SDK supplies the server-side client.
      // Secret key is never exposed to the browser.
      const db = ctx.supabaseAdmin;

      const body = await req.json().catch(() => ({}));
      const code = String(body.code || "").trim();

      // Validate 6-digit personal code
      if (!/^\d{6}$/.test(code)) {
        return reply(
          { ok: false, message: "Mã không hợp lệ." },
          400,
        );
      }

      // Identify visitor
      const ip =
        req.headers.get("x-forwarded-for")
          ?.split(",")[0]
          ?.trim() ||
        req.headers.get("x-real-ip") ||
        "unknown";

      const ipHash = await sha(
        ip + (Deno.env.get("RATE_LIMIT_SALT") || ""),
      );

      const since = new Date(
        Date.now() - 15 * 60 * 1000,
      ).toISOString();

      // Check rate limit
      const { count, error: rateError } = await db
        .from("lookup_attempts")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("attempted_at", since);

      if (rateError) {
        console.error(
          "[LOOKUP] Rate limit query failed:",
          rateError,
        );

        return reply(
          {
            ok: false,
            message:
              "Không thể xác thực lúc này. Vui lòng thử lại.",
          },
          503,
        );
      }

      if ((count || 0) >= 12) {
        return reply(
          {
            ok: false,
            message:
              "Bạn đã thử quá nhiều lần. Vui lòng đợi 15 phút.",
          },
          429,
        );
      }

      // Record lookup attempt
      const { error: attemptError } = await db
        .from("lookup_attempts")
        .insert({ ip_hash: ipHash });

      if (attemptError) {
        console.error(
          "[LOOKUP] Attempt insert failed:",
          attemptError,
        );

        return reply(
          {
            ok: false,
            message: "Không thể xác thực lúc này.",
          },
          503,
        );
      }

      // Find member and feedback
      const { data: member, error } = await db
        .from("members")
        .select(
          "id,name,team,feedbacks(strengths,improvements,peer_feedback,closing_note)",
        )
        .eq("access_code_hash", await sha(code))
        .maybeSingle();

      const feedback = Array.isArray(member?.feedbacks)
        ? member.feedbacks[0]
        : member?.feedbacks;

      if (error || !member || !feedback) {
        if (error) {
          console.error(
            "[LOOKUP] Member query failed:",
            error,
          );
        }

        return reply(
          {
            ok: false,
            message:
              "Mã không hợp lệ hoặc feedback chưa sẵn sàng. Vui lòng kiểm tra với Host.",
          },
          404,
        );
      }

      // Record feedback view
      const { error: logError } = await db
        .from("view_logs")
        .insert({ member_id: member.id });

      if (logError) {
        console.error(
          "[LOOKUP] View log insert failed:",
          logError,
        );

        return reply(
          {
            ok: false,
            message:
              "Chưa thể ghi nhận lượt xem. Vui lòng thử lại.",
          },
          503,
        );
      }

      // Return feedback
      return reply({
        ok: true,
        member: {
          name: member.name,
          team: member.team,
        },
        feedback: {
          strengths: feedback.strengths,
          improvements: feedback.improvements,
          peer_feedback: feedback.peer_feedback,
          closing_note: feedback.closing_note,
        },
      });
    } catch (error) {
      console.error("[LOOKUP] Unexpected error:", error);

      return reply(
        {
          ok: false,
          message: "Có lỗi xảy ra. Vui lòng thử lại.",
        },
        500,
      );
    }
  }),
);
