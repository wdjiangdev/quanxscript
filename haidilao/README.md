# 海底捞 openId#uid 自动抓取（Quantumult X）

拦截微信海底捞小程序的 `wechatLogin` 请求，提取 `openId` 和 `uid`，
拼成 `openId#uid` 后直接写入自家青龙面板的环境变量 `HDL_COOKIE`。
青龙侧签到脚本每次运行用它换新 token，不用反复抓包填 token。

凭证只从手机发往自己填的青龙地址，不显示、不外发；
通知只报结果不报值；与上次相同自动跳过（本地只存哈希，不存凭证）。

## 前置

1. 青龙面板「系统设置 → 应用设置」新建应用，只勾 `envs` 权限，
   记下 `client_id` 和 `client_secret`。
2. Quantumult X 的「重写」和「MitM」已开启，MitM 证书已安装并在
   iOS 设置 → 通用 → 关于本机 → 证书信任设置里打开完全信任。

## 引用重写（推荐）

QX 配置 → 重写 → 重写资源，添加远程资源（标签随便填，如「海底捞」）：

```
https://raw.githubusercontent.com/wdjiangdev/quanxscript/master/haidilao/haidilao.conf
```

导入后 Safari 打开配置页，填青龙地址和应用密钥保存
（参数只存手机本地，不进仓库、不进规则）：

```
http://haidilao.config/
```

注意不要把 `qx_haidilao_capture.js` 当重写资源导入，
那是脚本不是规则，会报「未识别到可导入的规则」。

## 使用

手机连能访问青龙的网络（通常是家里 Wi-Fi），开着 QX；
把海底捞小程序删掉后重新打开并登录（清掉登录缓存才会发 `wechatLogin`），
收到「海底捞凭证抓取 / 已更新青龙 HDL_COOKIE」通知即成功。

之后青龙里跑签到脚本即可，变量格式为 `openId#uid`，多账号每行一个。

## 备选：本地规则带参数

不想用配置页，也可以手动添加本地规则，`#` 后带青龙参数
（只存在手机本地）：

```
^https://superapp-public\.kiwa-tech\.com/api/gateway/login/center/login/wechatLogin url script-request-body https://raw.githubusercontent.com/wdjiangdev/quanxscript/master/haidilao/qx_haidilao_capture.js#ql_url=http://192.168.1.10:5700&client_id=xxx&client_secret=xxx
hostname = superapp-public.kiwa-tech.com
```
