# vpngate-mihomo-sub

[English](./README.md) · [简体中文](./README.zh-CN.md) · [Español](./README.es.md) · [हिन्दी](./README.hi.md) · [العربية](./README.ar.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md)

把 VPN Gate 志愿者提供的公开节点作为 Mihomo 住宅候选订阅导入 Clash Verge Rev。快照生成时会逐个启动 OpenVPN 隧道，再通过隧道查询 IPPure 的当前出口接口。隧道无法建立或确认无外网连通性的节点直接丢弃；若 IPPure 自身查询失败、但隧道经独立出口检查确认联网，才回退到 HomeGuardian 的 hostname 启发式。设备会直接连接你选择的节点。你也可以在网页上筛选节点并下载原始 OpenVPN 配置。

[浏览节点](https://your-worker.workers.dev/?lang=zh-CN) · [下载订阅](https://your-worker.workers.dev/subscription.yaml) · [GitHub](https://github.com/iteadd/vpngate-mihomo-sub)

## 住宅 IP 筛选

生成住宅快照时，项目会对 VPN Gate 返回的每个节点按顺序执行：

1. 用节点自带的 `.ovpn` 配置启动 OpenVPN，并把默认出口路由导入隧道；隧道握手失败的节点直接丢弃，不会被 hostname 规则误收为住宅节点。
2. 隧道建立后，请求 IPPure 的当前出口接口 `https://my.ippure.com/v1/info`。能取得有效响应即同时证明该隧道可访问外网；住宅标记为 `true` 且风险分低于 40 时才保留。
3. 如果 IPPure 返回 HTTP 错误或无效响应，说明已收到 IPPure 服务器响应，认定线路联网但 IPPure 自身不可用；如果请求无响应或超时，则再经隧道访问 IP 检查服务。任一独立检查成功，才回退到 `HomeGuardian` hostname 规则；IPPure 与独立检查都失败时，判为线路不通并丢弃。
4. 回退规则排除 `public-vpn`，接受 `vpn` 后接至少 5 位数字或 `vpnv` 后接数字的节点。无论是否回退，隧道无法建立、探测期间断开，或 IPPure 明确返回非住宅/风险分 40 及以上都会丢弃。

探测按顺序执行，避免多个 OpenVPN 隧道同时改写默认路由。不单独提前做联网预探测；只有 IPPure 无法查询时，才经 VPN 隧道调用独立 IP 检查服务区分线路断网与 IPPure 自身故障。

## GitHub Actions + Cloudflare Worker（免费 GitHub 账户）

不需要 GitHub Pages，也不需要在 GitHub Secrets 里放 Cloudflare API Token。GitHub Actions 只负责定时生成住宅快照；Cloudflare 通过 Workers 原生 GitHub 集成构建和部署 Worker。

### 一次性配置

1. GitHub 仓库 **Settings → Actions → General → Workflow permissions**，启用 **Read and write permissions**，允许 Actions 提交 `generated/snapshot.json`。
2. Cloudflare Dashboard 选择 **Workers & Pages → Create application → Connect to Git**，授权 Cloudflare GitHub App 访问你的仓库，选择该仓库的 `main` 分支。
3. Workers Builds 设置：Build command 填 `npm test`；Deploy command 填 `npx wrangler@4 deploy`。仓库中的 `wrangler.toml` 会调用构建脚本，把当前 checkout 里的 `generated/snapshot.json` 一起复制进 Worker 静态资源目录。部署过程中 Cloudflare 只需把这个仓库 checkout 出来，不需要配置 `SNAPSHOT_URL` 或 Cloudflare API 凭据。
4. 住宅快照由 GitHub Actions 写回你连接的同一个仓库；`UUID` 是可选的 Worker 访问控制变量，未配置时网站保持公开。

### 首次部署

1. GitHub 的 **Actions → Update residential snapshot → Run workflow**，手动运行一次，等待它提交 `generated/snapshot.json`。
2. Cloudflare 的 Git 集成会在代码/快照提交后自动构建并部署 Worker。构建会把 GitHub Actions 写入同一仓库的快照打包进 Worker 资源；之后订阅请求读取随 Worker 部署的快照，并由 Cloudflare 边缘缓存 5 分钟。
3. Cloudflare 部署完成后，在 Clash 中导入：

```text
https://你的Worker域名/subscription.yaml
```

只有 `Update residential snapshot` 需要 GitHub Actions 写仓库权限；Worker 部署认证由 Cloudflare Git 集成处理。项目不使用 GitHub Pages，也不需要 `CLOUDFLARE_API_TOKEN` 或 `CLOUDFLARE_ACCOUNT_ID` Secrets。
本项目生成包含 **OpenVPN** 节点（`type: openvpn`）的 Mihomo YAML 订阅。客户端需要支持这种出站协议，仅能导入 Clash 订阅还不够。请使用 **Mihomo v1.19.28 或更高版本**，推荐本次验证的 **v1.19.34 或更高版本**。CBC 加密从 v1.19.26 起支持，但下述连接稳定性选项全部生效需要 v1.19.28。 [Mihomo OpenVPN 配置选项](https://github.com/MetaCubeX/mihomo/blob/v1.19.28/adapter/outbound/openvpn.go)

- **Windows / macOS / Linux：**推荐 [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest)。下载时认准持续维护的 **Rev** 项目，避免误装旧版 Clash Verge。
- **iOS / iPadOS：**推荐 **Clash Mi**，需要 iOS 15 或更高版本。 [App Store](https://apps.apple.com/us/app/clash-mi/id6744321968) · [官方下载页](https://clashmi.app/download)。下载、更新需要支持地区的 Apple 账号，中国大陆区账号无法下载。
- **安卓：**推荐 [FlClash](https://github.com/chen08209/FlClash/releases/latest)，也可以使用 [Clash Mi](https://clashmi.app/download)。

以上客户端均使用下方同一条订阅地址。请检查**内核版本**，不要只看客户端版本号；Clash Mi 的内核需要随 App 更新。

**Karing 目前不推荐用于本订阅。**它使用修改版 sing-box 内核，[官方协议列表](https://karing.app/en/faq.html)未列出 OpenVPN。能导入 Clash 格式，并不代表能连接本项目中的节点。

iOS、安卓也可以从网页下载单个节点的原始 `.ovpn` 文件，导入 [OpenVPN Connect](https://openvpn.net/client/)。这种方式只导入单个节点配置，不包含本项目的订阅自动更新和分流规则。 [VPN Gate 官方 OpenVPN 指南](https://www.vpngate.net/en/howto_openvpn.aspx)

已在 Android 12 真机上使用 Clash Mi 1.0.33、Mihomo 1.19.34 验证：通过选定的 OpenVPN 节点成功访问 HTTPS 网页。iOS 尚未完成实际连接验证。

**大量节点测速超时时：**先更新两台设备的订阅，用相同测速地址对比同一个节点 IP。生成的订阅已启用 **Unified Delay（统一延迟）**，并将组测速（含 Auto/Fallback 健康检查）设为 `http://cp.cloudflare.com/generate_204`、**15000 ms** 超时。**Clash Mi 原生界面的手动测速按钮使用 App 自己的配置**，仍需在编辑配置中设置一次上述地址和超时，YAML 无法替它填写这些本地选项。App 覆写也可能覆盖统一延迟，修改核心设置后需重新连接。统一延迟会减少首次握手对显示数值的影响，不会让实际线路变快。个别节点仍可能拒绝认证或连接超时，需要结合日志判断。

**连接稳定性：**导出的节点已显式设置 `ping: 3`、`ping-restart: 30`、`handshake-timeout: 30`，单位均为秒。Mihomo 不会自动采用服务端推送的保活设置；显式保活可避免 VPN Gate 关闭空闲隧道，独立握手超时则允许较慢的首次握手在请求超时后继续完成。Mihomo 普通连接的首次拨号仍有 5 秒限制，因此首次访问可能需要重试，或先对选定节点测一次延迟。这些设置不能解决服务端的 `AUTH_FAILED` 认证拒绝。全量测速可能让多条 OpenVPN 隧道持续存活、增加耗电和流量，排查时建议先测少量节点。

**部分网站能用、部分打不开时：**本地 DNS 返回错误地址，可能只影响 Google 等部分域名。导出的节点已启用 `remote-dns-resolve: true` 和 `dns: ["1.1.1.1", "8.8.8.8"]`，使代理连接通过所选 VPN 节点解析目标域名。已在安卓 Quetta 中用同一节点验证：开启节点内 DNS 后 Google 搜索恢复正常。直连流量继续使用客户端 DNS；浏览器若保留了旧地址，可重新加载页面。

## 在 Clash Verge Rev 中连接

复制下面的固定订阅地址。节点列表更新后，继续使用同一地址。

```text
https://你的Worker域名/subscription.yaml
```

1. 从官方发布页下载与你的操作系统和处理器匹配的 Clash Verge Rev 安装包。安装后打开设置，查看 **Mihomo 内核版本**。使用 **v1.19.28 或更高版本**，推荐 **v1.19.34 或更高版本**，以支持订阅中的 OpenVPN 加密和连接稳定性选项。 [官方下载](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest)
2. 打开**订阅**，粘贴地址并点击**导入**，再点选新出现的订阅卡片以启用配置。
3. 切到**规则**模式，在**代理**页展开 **VPNGate-Test**，测延迟并选一个有响应的节点。国旗、地区名和 IP 可以帮助你区分节点。
4. 浏览器使用系统代理时，打开**系统代理**即可。对忽略系统代理设置的应用，可以按需启用 **TUN 模式**来接管流量，系统可能要求授权。

![在 Clash Verge Rev 中导入订阅并选择节点的图解](./docs/images/zh-CN-guide.png)

*启用刚导入的配置，再在 VPNGate-Test 中选中节点。*

## 更新、分流与导出

GitHub Actions 每两小时更新并提交住宅节点快照，Cloudflare Git 集成随后自动部署 Worker。订阅地址不变，在 Clash 的订阅页点击更新即可获取新快照。

每个客户端各自保存下载的配置，因此同一地址在不同更新时间会显示不同节点。YAML 顶部已标注**源快照时间（UTC）和筛选后的节点数**，可用来核对是否为同一批列表。建议把客户端订阅更新间隔设为 **2 小时**。Cloudflare Worker 使用 `profile-update-interval: 2` 提示支持该字段的客户端每两小时更新；手机端是否检查更新取决于 App 活动或 VPN 连接，不能保证后台准点刷新。Auto/Fallback 的健康检查只检测已有节点，不会下载新的订阅列表。

规则模式下，局域网地址和已收录的中国域名直连，已收录的境外域名走所选节点。其余目标按 IP 判断，中国 IP 直连，其余走节点。Clash 的五条 `RULE-SET` 各引用一个可下载的 MetaCubeX 规则集，Mihomo 每 24 小时检查一次更新。 [分流规则数据](https://github.com/MetaCubeX/meta-rules-dat/tree/meta/geo)

`VPNGate-Test` 初次使用时默认选中第一个节点。手选后会一直使用该节点，直到你更换。要自动选节点，可在 `VPNGate-Test` 中选择 `VPNGate-Auto`，每 15 分钟测一次延迟，切换容差为 100 毫秒。选择 `VPNGate-Fallback` 则每 5 分钟检测一次，按列表顺序使用第一个有响应的节点。这两个组在使用时才定期检测，切换节点后出口国家或地区可能变化。

用遵循系统代理设置的浏览器查出口 IP 时，打开**系统代理**并使用**规则**模式。`whatismyip.com`、`whatismyipaddress.com`、`ipify.org`、`ipinfo.io` 及其子域名会走 `VPNGate-Test`，这条规则优先于国内分流规则。如果使用**全局**模式，请在单独的 `GLOBAL` 组中选中 `VPNGate-Test`，让它跟随同一节点选择。

网页支持按地区筛选、按主机名或 IP 搜索。可以下载原始 `.ovpn` 文件，或勾选节点导出 Mihomo `proxies:` 列表，合并到已有配置。顶部订阅地址提供带策略组和分流规则的完整配置。包含不兼容选项的原始配置仍可浏览，转换时会跳过。

## 在本机运行

安装 Node.js 22 或更高版本后，直接在终端启动，无需安装 npm 依赖。

```sh
git clone https://github.com/webLiang/vpngate-mihomo-sub.git
cd vpngate-mihomo-sub
node local.mjs
```

在同一设备的 Clash 中导入 `http://127.0.0.1:18788/subscription.yaml`。获取或更新本机订阅时需要保持服务运行。若端口已被占用，可设置环境变量 `PORT`。 [打开本机节点页](http://127.0.0.1:18788/)

本机服务缓存节点列表五分钟。上游暂时不可用时，可以继续提供上次保存的数据。`GET /api/servers` 返回原始节点记录及其抓取时间。

## 免费 GitHub + Cloudflare Worker 部署（不使用 GitHub Pages）

仓库内的 GitHub Actions 负责定时更新住宅节点快照；Cloudflare 通过原生 Git 集成部署 Worker。**此方式不需要配置 `CLOUDFLARE_API_TOKEN` 或 `CLOUDFLARE_ACCOUNT_ID`。**不需要开通 GitHub Pages。

### 一次性设置

1. 在 GitHub 仓库 **Settings → Actions → General → Workflow permissions** 中允许工作流写入仓库内容（`Read and write permissions`），这样快照工作流才能提交 `generated/snapshot.json`。
2. 在 Cloudflare Dashboard 中选择 **Workers & Pages → Create application → Connect to Git**，连接 GitHub 并选择此仓库和 `main` 分支。授权 Cloudflare GitHub App 访问该仓库即可，不需要 API Token Secret。
3. 配置 Workers Builds：构建命令设为 `npm test`，部署命令设为 `npx wrangler@4 deploy`。仓库 `wrangler.toml` 会调用构建脚本，把本次 checkout 中的 `generated/snapshot.json` 复制进 Worker 静态资源。Cloudflare 只需 checkout 已连接的仓库，不需要设置 `SNAPSHOT_URL` 或 Cloudflare API 凭据。
4. 快照工作流提交到同一个仓库，因此 Worker 会随该仓库部署拿到同一份快照；无需额外变量。若需要限制网页访问，可在 Cloudflare Worker 的 **Settings → Variables and Secrets** 中新增名为 `UUID` 的 Secret（值为你自定义的 UUID）。配置后，首次访问必须使用 `https://你的Worker域名/?uuid=你的UUID`；通过校验后浏览器会在 7 天内使用安全 Cookie 加载页面资源。Clash 订阅地址也要写成 `https://你的Worker域名/subscription.yaml?uuid=你的UUID`。不配置 `UUID` 时，网站保持公开，行为与原来相同。

### 首次运行

1. 在 GitHub **Actions → Update residential snapshot → Run workflow** 手动运行一次，等待它生成并提交 `generated/snapshot.json`。
2. Cloudflare 的 Git 集成会在代码/快照提交后自动构建并部署 Worker。构建把同一 checkout 中的快照打包进 Worker 静态资源；订阅请求读取随 Worker 部署的快照，并由 Cloudflare 边缘缓存 5 分钟。
3. 部署完成后，订阅地址为：

```text
https://你的Worker域名/subscription.yaml
```

若要仅通过 GitHub 改了 Worker 代码进行部署，推送到 Cloudflare 连接的分支也会触发自动部署。部署流程使用 Cloudflare 自己的 Git 集成凭据，不要在 GitHub Actions 添加 Wrangler 部署用的 Cloudflare API Token。


## 来源与许可

本项目源自 RememberOurPromise 的 OpenVPNGate4Mihomo，沿用上游的 Unlicense。分流规则由 MetaCubeX 维护。 [OpenVPNGate4Mihomo](https://github.com/RememberOurPromise/OpenVPNGate4Mihomo) · [Unlicense](./LICENSE)

VPN Gate 提供公开节点记录和 OpenVPN 配置，节点由志愿者运营。使用前可以查阅 VPN Gate 的日志政策。 [VPN Gate 节点接口](https://www.vpngate.net/api/iphone/) · [日志政策](https://www.vpngate.net/en/about_abuse.aspx)
