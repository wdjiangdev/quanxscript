// 海底捞 openId#uid 自动抓取 -> 直达青龙 HDL_COOKIE（Quantumult X 重写脚本）
// 拦截 wechatLogin 请求体，提取 openId/uid，更新青龙环境变量。
// 凭证只从手机发往自家青龙，不显示、不外发；通知只报结果不报值。
//
// 重写规则（QX 本地规则，# 后参数换成自己的青龙地址和应用密钥）：
// ^https://superapp-public\.kiwa-tech\.com/api/gateway/login/center/login/wechatLogin url script-request-body https://raw.githubusercontent.com/wdjiangdev/quanxscript/master/haidilao/qx_haidilao_capture.js#ql_url=http://192.168.1.10:5700&client_id=xxx&client_secret=xxx
// hostname = superapp-public.kiwa-tech.com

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
    const base = (args.ql_url || "").replace(/\/$/, "");
    if (!base || !args.client_id || !args.client_secret) {
      $notify(TITLE, "未配置青龙参数", "重写规则 argument 里缺 ql_url/client_id/client_secret");
      $done({});
      return;
    }

    const auth = await qlFetch({
      url: `${base}/open/auth/token?client_id=${encodeURIComponent(args.client_id)}&client_secret=${encodeURIComponent(args.client_secret)}`,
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
    $notify(TITLE, "抓取/上传失败", String((e && e.message) || e));
  }
  $done({});
})();
