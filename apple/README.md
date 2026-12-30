# ready2Run Apple 客户端（iOS / Mac Catalyst）

SwiftUI + WKWebView 离线壳工程：

- **本地前端**：`public/` 作为 folder reference 打进 App，通过自定义 `r2r://local/` scheme 加载（不依赖线上网页）。
- **API 代理**：页面内 `/api/*` 请求由 `WKURLSchemeHandler` 转发到 `https://ready2run.cn`；非 GET 请求体经 `X-R2R-Body-B64` 头传入，绕过 WKURLSchemeTask 不带 body 的限制。
- **原生朗读**：注入 `window.R2R_NATIVE_SPEAK`，调用 `AVSpeechSynthesizer`（美音 en-US / 英音 en-GB，离线）；`public/js/app.js` 的 `speak()` 优先使用它，且原生模式下不注册 Service Worker。
- **合规处理**：App 内隐藏所有打赏入口（侧栏/设置/完成页/品牌菜单/关于）；已加入 `PrivacyInfo.xcprivacy` 和 1024 图标；App 首屏不依赖网络（离线壳 + API 失败时仍可打开界面）。

## 本机运行
- Xcode 打开 `apple/Ready2Run.xcodeproj`。
- 真机：Signing & Capabilities 选个人 Team（免费 Personal Team 7 天签名），Bundle ID 冲突则改 `cn.ready2run.app.xxx`；iPhone 信任电脑、开发者模式打开后 `⌘R`。
- Mac：目标选 `My Mac (Mac Catalyst)` 直接 `⌘R`。

## 后续（正式上架前）
- 进度持久化依赖 WKWebView 本地存储（重装会丢）；可加 iCloud KVS 或原生账号同步。
- 每日提醒本地通知、小组件、触感反馈等原生增强。
