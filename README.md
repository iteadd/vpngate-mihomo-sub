# vpngate-mihomo-sub

[English](./README.md) · [简体中文](./README.zh-CN.md) · [Español](./README.es.md) · [हिन्दी](./README.hi.md) · [العربية](./README.ar.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md)

Import VPN Gate volunteer relays that pass the residential-candidate filter into Clash Verge Rev as a Mihomo subscription. While building each snapshot, the job starts an OpenVPN tunnel for every relay and queries IPPure's current-egress endpoint through that tunnel. A relay is dropped if the tunnel cannot be established or is confirmed offline; if IPPure itself fails while an independent egress check confirms Internet access through the tunnel, the HomeGuardian hostname heuristic is used as a fallback. Your device connects directly to the selected volunteer relay.

[Browse relays](https://your-worker.workers.dev/) · [Download subscription](https://your-worker.workers.dev/subscription.yaml) · [GitHub](https://github.com/iteadd/vpngate-mihomo-sub)

## Residential IP filtering

For every VPN Gate relay, snapshot generation:

1. Starts OpenVPN from the relay's `.ovpn` profile and routes the default egress through the tunnel. A tunnel-handshake failure drops that relay; hostname rules cannot make a disconnected relay pass.
2. After the tunnel is ready, requests IPPure's current-egress endpoint, `https://my.ippure.com/v1/info`. A valid response also confirms that the tunnel can reach the public Internet. The relay is retained only when the egress is marked residential and its risk score is below 40.
3. If IPPure returns an HTTP error or invalid response, the received response confirms connectivity and the failure is treated as IPPure-specific. If IPPure produces no response or times out, the job then probes independent IP-check endpoints through the tunnel. A successful independent probe enables the HomeGuardian hostname fallback; if both IPPure and the independent checks fail, the relay is dropped as offline.
4. The fallback rejects `public-vpn` and accepts `vpn` followed by at least five digits or `vpnv` followed by digits. A failed tunnel, a tunnel that disconnects during probing, or an explicit IPPure non-residential/risk score of 40 or higher always drops the relay.

Probes run sequentially so concurrent OpenVPN tunnels cannot compete over the default route. There is no preflight connectivity check; independent egress checks run only after an IPPure lookup failure to distinguish an offline relay from an IPPure-specific issue.

## GitHub Actions + Cloudflare Worker without GitHub Pages

GitHub Actions only updates the residential snapshot. Cloudflare's native GitHub integration builds and deploys the Worker, so no GitHub Pages or Cloudflare API-token GitHub secrets are required.

### One-time setup

1. In GitHub **Settings → Actions → General → Workflow permissions**, enable **Read and write permissions** so the snapshot workflow can commit `generated/snapshot.json`.
2. In Cloudflare Dashboard, choose **Workers & Pages → Create application → Connect to Git**, authorize the Cloudflare GitHub App for this repository, and select the repository and `main` branch.
3. In Workers Builds, set build command to `npm test` and deploy command to `npx wrangler@4 deploy`. The repository's `wrangler.toml` invokes a build script that bundles the checked-out `generated/snapshot.json` into Worker assets. Cloudflare only needs to check out the connected repository; no snapshot URL or Cloudflare API credentials need to be configured.

### First deployment

1. In GitHub **Actions → Update residential snapshot → Run workflow**, run it once and wait for it to commit `generated/snapshot.json`.
2. Cloudflare Git integration automatically builds and deploys after the snapshot/code commit. The snapshot workflow runs every two hours; the Worker serves the snapshot bundled from that same repository checkout and Cloudflare caches it at the edge for five minutes.
3. Import this URL into Clash:

```text
https://your-worker-domain/subscription.yaml
```

Only the snapshot workflow needs GitHub Actions write permission. Cloudflare handles Worker deployment authentication through its Git integration.
This project generates a Mihomo YAML subscription containing **OpenVPN** relays (`type: openvpn`). A client must support this outbound protocol; accepting Clash subscriptions alone is not enough. Use **Mihomo v1.19.28 or later**, preferably **v1.19.34 or later**, as tested here. CBC support starts at v1.19.26, but all connection stability options used below require v1.19.28. [Mihomo OpenVPN options](https://github.com/MetaCubeX/mihomo/blob/v1.19.28/adapter/outbound/openvpn.go)

- **Windows / macOS / Linux:** use [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest). Choose the maintained **Rev** project when downloading, rather than the old Clash Verge.
- **iOS / iPadOS:** use **Clash Mi** (iOS 15 or later). [App Store](https://apps.apple.com/us/app/clash-mi/id6744321968) · [Official downloads](https://clashmi.app/download). Downloading or updating requires an Apple account from a supported storefront; mainland China accounts cannot download it.
- **Android:** use [FlClash](https://github.com/chen08209/FlClash/releases/latest) or [Clash Mi](https://clashmi.app/download).

These clients can use the same subscription URL shown below. Check the **core version**, not just the app version. Clash Mi updates its bundled core through app updates.

**Karing is currently not recommended for this subscription.** It uses a modified sing-box core, and its [official protocol list](https://karing.app/en/faq.html) does not include OpenVPN. Its ability to import Clash configurations does not by itself provide support for these relays.

As an alternative on iOS or Android, download a relay's original `.ovpn` file from the website and import it into [OpenVPN Connect](https://openvpn.net/client/). This imports one relay profile, without this project's automatic subscription updates or routing rules. [VPN Gate's OpenVPN guide](https://www.vpngate.net/en/howto_openvpn.aspx)

On a physical Android 12 device, Clash Mi 1.0.33 with Mihomo 1.19.34 successfully fetched an HTTPS page through a selected OpenVPN relay. End-to-end connections on iOS have not yet been verified for this project.

**If many relays time out:** update both subscriptions and compare the same relay IP using the same test URL. The generated subscription enables **Unified Delay** and sets group probes to `http://cp.cloudflare.com/generate_204` with a **15000 ms** timeout, including the Auto/Fallback health checks. **Clash Mi's native manual test button uses its own profile/app settings**, so set that URL and timeout once in the profile editor; YAML does not configure those local values. App overrides can also replace Unified Delay. Reconnect after changing core settings. Unified Delay reduces the influence of initial handshakes on the displayed latency; it does not make the connection faster. Individual relays can still reject authentication or time out; check their errors in the logs.

**Connection stability:** exported relays explicitly set `ping: 3`, `ping-restart: 30` and `handshake-timeout: 30` (seconds). Mihomo does not automatically apply the server's pushed keepalive settings; explicit pings prevent VPN Gate from closing an idle tunnel, while the separate handshake timeout lets a slow initial handshake continue after a request times out. Stock Mihomo still limits an ordinary connection's initial dial to five seconds, so the first request may need a retry or a latency test beforehand. These settings cannot fix a server's `AUTH_FAILED` rejection. Testing the entire list can keep many OpenVPN tunnels active and consume battery and data; test a few relays when troubleshooting.

**Some websites fail while others work:** incorrect local DNS answers can affect individual domains such as Google. Exported nodes enable `remote-dns-resolve: true` with `dns: ["1.1.1.1", "8.8.8.8"]`, so proxied domain connections resolve their destination through the selected VPN relay. This was verified on Android in Quetta: Google search loaded after enabling node DNS on the same relay. Direct connections continue to use the client's DNS; reload a browser page if it retains an old address.

## Connect with Clash Verge Rev

Copy this subscription URL. It stays the same when the relay list changes.

```text
https://your-worker-domain/subscription.yaml
```

1. Download the Clash Verge Rev installer for your operating system and processor from the official release page. Open the app and check the **Mihomo core version** in Settings. Use **v1.19.28 or later**, preferably **v1.19.34 or later**, for the OpenVPN ciphers and connection stability options in this subscription. [Official installers](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest)
2. Open **Profiles / Subscriptions**, paste the URL and choose **Import**. Select the new profile card to activate it.
3. Switch to **Rule** mode. Under **Proxies**, open **VPNGate-Test**, run the latency test and choose a relay that responds. The flag, region name and IP distinguish the relays.
4. To use it with a browser that follows your system proxy settings, enable **System Proxy**. For applications that ignore those settings, choose **TUN Mode** if you want Clash to route their traffic. TUN can require system permissions.

![Illustrated guide to importing the subscription and choosing a relay in Clash Verge Rev](./docs/images/en-guide.png)

*Activate the imported profile, then select your relay in VPNGate-Test.*

## Updates, routing and exports

GitHub Actions updates the residential snapshot every **two hours** and commits it to the repository. Cloudflare's connected Git integration then deploys the updated Worker, and the fixed subscription URL serves the latest snapshot. If the node list changes, update the profile in Clash. Node availability changes as volunteers join and leave; if a relay times out, test another one from your device.

Each client stores its own downloaded profile, so clients can show different nodes until refreshed. The YAML header records the **snapshot time (UTC) and filtered relay count**. Set the client subscription refresh interval to **two hours**. The Worker sends `profile-update-interval: 2` to clients that honor that header. Mobile refresh checks depend on app activity or VPN connection and are not guaranteed to run on an exact background schedule. Auto/Fallback checks test existing relays; they do not download a new snapshot.

In Rule mode, private destinations and listed Chinese domains go directly. Listed domains outside China use the selected relay. For remaining destinations, Chinese IP ranges go directly and the rest use the relay. The five `RULE-SET` entries refer to downloadable MetaCubeX rule sets, which Mihomo checks every 24 hours. [Rule data](https://github.com/MetaCubeX/meta-rules-dat/tree/meta/geo)

`VPNGate-Test` starts with the first relay. A manually selected relay stays selected until you change it. For automatic selection, choose `VPNGate-Auto` inside `VPNGate-Test` to compare latency every 15 minutes with a 100 ms switching tolerance. Choose `VPNGate-Fallback` to check availability every 5 minutes and use the first responding relay in list order. These groups run periodic checks while in use. A switch can change your exit country.

To check your exit IP in a browser that uses the system proxy, enable **System Proxy** and use **Rule** mode. Requests to `whatismyip.com`, `whatismyipaddress.com`, `ipify.org` and `ipinfo.io`, including their subdomains, use `VPNGate-Test` before the China rules are considered. In **Global** mode, explicitly select `VPNGate-Test` in the separate `GLOBAL` group to follow the same relay choice.

On the website, filter by region or search by host or IP. You can download an original `.ovpn` file or select relays to export a Mihomo `proxies:` list for an existing configuration. The subscription URL includes both the selection group and routing rules. Profiles with unsupported options may appear on the website but are skipped during conversion.

## Run on your own device

With Node.js 22 or later, start the local service directly. It has no npm dependencies.

```sh
git clone https://github.com/webLiang/vpngate-mihomo-sub.git
cd vpngate-mihomo-sub
node local.mjs
```

Use `http://127.0.0.1:18788/subscription.yaml` in Clash on the same device. Keep the server running while fetching or updating the local subscription. Set `PORT` if the default port is in use. [Local relay browser](http://127.0.0.1:18788/)

The local service caches the feed for five minutes and can serve its last saved copy if the upstream is temporarily unavailable. `GET /api/servers` returns the source records and their fetch time.

## Free GitHub account + Cloudflare Worker (no GitHub Pages)

GitHub Actions only updates the residential snapshot. Cloudflare's native GitHub integration builds and deploys the Worker, so you do not need GitHub Pages or Cloudflare API-token GitHub secrets.

### One-time setup

1. In GitHub **Settings → Actions → General → Workflow permissions**, enable **Read and write permissions** so the snapshot workflow can commit `generated/snapshot.json`.
2. In Cloudflare Dashboard, choose **Workers & Pages → Create application → Connect to Git**, authorize the Cloudflare GitHub App for this repository, and select the repository and `main` branch.
3. In Workers Builds, set build command to `npm test` and deploy command to `npx wrangler@4 deploy`. The repository's `wrangler.toml` runs a build script that bundles the checked-out `generated/snapshot.json` into the Worker assets. Cloudflare only needs to check out the connected repository; do not set `SNAPSHOT_URL` or Cloudflare API-token secrets.
4. The snapshot workflow writes back to that same repository, so the Worker receives the same snapshot on deployment. No extra variable is needed. To restrict access, add a Cloudflare Worker **Secret** named `UUID` under **Settings → Variables and Secrets**. After it is configured, the first browser visit must use `https://your-worker-domain/?uuid=your-uuid`; after validation, the browser uses a secure cookie for page assets for seven days. The Clash subscription URL must also include `https://your-worker-domain/subscription.yaml?uuid=your-uuid`. If `UUID` is not configured, the site remains public and behaves as before.

### First deployment

1. In GitHub **Actions → Update residential snapshot → Run workflow**, run it once and wait for it to commit `generated/snapshot.json`.
2. Cloudflare Git integration automatically builds and deploys after the snapshot/code commit. The build bundles the snapshot generated in the same checkout; the Worker serves that bundled snapshot and Cloudflare caches it at the edge for five minutes.
3. Import this URL into Clash:

```text
https://your-worker-domain/subscription.yaml
```

Only the snapshot workflow needs GitHub Actions write permission. Cloudflare handles Worker deployment authentication through its Git integration.


## Credits and license

This project is derived from RememberOurPromise’s OpenVPNGate4Mihomo and retains its Unlicense. MetaCubeX maintains the routing data. [OpenVPNGate4Mihomo](https://github.com/RememberOurPromise/OpenVPNGate4Mihomo) · [Unlicense](./LICENSE)

VPN Gate supplies the public relay records and OpenVPN profiles. Volunteers operate the relays. Review VPN Gate’s logging policy when choosing how to use them. [VPN Gate feed](https://www.vpngate.net/api/iphone/) · [Logging policy](https://www.vpngate.net/en/about_abuse.aspx)
