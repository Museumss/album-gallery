/* ============================================================
 * R2 数据访问公共方法（Pages Functions 内部使用，不参与路由）
 * 绑定名：BUCKET（R2 桶）；环境变量 R2_PUBLIC_URL 为桶公共域名
 * ============================================================ */

export const DATA_KEY = 'data.json';

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

/** 读取桶内 data.json（相册 / 配置 / 媒体库）；不存在时返回空结构 */
export async function readData(env) {
  if (!env.BUCKET) return { albums: [], settings: {}, media: [] };
  const obj = await env.BUCKET.get(DATA_KEY);
  if (!obj) return { albums: [], settings: {}, media: [] };
  try {
    return JSON.parse(await obj.text());
  } catch (e) {
    return { albums: [], settings: {}, media: [] };
  }
}

/** 整体写回 data.json */
export async function writeData(env, data) {
  if (!env.BUCKET) return;
  await env.BUCKET.put(DATA_KEY, JSON.stringify(data), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' }
  });
}

/** 拼接 R2 公共访问 URL（环境变量优先，其次后台配置的域名） */
export function publicUrl(env, key, fallbackBase = '') {
  const base = (env.R2_PUBLIC_URL || fallbackBase || '').replace(/\/+$/, '');
  return base ? `${base}/${key}` : key;
}
