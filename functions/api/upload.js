/* ============================================================
 * POST   /api/upload  上传图片到 R2 桶（multipart/form-data，字段 file）
 * DELETE /api/upload?key=images/xxx  删除桶内图片
 * ============================================================ */
import { publicUrl, readData, json } from '../_lib/r2.js';

export async function onRequestPost({ request, env }) {
  if (!env.BUCKET) return json({ ok: false, error: 'R2 桶未绑定' }, 500);

  const form = await request.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') return json({ ok: false, error: '缺少文件' }, 400);

  const ext = file.type === 'image/webp'
    ? 'webp'
    : (String(file.name).split('.').pop() || 'png').toLowerCase();
  const key = `images/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  await env.BUCKET.put(key, file.stream(), {
    httpMetadata: { contentType: file.type || 'application/octet-stream' },
    customMetadata: { originalName: file.name }
  });

  const data = await readData(env);
  const base = (data.settings && data.settings.r2PublicUrl) || '';
  return json({ ok: true, key, url: publicUrl(env, key, base), size: file.size });
}

export async function onRequestDelete({ request, env }) {
  if (!env.BUCKET) return json({ ok: false, error: 'R2 桶未绑定' }, 500);

  const url = new URL(request.url);
  const key = url.searchParams.get('key') || '';
  if (!key.startsWith('images/')) return json({ ok: false, error: '非法 key' }, 400);

  await env.BUCKET.delete(key);
  return json({ ok: true });
}
