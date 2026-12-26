# 京东 CK 自动抓取 -> 青龙（Quantumult X 引用重写）

打开京东 App 时自动抓取 CK 上传到青龙 `JD_COOKIE`，免扫码续期。

## 用法

1. QX 配置 → 重写 → 重写资源，添加：
   `https://raw.githubusercontent.com/wdjiangdev/quanxscript/master/jd/jd_ck.conf`
   应识别到 2 条规则。
2. Safari 打开 `http://jd.config/`，填青龙地址（如 `http://192.168.x.x:5700`）
   和青龙应用（仅 envs 权限）的 client_id / client_secret，保存。
   参数只存手机本地 $prefs，不进仓库、不进规则。
3. 确认 QX「重写」和「MitM」开启、CA 证书已安装并信任。
4. 手机连家里 Wi-Fi（青龙局域网地址时），打开京东 App 进「种豆得豆」，
   收到「✅ 京东 CK 已更新」即成功。多账号在京东 App 里切换账号后各打开一次。

## 说明

- 抓取脚本来自 zhurui360-dot/jd-ck-module，钉死已审计提交
  `20ac063b69eb16ba164974d416299595ea3262a1`，不跟随上游自动更新；
  升级前先审计新版再改 conf 里的提交号。
- MITM 只解密 `api.m.jd.com` 和本地配置页 `jd.config`。
- CK 全参数串含设备指纹与经纬度，会一并存入青龙 JD_COOKIE。
