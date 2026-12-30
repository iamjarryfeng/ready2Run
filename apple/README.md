# ready2Run Apple 客户端（MVP 壳工程）

最小可运行的 iOS / Mac Catalyst 壳：`WKWebView` 直接打开 `https://ready2run.cn`，自动播放音频会话已配置（静音键下也能朗读）。

## 本机要求
- 先安装 **Xcode**（App Store 搜索 Xcode，约 10+ GB；命令行 `xcodebuild` 单独安装不够用）。
- Xcode → Settings… → Accounts 登录 Apple ID（免费 Personal Team 即可，7 天签名试用）。

## 在 iPhone 上跑（免费 Personal Team，7 天）
1. 打开 `apple/Ready2Run.xcodeproj`。
2. 选中工程 `Ready2Run` → `Signing & Capabilities` → Team 选你的 Personal Team；如果 Bundle ID `cn.ready2run.app` 冲突，改成 `cn.ready2run.app.<你的后缀>`。
3. 用数据线连接 iPhone，在手机上「信任此电脑」；iOS 16+ 需在 `设置 → 隐私与安全性 → 开发者模式` 打开并重启。
4. Xcode 顶部运行目标选你的 iPhone，按 `⌘R`。首次运行若提示不受信任，到 `设置 → 通用 → VPN与设备管理` 信任开发者证书。
5. 7 天后签名过期，重新连 Mac 按 `⌘R` 安装一次即可。

## 在 Mac 上跑
运行目标选 `My Mac (Designed for iPad / Mac Catalyst)` 即可，同样 7 天签名。

## 已知边界（后续再做）
- 目前直接加载线上页面（rapid MVP）；上架前需改为 bundle 本地 `public/` 资源 + 原生 TTS（`AVSpeechSynthesizer`）等，否则易被 4.2 最低功能性拒审。
- 未替换内置打赏二维码（上架前需改为 IAP 或隐藏）。
- App 图标为占位，需要补 1024×1024 图标。
