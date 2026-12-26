// 海底捞 openId#uid 自动抓取 -> 直达青龙 HDL_COOKIE（Quantumult X 重写脚本）
// 拦截 wechatLogin 请求体，提取 openId/uid，更新青龙环境变量。
// 凭证只从手机发往自家青龙，不显示、不外发；通知只报结果不报值。
//
// 用法（引用重写）：QX 重写资源导入同目录 haidilao.conf，
// 然后 Safari 打开 http://haidilao.config/ 填青龙参数保存（只存手机本地）。
// 也支持本地规则 # 后带参数：#ql_url=http://192.168.1.10:5700&client_id=xxx&client_secret=xxx

const TITLE = "海底捞凭证抓取";

function parseArgument() {
  const out = {};
  const raw = typeof $argument !== "undefined" ? String($argument || "") : "";
  raw.split("&").forEach((pair) => {
    const i = pair.indexOf("=");
    if (i > 0) out[pair.slice(0, i).trim()] = decodeURIComponent(pair.slice(i + 1).trim());
  });
  return out;
}

function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return String(h);
}

async function qlFetch(opts) {
  const resp = await $task.fetch(opts);
  return JSON.parse(resp.body || "{}");
}

(async () => {
  try {
    const body = JSON.parse($request.body || "{}");
    const openId = body.openId || body.openid || "";
    const uid = body.uid || "";
    if (!openId || !uid) {
      $done({});
      return;
    }
    const value = `${openId}#${uid}`;

    // 与上次相同则跳过，避免每次打开小程序都重复上传/通知（只存哈希，不存凭证）
    const lastHash = $prefs.valueForKey("hdl_last_hash");
    if (lastHash === hashCode(value)) {
      $done({});
      return;
    }

    const args = parseArgument();
    const pick = (v, key) => (v && v !== "xxx" ? v : $prefs.valueForKey(key) || "");
    const base = pick(args.ql_url, "hdl_ql_url").replace(/\/$/, "");
    const clientId = pick(args.client_id, "hdl_client_id");
    const clientSecret = pick(args.client_secret, "hdl_client_secret");
    if (!base || !clientId || !clientSecret) {
      $notify(TITLE, "未配置青龙参数", "Safari 打开 http://haidilao.config/ 填青龙地址和应用密钥");
      $done({});
      return;
    }

    const auth = await qlFetch({
      url: `${base}/open/auth/token?client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}`,
      method: "GET",
    });
    const token = auth && auth.data && auth.data.token;
    if (!token) throw new Error("青龙 OpenAPI 鉴权失败");
    const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

    const list = await qlFetch({
      url: `${base}/open/envs?searchValue=HDL_COOKIE`,
      method: "GET",
      headers,
    });
    const envs = (list && list.data) || [];
    const existing = envs.find((e) => e.name === "HDL_COOKIE");
    const remarks = "海底捞签到：QX自动抓取 openId#uid";

    let resp;
    if (existing) {
      resp = await qlFetch({
        url: `${base}/open/envs`,
        method: "PUT",
        headers,
        body: JSON.stringify({ id: existing.id, name: "HDL_COOKIE", value, remarks }),
      });
    } else {
      resp = await qlFetch({
        url: `${base}/open/envs`,
        method: "POST",
        headers,
        body: JSON.stringify([{ name: "HDL_COOKIE", value, remarks }]),
      });
    }
    if (!resp || resp.code !== 200) throw new Error("青龙变量更新失败");

    $prefs.setValueForKey(hashCode(value), "hdl_last_hash");
    $notify(TITLE, "已更新青龙 HDL_COOKIE", "openId#uid 已直达青龙，未经聊天");
  } catch (e) {
    const host = ($prefs.valueForKey("hdl_ql_url") || "").replace(/^https?:\/\//, "");
    $notify(TITLE, "抓取/上传失败",
      (host ? "青龙地址 " + host + "；" : "") + String((e && e.message) || e));
  }
  $done({});
})();
