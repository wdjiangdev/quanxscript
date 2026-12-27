// 京东 wskey 抓取 -> 青龙 JD_WSCK（Quantumult X script-request-header）
// 从 api.m.jd.com 请求 Cookie 里取 pin + wskey，上传到青龙环境变量 JD_WSCK。
// 青龙地址与 jd-ck-qx 应用参数复用配置页存的 jd_ql_url/jd_client_id/jd_client_secret，
// 只存手机本地 $prefs。wskey 未变化时不重复上传、不通知。

const TITLE = "京东wskey抓取";

function done() {
  $done({});
}

function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return String(h);
}

async function main() {
  const headers = $request.headers || {};
  const cookie = headers.Cookie || headers.cookie || "";
  const haystack = cookie + ";" + ($request.body || "") + ";" + ($request.url || "");
  const pinM =
    cookie.match(/(?:^|;\s*)pin=([^;]+)/) ||
    cookie.match(/(?:^|;\s*)pt_pin=([^;]+)/) ||
    haystack.match(/(?:^|[;&\s])pin=([^;&]+)/);
  const wskeyM = haystack.match(/wskey=([^;&\s]+)/);
  console.log(
    "[wskey] pin=" + !!pinM + " wskey=" + !!wskeyM +
    " cookieKeys=" + cookie.split(";").map((p) => p.trim().split("=")[0]).join(","),
  );
  if (!pinM || !wskeyM) {
    // 诊断：脚本触发了但请求里没 wskey，每小时最多通知一次
    const now = Date.now();
    const last = Number($prefs.valueForKey("jd_wskey_diag_at") || 0);
    if (now - last > 3600000) {
      $prefs.setValueForKey(String(now), "jd_wskey_diag_at");
      $notify(TITLE, "脚本已触发，但请求里没 wskey", "请进京东「我的」页面再试");
    }
    return done();
  }

  const pin = pinM[1];
  const wskey = wskeyM[1];
  const value = "pin=" + pin + ";wskey=" + wskey + ";";

  const dedupeKey = "jd_wskey_hash_" + pin;
  if ($prefs.valueForKey(dedupeKey) === hashCode(value)) return done();

  const qlUrl = ($prefs.valueForKey("jd_ql_url") || "").replace(/\/$/, "");
  const clientId = $prefs.valueForKey("jd_client_id") || "";
  const clientSecret = $prefs.valueForKey("jd_client_secret") || "";
  if (!qlUrl || !clientId || !clientSecret) return done();

  try {
    const tokenResp = await $task.fetch({
      url:
        qlUrl +
        "/open/auth/token?client_id=" +
        encodeURIComponent(clientId) +
        "&client_secret=" +
        encodeURIComponent(clientSecret),
    });
    const token = JSON.parse(tokenResp.body).data.token;
    const authHeaders = {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    };

    const listResp = await $task.fetch({
      url: qlUrl + "/open/envs?searchValue=JD_WSCK",
      headers: authHeaders,
    });
    const envs = (JSON.parse(listResp.body).data || []).filter(
      (e) => e.name === "JD_WSCK",
    );
    const mine = envs.find(
      (e) => (e.value || "").indexOf("pin=" + pin + ";") !== -1,
    );

    if (mine) {
      if (mine.value === value && mine.status === 0) {
        $prefs.setValueForKey(hashCode(value), dedupeKey);
        return done();
      }
      await $task.fetch({
        url: qlUrl + "/open/envs",
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify({
          id: mine.id,
          name: "JD_WSCK",
          value: value,
          remarks: mine.remarks || "",
        }),
      });
      if (mine.status !== 0) {
        await $task.fetch({
          url: qlUrl + "/open/envs/enable",
          method: "PUT",
          headers: authHeaders,
          body: JSON.stringify([mine.id]),
        });
      }
    } else {
      await $task.fetch({
        url: qlUrl + "/open/envs",
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify([
          { name: "JD_WSCK", value: value, remarks: "QX自动抓取" },
        ]),
      });
    }

    $prefs.setValueForKey(hashCode(value), dedupeKey);
    $notify(TITLE, "wskey 已上传青龙 JD_WSCK", "账号已更新，未显示具体值");
  } catch (e) {
    $notify(
      TITLE,
      "wskey 上传失败",
      "目标 " + qlUrl + "，请确认在家 Wi-Fi 且青龙可达",
    );
  }
  done();
}

main();
