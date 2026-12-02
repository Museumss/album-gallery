/* ============================================================
 * GET /api/health  探测 Functions 是否可用、R2 是否绑定
 * ============================================================ */
import { json } from '../_lib/r2.js';

export async function onRequestGet({ env }) {
  return json({ ok: true, bucket: !!env.BUCKET });
}
