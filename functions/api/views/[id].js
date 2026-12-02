/* ============================================================
 * POST /api/views/:id  相册阅读量 +1，返回最新阅读量
 * ============================================================ */
import { readData, writeData, json } from '../../_lib/r2.js';

export async function onRequestPost({ env, params }) {
  const data = await readData(env);
  const album = (data.albums || []).find((a) => a.id === params.id);

  if (album) {
    album.views = (Number(album.views) || 0) + 1;
    await writeData(env, data);
  }

  return json({ views: album ? album.views : 0 });
}
