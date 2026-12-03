import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY")!;
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY")!;
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@chub.com";
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  try {
    // only our database webhook may call this
    if (WEBHOOK_SECRET && req.headers.get("x-webhook-secret") !== WEBHOOK_SECRET) {
      return json({ error: "unauthorized" }, 401);
    }

    const { record } = await req.json();
    if (!record?.recipient) return json({ skipped: "no recipient" });

    const { data: subs, error } = await supabase
      .from("push_subscriptions")
      .select("endpoint,p256dh,auth")
      .eq("user_id", record.recipient);
    if (error) throw error;
    if (!subs?.length) return json({ skipped: "no subscriptions" });

    // real unread number for the taskbar badge
    const { count } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("recipient", record.recipient)
      .eq("read", false);

    const payload = JSON.stringify({
      title: record.title || "CHUB Maint Fleet",
      body: record.message || "",
      notifId: record.id || "",
      type: record.type || "",
      priority: String(record.type || "").endsWith("urgent") ? "urgent" : "normal",
      unreadCount: count ?? 1,
      url: "./",
    });

    const dead: string[] = [];
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload,
            { TTL: 86400, urgency: "high" }
          );
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) dead.push(s.endpoint); // expired subscription
          else console.error("push failed", code, (e as Error).message);
        }
      })
    );
    if (dead.length) await supabase.from("push_subscriptions").delete().in("endpoint", dead);

    return json({ sent: subs.length - dead.length, removed: dead.length });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});