const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const now = () => Math.floor(Date.now() / 1000);
const validHttps = (value) => { try { return new URL(value).protocol === "https:"; } catch { return false; } };
const admin = (request, env) => {
  const expected = env.OWNER_ADMIN_TOKEN;
  const supplied = request.headers.get("authorization") || "";
  return Boolean(expected && supplied === `Bearer ${expected}`);
};
const body = async (request) => { try { return await request.json(); } catch { return null; } };

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Watch & Earn database is not configured. Add the DB D1 binding." }, 503);
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const route = parts.slice(2).join("/");
  const method = request.method;

  try {
    if (route === "videos" && method === "GET") {
      const { results = [] } = await env.DB.prepare("SELECT id,title,description,video_url,thumbnail_url,duration_seconds,category FROM videos WHERE active=1 ORDER BY created_at DESC LIMIT 100").all();
      return json({ videos: results });
    }

    if (route === "session" && method === "POST") {
      const input = await body(request);
      const videoId = Number(input?.videoId);
      if (!Number.isSafeInteger(videoId) || videoId < 1) return json({ error: "Choose a valid video." }, 400);
      const video = await env.DB.prepare("SELECT id,duration_seconds FROM videos WHERE id=? AND active=1").bind(videoId).first();
      if (!video) return json({ error: "Video is unavailable." }, 404);
      const sessionId = crypto.randomUUID();
      const timestamp = now();
      await env.DB.prepare("INSERT INTO watch_sessions (id,video_id,started_at,last_heartbeat,last_position,watched_seconds,status) VALUES (?,?,?, ?,0,0,'watching')").bind(sessionId, videoId, timestamp, timestamp).run();
      return json({ sessionId, durationSeconds: video.duration_seconds, heartbeatSeconds: 10 }, 201);
    }

    if (route === "heartbeat" && method === "POST") {
      const input = await body(request);
      const sessionId = String(input?.sessionId || "");
      const position = Number(input?.position);
      const duration = Number(input?.duration);
      const playing = input?.playing === true;
      const visible = input?.visible === true;
      if (!/^[0-9a-f-]{36}$/i.test(sessionId) || !Number.isFinite(position) || !Number.isFinite(duration) || duration <= 0 || position < 0) return json({ error: "Invalid playback heartbeat." }, 400);
      const session = await env.DB.prepare("SELECT s.*,v.duration_seconds FROM watch_sessions s JOIN videos v ON v.id=s.video_id WHERE s.id=? AND s.status='watching'").bind(sessionId).first();
      if (!session) return json({ error: "Watch session not found or no longer active." }, 404);
      if (now() - session.started_at > 4 * 60 * 60) {
        await env.DB.prepare("UPDATE watch_sessions SET status='expired' WHERE id=? AND status='watching'").bind(sessionId).run();
        return json({ error: "Watch session expired. Start the video again." }, 410);
      }
      const timestamp = now();
      const elapsed = Math.max(0, Math.min(15, timestamp - session.last_heartbeat));
      const positionDelta = position - session.last_position;
      const durationMatches = Math.abs(duration - session.duration_seconds) <= 2;
      const plausible = playing && visible && durationMatches && elapsed >= 4 && positionDelta >= 0 && positionDelta <= elapsed + 3 && position <= session.duration_seconds + 2;
      const credited = plausible ? Math.min(elapsed, positionDelta, 10) : 0;
      await env.DB.prepare("UPDATE watch_sessions SET last_heartbeat=?,last_position=?,watched_seconds=MIN(watched_seconds+?,?),heartbeat_count=heartbeat_count+1 WHERE id=?").bind(timestamp, Math.min(position, session.duration_seconds), credited, session.duration_seconds, sessionId).run();
      const updated = await env.DB.prepare("SELECT watched_seconds,duration_seconds FROM watch_sessions WHERE id=?").bind(sessionId).first();
      return json({ accepted: credited > 0, watchedSeconds: updated.watched_seconds, requiredSeconds: Math.min(updated.duration_seconds, Math.max(30, Math.ceil(updated.duration_seconds * 0.8))) });
    }

    if (route === "complete" && method === "POST") {
      const input = await body(request);
      const sessionId = String(input?.sessionId || "");
      if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return json({ error: "Invalid session." }, 400);
      const session = await env.DB.prepare("SELECT s.*,v.duration_seconds FROM watch_sessions s JOIN videos v ON v.id=s.video_id WHERE s.id=?").bind(sessionId).first();
      if (!session) return json({ error: "Watch session not found." }, 404);
      if (session.status === "completed") return json({ verified: true, alreadyCompleted: true });
      if (session.status !== "watching") return json({ error: "This watch session is no longer active." }, 410);
      if (now() - session.started_at > 4 * 60 * 60) {
        await env.DB.prepare("UPDATE watch_sessions SET status='expired' WHERE id=? AND status='watching'").bind(sessionId).run();
        return json({ error: "Watch session expired. Start the video again." }, 410);
      }
      const required = Math.min(session.duration_seconds, Math.max(30, Math.ceil(session.duration_seconds * 0.8)));
      if (session.watched_seconds < required) return json({ error: "The required playback time has not been reached.", watchedSeconds: session.watched_seconds, requiredSeconds: required }, 400);
      const viewId = crypto.randomUUID();
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO verified_views (id,video_id,session_id,watched_seconds,verified_at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM watch_sessions WHERE id=? AND status='watching')").bind(viewId, session.video_id, session.id, session.watched_seconds, now(), session.id),
        env.DB.prepare("UPDATE watch_sessions SET status='completed' WHERE id=? AND status='watching'").bind(session.id)
      ]);
      const recorded = await env.DB.prepare("SELECT id FROM verified_views WHERE session_id=?").bind(session.id).first();
      return json({ verified: Boolean(recorded), viewId: recorded?.id || null, message: "View recorded. This is not a cash reward or proof of ad-network revenue." });
    }

    if (route === "admin/summary" && method === "GET") {
      if (!admin(request, env)) return json({ error: "Owner authorization required." }, 401);
      const [videos, views, sessions] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS total, SUM(active=1) AS active FROM videos").first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM verified_views").first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM watch_sessions WHERE status='watching'").first()
      ]);
      return json({ videos: videos?.total || 0, activeVideos: videos?.active || 0, verifiedViews: views?.total || 0, activeSessions: sessions?.total || 0, revenue: null, rewards: null, withdrawals: null });
    }

    if (route === "admin/videos" && method === "POST") {
      if (!admin(request, env)) return json({ error: "Owner authorization required." }, 401);
      const input = await body(request);
      const title = String(input?.title || "").trim().slice(0, 120);
      const description = String(input?.description || "").trim().slice(0, 500);
      const videoUrl = String(input?.videoUrl || "").trim();
      const thumbnailUrl = String(input?.thumbnailUrl || "").trim();
      const duration = Number(input?.durationSeconds);
      const category = String(input?.category || "General").trim().slice(0, 40);
      if (!title || !validHttps(videoUrl) || (thumbnailUrl && !validHttps(thumbnailUrl)) || !Number.isInteger(duration) || duration < 10 || duration > 7200) return json({ error: "Enter a title, HTTPS video URL, optional HTTPS thumbnail, and duration from 10 seconds to 2 hours." }, 400);
      const result = await env.DB.prepare("INSERT INTO videos (title,description,video_url,thumbnail_url,duration_seconds,category,active,created_at) VALUES (?,?,?,?,?,?,1,?)").bind(title, description, videoUrl, thumbnailUrl || null, duration, category, now()).run();
      return json({ created: true, id: result.meta.last_row_id }, 201);
    }

    if (route === "admin/videos" && method === "PATCH") {
      if (!admin(request, env)) return json({ error: "Owner authorization required." }, 401);
      const input = await body(request);
      const videoId = Number(input?.id);
      const active = input?.active;
      if (!Number.isSafeInteger(videoId) || videoId < 1 || typeof active !== "boolean") return json({ error: "Provide a valid video ID and active status." }, 400);
      const result = await env.DB.prepare("UPDATE videos SET active=? WHERE id=?").bind(active ? 1 : 0, videoId).run();
      if (!result.meta.changes) return json({ error: "Video not found." }, 404);
      return json({ updated: true, id: videoId, active });
    }

    if (route === "admin/videos" && method === "GET") {
      if (!admin(request, env)) return json({ error: "Owner authorization required." }, 401);
      const { results = [] } = await env.DB.prepare("SELECT id,title,video_url,active,created_at FROM videos ORDER BY created_at DESC LIMIT 200").all();
      return json({ videos: results });
    }

    return json({ error: "Not found." }, 404);
  } catch (error) {
    console.error("Watch & Earn API error:", error);
    return json({ error: "A server error occurred. Check the Cloudflare Pages function logs." }, 500);
  }
}
