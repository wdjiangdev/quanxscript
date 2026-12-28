// 海底捞抓取配置页（Quantumult X script-analyze-echo-response）
// Safari 打开 http://haidilao.config/ 填写青龙参数，保存到手机本地 $prefs，
// 供 qx_haidilao_capture.js 读取。这样重写规则可以纯引用远程 conf，
// 密钥不进仓库、不进规则。请求被 QX 本地拦截造响应，不出手机。

const TITLE = "海底捞凭证抓取";

function parseForm(s) {
  const out = {};
  String(s || "").split("&").forEach((pair) => {
    const i = pair.indexOf("=");
    if (i > 0) {
      out[decodeURIComponent(pair.slice(0, i))] =
        decodeURIComponent(pair.slice(i + 1).replace(/\+/g, " "));
    }
  });
  return out;
}

function page(bodyHtml) {
  return {
    status: "HTTP/1.1 200 OK",
    headers: { "Content-Type": "text/html; charset=utf-8" },
    body:
      '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<title>海底捞抓取配置</title></head>" +
      '<body style="font-family:-apple-system,sans-serif;padding:20px;line-height:1.6">' +
      bodyHtml +
      "</body></html>",
  };
}

const url = $request.url || "";
const method = ($request.method || "GET").toUpperCase();
const headers = $request.headers || {};
const origin = headers.Origin || headers.origin || headers.Referer || headers.referer || "";

if (method === "POST" && url.indexOf("/save") !== -1) {
  // 只接受配置页自己提交的表单，防止其他网页跨站改写本地参数
  if (origin && origin.indexOf("haidilao.config") === -1) {
    $done(page("<h3>已拒绝</h3><p>来源不是配置页，未保存。</p>"));
  } else {
    const form = parseForm($request.body);
    const qlUrl = (form.ql_url || "").trim().replace(/\/$/, "");
    const clientId = (form.client_id || "").trim();
    const clientSecret = (form.client_secret || "").trim();
    if (!qlUrl) {
      $done(page('<h3>没填全</h3><p>青龙地址要填，id/secret 留空表示不改。<a href="/">返回</a></p>'));
    } else {
      $prefs.setValueForKey(qlUrl, "hdl_ql_url");
      if (clientId) $prefs.setValueForKey(clientId, "hdl_client_id");
      if (clientSecret) $prefs.setValueForKey(clientSecret, "hdl_client_secret");
      $notify(TITLE, "青龙参数已保存", "只存在手机本地，现在可以删小程序重开登录抓取");
      $done(
        page(
          "<h3>已保存</h3><p>青龙参数只存在手机本地。" +
            "现在删掉海底捞小程序重新打开登录，抓取脚本会自动把 " +
            "openId#uid 写进青龙 HDL_COOKIE。</p>",
        ),
      );
    }
  }
} else {
  const configured = $prefs.valueForKey("hdl_client_id") ? "已配置（重新提交可覆盖）" : "未配置";
  const savedUrl = $prefs.valueForKey("hdl_ql_url") || "";
  $done(
    page(
      "<h3>海底捞抓取配置</h3>" +
        "<p>当前状态：" + configured + "</p>" +
        '<form method="POST" action="/save">' +
        '<p>青龙地址（填你自己的，如 http://192.168.x.x:5700）<br><input name="ql_url" style="width:100%;padding:8px" placeholder="http://192.168.x.x:5700" value="' +
        savedUrl + '"></p>' +
        '<p>client_id<br><input name="client_id" style="width:100%;padding:8px" autocomplete="off"></p>' +
        '<p>client_secret<br><input name="client_secret" type="password" style="width:100%;padding:8px" autocomplete="off"></p>' +
        '<p><button type="submit" style="padding:10px 24px">保存到手机本地</button></p>' +
        "</form>" +
        "<p>参数只存在手机本地，不上传、不进仓库。</p>",
    ),
  );
}
