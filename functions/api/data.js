/* ============================================================
 * GET  /api/data  读取相册 / 站点配置 / 媒体库
 * PUT  /api/data  整体写回（后台保存时调用）
 * ============================================================ */
import { readData, writeData, json } from '../_lib/r2.js';

export async function onRequestGet({ env }) {
  try {
    const data = await readData(env);
    return json({ ...data, bucket: !!env.BUCKET });
  } catch (e) {
    return json({ albums: [], settings: {}, media: [], bucket: !!env.BUCKET });
  }
}

export async function onRequestPut({ request, env }) {
  try {
    const body = await request.json();
    await writeData(env, {
      albums: Array.isArray(body.albums) ? body.albums : [],
      settings: body.settings || {},
      media: Array.isArray(body.media) ? body.media : []
    });
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}
