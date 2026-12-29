<p align="center">
  <img src="docs/banner-ielts.png" alt="ready2Run · 准备开润 — 敲击 · 记忆 · 流利" width="100%" />
</p>

<p align="center">
  <a href="https://119.28.56.76.sslip.io"><img src="https://img.shields.io/badge/Live%20Demo-Try%20Now-10b981?style=flat-square&logo=googlechrome&logoColor=white" alt="Live Demo" /></a>
  <a href="https://github.com/iamjarryfeng/ready2Run/actions/workflows/ci.yml"><img src="https://github.com/iamjarryfeng/ready2Run/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A5%2022.5%20%C2%B7%200%20deps-3ddc97?style=flat-square&logo=node.js&logoColor=white" alt="Node.js ≥ 22.5 · 0 dependencies" />
  <img src="https://img.shields.io/badge/ready2Run-9%20dicts%20%C2%B7%2022%2C261%20words%20%C2%B7%2022%2C261%20cloze-c9481f?style=flat-square" alt="9 dictionaries · 22,261 words · 22,261 cloze questions" />
  <img src="https://img.shields.io/badge/license-AGPL--3.0-c9481f?style=flat-square" alt="License AGPL-3.0" />
</p>

<h3 align="center">ready2Run · 准备开润</h3>

<p align="center">
  仿 <a href="https://github.com/RealKai42/qwerty-learner">Qwerty Learner</a> 的英语单词学习网站：跟打记拼写，填空练语境，错词按优先级复习。
</p>

<p align="center">
  <a href="https://119.28.56.76.sslip.io"><b>🔗 在线体验 Live Demo →</b></a>
</p>

<p align="center">
  <a href="#-界面预览">界面预览</a> ·
  <a href="#-功能亮点">功能亮点</a> ·
  <a href="#-快速开始">快速开始</a> ·
  <a href="#-错题优先级机制">错题优先级</a> ·
  <a href="#-词库与填空覆盖">词库与填空</a> ·
  <a href="#-技术架构">技术架构</a> ·
  <a href="#-english">English</a>
</p>

> **English** · **ready2Run（准备开润）** is a zero-dependency Node.js web app for learning English vocabulary through typing practice and fill-in-the-blank sentence exercises. It features TTS pronunciation, progressive prefix/suffix hints, a priority-based mistake notebook, learning statistics, and built-in SQLite persistence — no framework, no build step, no `npm install`.

---

## 💡 为什么会有这个项目？

背单词的痛点从来不是「找不到词表」，而是：

- 📖 **只看不写** —— 认识单词，拼写时却总是差一个字母；
- 🧠 **孤立记忆** —— 记住了中文释义，放到真实句子里却反应不过来；
- 🔁 **错词吃灰** —— 错题本越攒越多，却从来不知道该先复习哪个。

**ready2Run（准备开润）用三件事解决它们：**

| 痛点 | 解法 |
| --- | --- |
| 不会拼 | ⌨️ **跟打模式**：看着单词敲键盘，逐字母反馈，练出肌肉记忆 |
| 不会用 | ✍️ **填空**：缺词英文句子 + 整句中文翻译，听句子、看前缀/后缀，把单词放回语境 |
| 记不住 | 📕 **优先级错词本**：重复答错自动升级优先级，高优先级先复习，答对降级，归零才算掌握 |

---

## 📸 界面预览

<p align="center">
  <a href="docs/screenshots/practice-light.png"><img src="docs/screenshots/practice-light.png" alt="跟打模式（浅色主题）" width="49%" /></a>
  <a href="docs/screenshots/cloze-light.png"><img src="docs/screenshots/cloze-light.png" alt="填空模式（浅色主题）" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/screenshots/wrongbook-light.png"><img src="docs/screenshots/wrongbook-light.png" alt="错词本与优先级（浅色主题）" width="49%" /></a>
  <a href="docs/screenshots/stats-light.png"><img src="docs/screenshots/stats-light.png" alt="数据统计（浅色主题）" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/screenshots/result-light.png"><img src="docs/screenshots/result-light.png" alt="一组单词完成后的结果页（浅色主题）" width="100%" /></a>
</p>

<details>
<summary>查看深色主题与移动端截图</summary>
<br/>
<p align="center">
  <a href="docs/screenshots/practice-dark.png"><img src="docs/screenshots/practice-dark.png" alt="跟打模式（深色主题）" width="49%" /></a>
  <a href="docs/screenshots/cloze-dark.png"><img src="docs/screenshots/cloze-dark.png" alt="填空模式（深色主题）" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/screenshots/wrongbook-dark.png"><img src="docs/screenshots/wrongbook-dark.png" alt="错词本（深色主题）" width="49%" /></a>
  <a href="docs/screenshots/stats-dark.png"><img src="docs/screenshots/stats-dark.png" alt="数据统计（深色主题）" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/screenshots/mobile.png"><img src="docs/screenshots/mobile.png" alt="移动端适配" width="34%" /></a>
</p>
</details>

---

## ✨ 功能亮点

### 🎉 完成庆祝与结果梳理

- 完成一组或今日计划时触发纸屑礼花庆祝（遵循系统「减少动态效果」设置）
- 一组单词完成后展示 Qwerty 风格的完成页：正确率 / 用时 / WPM 圆环、错词卡片（释义 + 例句）与一次通过词条；支持重复本组、默写本组、再练错词（`R`）与下一组（`Enter`）
- 点击左上角品牌 Logo 可打开品牌菜单（关于、支持作者、GitHub 仓库），打开菜单或弹窗时自动暂停计时
- 结果页、品牌菜单与侧边栏均提供「支持作者」入口

### 🗓️ 每日计划 —— 同一组词，两种练法

- 左侧「计划」页设置每日单词量（默认 20，可选 10 / 20 / 50 / 100 / 200 或 1–200 自定义）与目标词库
- 「跟打」页与「填空」页共用**同一组、同一顺序**的今日单词：跟打练拼写，填空练语境，加深同一批词的记忆
- 计划页分别展示「跟打」与「填空」进度，并逐词标记两种练习是否完成；两边各完成一轮即达成今日计划
- 按天自动推进：第二天从下一组单词继续；支持「换一组」重置今日进度；计划数据随学习进度同步保存

### ⌨️ 跟打模式 —— 用键盘记住拼写

- **逐字母实时反馈**：已完成 / 当前位置（闪烁光标）/ 未输入 / 拼写错误（红色抖动）一目了然
- **实时数据面板**：速度（WPM）、正确率、用时、进度条
- **拼错从头重拼**：Qwerty Learner 同款动效 —— 错误字母标红、整词抖动约 0.3 秒后清空已输入内容，从第一个字母重新开始，并自动收入错词本
- **首键计时 · 离开暂停**：第一次按键才开始计时，切换到其他页面自动暂停
- **虚拟键盘**：默认关闭，可在「设置 → 虚拟键盘」手动开启；开启后显示在练习区下方，实时高亮下一个应敲按键，支持直接用鼠标或手指点击按键输入
- **默写模式**：一键隐藏单词字母（仅显示 `_` 占位），保留词性、释义、音标与例句（例句中目标词同步挖空），自动朗读单词，根据发音和释义默写拼写；输入正确的字母会逐个显现
- **单词详情**：拼写页同步展示词性标签（实词 6 类：名词/动词/形容词/副词/代词/数词；虚词 4 类：冠词/介词/连词/感叹词，悬停可看说明）、中文释义与例句（Tatoeba 例句 / AI 组句），拼写错误仅以红色字母 + 抖动标识，不弹提示条
- **断点续练**：每个词库独立保存练习位置，下次打开接着上次继续
- **乱序练习**：可随时打乱词库顺序；`Esc` 快速跳过当前词

### ✍️ 填空模式 —— 在语境中补全单词

> 页面显示**挖去目标词的英文句子**与**整句中文翻译**，一步步给出提示，直到你想起它。

| 步骤 | 操作 | 提示方式 |
| --- | --- | --- |
| 1 | 阅读句子与翻译 | 根据句意与空格数量思考缺失的单词 |
| 2 | 点击 **播放** | 朗读完整英文句子，通过听力寻找线索 |
| 3 | 点击 **提示** | 每次交替揭示首/尾一个字母，逐步补全，如 `c_____` → `c____l` → `ca___l` |
| 4 | 点击 **答案** | 在原句空格中显示答案字母，并展示词性与释义（整句朗读），**自动加入错词本** |

- **直接在原句空格中输入**：正确字母逐个显现为绿色，无需下方输入框；拼完整后自动判定并进入下一题
- 拼错时与跟打页一致：错误位标红、空格抖动、播放提示音，随后从头重拼；只要本题拼错过，即使最终拼对也不会自动跳题，会加入错词本并等待你手动进入下一题（与「看答案」一致）
- 支持屈折变化：空格要求填入句中实际形式（如 `explosives`），看答案/答对后释义框在词性上方显示原形（如 `envisaged` → `envisage`）
- 答对的单词会降低错词优先级，掌握后自动移出错词本
- 题目进度按词库保存，支持乱序、重新开始、词库切换
- 填空自动朗读默认开启：切换到下一题自动朗读完整英文句子；如需关闭，可在「设置 → 发音 → 填空自动朗读」手动关闭

### 🎧 发音

- 默认通过服务端调用 **Microsoft Edge Read Aloud 神经网络语音**：美音 `en-US-AvaMultilingualNeural`、英音 `en-GB-RyanNeural`，比系统自带语音更接近日常真人发音
- 生成结果按「音色 + 文本」哈希缓存到 `data/audio/`，同一句只需在线生成一次；Service Worker 也会缓存已播放音频
- 接口不可用或离线时，自动回退到浏览器 **Web Speech API**
- **美音 / 英音** 自由切换：跟打页点击音标可分别朗读，填空页右上角也有 `美音 / 英音` 切换并立即试听当前句
- 可开关自动发音；填空模式支持整句朗读

### 📕 带优先级的错词本 —— 越错越靠前

- 自动收录跟打拼错、填空选择「看答案」的单词，记录来源词库
- 记录 **答错次数、复习次数、答对次数、连续答对次数**
- **Lv.1 ~ Lv.5 错题优先级**：重复答错自动升级，高优先级词在错词本列表和复习队列中优先出现
- 复习答对降低优先级，降到 0 即视为掌握并移出
- 支持单词朗读、手动移除、一键复习、清空

### 📊 数据统计

- 累计练习单词数、累计时长、最佳 WPM、平均正确率、练习次数
- 最近 7 天练习量柱状图
- 最近练习记录（跟打 / 错词复习 / 填空）

### 🗄️ SQLite 持久化

- 服务端使用 Node.js 内置 **`node:sqlite`**（零第三方依赖）持久化到 `data/ready2run.db`
- 浏览器 `localStorage` 即时保存 + 服务端自动同步（匿名客户端 Cookie 识别）
- 即使清空浏览器缓存，也能通过 Cookie 从服务端恢复全部进度
- 支持学习数据 **导出 / 导入 JSON**、一键重置

### 🎨 体验细节

- **深色 / 浅色** 双主题，CSS Variables 统一设计系统
- **响应式布局**：桌面端侧边栏 + 移动端抽屉菜单
- **输入法兼容**：移动端支持输入法组合态（composition）处理，中文输入法误输入不会判错或卡住，会提示切换英文键盘；英文滑行输入可正常识别
- **PWA 可安装**：支持「添加到主屏幕 / 程序坞」，Service Worker 缓存页面、词库与句子数据，断网也能继续练习；内置 iOS / 桌面安装引导
- 零框架、零构建、零依赖：下载即运行
- 已做路径穿越防护、请求体大小限制、输入清洗等基础安全处理

---

## 🚀 快速开始

### 环境要求

- **Node.js ≥ 22.5**（推荐 24+，使用内置 `node:sqlite` 模块）
- **无需 `npm install`** —— 项目没有任何第三方依赖

### 启动

```bash
git clone https://github.com/iamjarryfeng/ready2Run.git
cd ready2Run

npm start
```

打开浏览器访问 👉 **<http://127.0.0.1:3000>**

开发时可用 `npm run dev`（等价于 `node --watch server.js`，修改代码自动重启）。

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 监听端口 |
| `HOST` | `127.0.0.1` | 监听地址（局域网访问可设为 `0.0.0.0`） |
| `DB_PATH` | `data/ready2run.db` | SQLite 数据库文件路径 |
| `LOG_REQUESTS` | 未设置 | 设为 `1` 时在终端输出请求日志 |
| `EDGE_TTS_VOICE_US` | `en-US-AvaMultilingualNeural` | Edge TTS 美音音色（可换 `en-US-EmmaMultilingualNeural`、`en-US-AndrewMultilingualNeural` 等） |
| `EDGE_TTS_VOICE_UK` | `en-GB-RyanNeural` | Edge TTS 英音音色（可换 `en-GB-SoniaNeural` 等） |
| `EDGE_TTS_RATE` | `+0%` | Edge TTS 语速，如 `-5%`、`+5%` |
| `FEISHU_WEBHOOK_URL` | 未设置 | 飞书机器人 Webhook；设置后服务端 500、TTS 失败与进程异常会发告警 |
| `TTS_PREWARM_GAP_MS` | `1500` | 计划词 TTS 预热队列每次合成后的间隔毫秒数（下限 200） |

---

## 🧠 错题优先级机制

错词本不是简单的「收集箱」，而是一个会根据表现动态调整优先级的复习队列。

```mermaid
flowchart LR
    A[答错 / 看答案] --> B[进入错词本 · Lv.1]
    B -->|再次答错| C[优先级 +1 · 最高 Lv.5]
    C -->|复习又答错| C
    C -->|答对| D[优先级 -1]
    D -->|Lv.1 再答对| E[掌握 · 移出错词本]
    D -->|再次答错| C
```

| 事件 | 答错次数 | 复习次数 | 优先级变化 |
| --- | :---: | :---: | --- |
| 首次答错（跟打拼错 / 填空看答案） | 1 | 0 | 进入错词本，**Lv.1** |
| 在任意模式下再次答错（含复习时答错） | +1 | 仅复习模式 +1 | **+1 级**，最高 Lv.5 |
| 在错词本复习中答对 | 不变 | +1 | **−1 级** |
| 在跟打 / 填空中答对 | 不变 | 不变 | **−1 级** |
| 优先级降到 0 | — | — | 视为掌握，移出错词本 |

**优先级等级：**

| 等级 | 标签 | 颜色 | 含义 |
| :---: | :---: | :---: | --- |
| Lv.1 | 低 | 灰 | 刚进入错词本，答对 1 次即可移出 |
| Lv.2 | 中 | 蓝 | 需要连续答对 2 次 |
| Lv.3 | 高 | 黄 | 反复出错的顽固词 |
| Lv.4 | 很高 | 红 | 重点关照对象 |
| Lv.5 | 极高 | 红（实心徽章） | 多次答错的「钉子户」，最高优先级 |

**排序规则**：错词本列表与「复习错词」出题顺序均按
`优先级 DESC → 答错次数 DESC → 最近答错时间 DESC` 排列，保证最需要复习的词最先出现。

---

## 📚 词库与填空覆盖

内置 **9 个词库、22,261 个单词**，以及 **22,261 道填空题**：

| 词库 | 分类 | 词数 | 填空题 | 覆盖率 |
| --- | --- | ---: | ---: | ---: |
| **CET-4** 大学英语四级 | 大学英语 | 2,607 | 2,607 | 100.0% |
| **CET-6** 大学英语六级 | 大学英语 | 2,345 | 2,345 | 100.0% |
| **考研英语** | 考试备考 | 3,725 | 3,725 | 100.0% |
| **雅思 IELTS** | 出国考试 | 3,575 | 3,575 | 100.0% |
| **托福 TOEFL** | 出国考试 | 4,264 | 4,264 | 100.0% |
| **GRE 1500** | 出国考试 | 1,530 | 1,530 | 100.0% |
| **托业 TOEIC** | 商务英语 | 1,685 | 1,685 | 100.0% |
| **新概念英语 2** | 经典教材 | 830 | 830 | 100.0% |
| **程序员英语** IT / 编程词汇 | 专业英语 | 1,700 | 1,700 | 100.0% |
| **合计** | | **22,261** | **22,261** | |

> 填空题由 Tatoeba 双语语料与拼写页例句（`form` 变形匹配）生成；全部 9 个词库的每个单词均有对应填空题。
>
> 拼写页例句覆盖：全部 9 个词库均为 100%（22,261 / 22,261 词）。

---

## 🛠️ 技术架构

**少即是多**：没有 React / Vue / Vite / Webpack，没有 500 MB 的 `node_modules`。整个应用只需要一个 Node.js 进程和三个核心文件即可运行。

| 层次 | 技术选型 |
| --- | --- |
| 运行时 | Node.js 原生 `node:http`（ESM） |
| 数据库 | Node.js 内置 `node:sqlite`（SQLite，WAL 模式） |
| 前端 | 原生 HTML + CSS Variables + ES Modules，单页应用 |
| 发音 | Edge Read Aloud TTS（服务端代理 + 按句缓存，失败回退 Web Speech API） + Web Audio API（提示音） |
| 词库数据 | JSON 词库文件（gzip 传输 + 内存缓存 + ETag） |
| 例句数据 | Tatoeba 英汉双语例句，离线清洗后生成并打包为 JSON |

### 项目结构

```text
ready2Run/
├── server.js                  # Node.js HTTP 服务：静态资源 + JSON API + gzip/ETag
├── db.js                      # SQLite 数据层：建表、读写事务、旧数据迁移
├── package.json               # 零依赖，仅含 start / dev 脚本
├── public/
│   ├── index.html             # 单页应用结构（跟打 / 填空 / 错词本 / 统计 / 设置）
│   ├── style.css              # 设计变量、双主题与全部样式
│   ├── favicon.svg
│   ├── manifest.webmanifest   # PWA 应用清单
│   ├── sw.js                  # Service Worker（离线缓存）
│   └── js/app.js              # 前端全部逻辑
├── data/
│   ├── dicts/                 # 9 个词库 + index.json 元信息
│   ├── examples/              # 拼写页例句数据（Tatoeba / AI 组句）
│   ├── pos.json               # 词性数据（ECDICT）
│   ├── sentences/             # 填空题题目 + 覆盖统计 + 语料许可说明
│   └── ready2run.db           # SQLite 数据库（运行时生成，已加入 .gitignore）
├── docs/                      # README 图片资源（banner / screenshots / social preview）
├── scripts/                   # 维护脚本
├── LICENSE                    # AGPL-3.0
├── NOTICE                     # 品牌与第三方内容声明
└── README.md
```

### 数据库表设计

| 表 | 说明 | 关键字段 |
| --- | --- | --- |
| `clients` | 客户端设置与累计统计 | `client_id`, `settings_json`, `totals_json`, `current_dict_id` |
| `dict_progress` | 跟打模式各词库进度 | `client_id`, `dict_id`, `position` |
| `cloze_progress` | 填空各词库进度 | `client_id`, `dict_id`, `position` |
| `wrong_words` | 错词本与优先级 | `word_key`, `wrong_count`, `review_count`, `correct_count`, `correct_streak`, `priority`, `last_wrong_at`, `last_reviewed_at` |
| `practice_sessions` | 练习记录 | `ts`, `dict_id`, `mode`, `words`, `wrong`, `wpm`, `accuracy`, `duration_ms` |
| `daily_stats` | 每日练习量 | `day`, `words`, `time_ms`, `keys`, `errors` |

- 全部写入操作使用 SQLite 事务（`BEGIN IMMEDIATE ... COMMIT`），避免并发写入产生半截状态
- 服务端写入前对请求体做字段级清洗与长度限制
- 首次启动会自动把旧版 `data/progress.json` 迁移进 SQLite（迁移后重命名为 `progress.json.migrated`），并将旧数据库文件名 `qwerty.db` 自动重命名为 `ready2run.db`

### API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/dicts` | 获取词库列表 |
| `GET` | `/api/dicts/:id` | 获取指定词库的单词列表（支持 gzip） |
| `GET` | `/api/sentences` | 获取各词库填空覆盖统计 |
| `GET` | `/api/sentences/:id` | 获取指定词库的填空题题目（支持 gzip） |
| `GET` | `/api/examples/:id` | 获取指定词库拼写页例句（支持 gzip） |
| `GET` | `/api/pos` | 获取词性映射表（ECDICT） |
| `GET` | `/api/progress?clientId=...` | 获取该客户端保存的全部学习进度 |
| `PUT` / `POST` | `/api/progress?clientId=...` | 保存学习进度（JSON，上限 1MB） |
| `DELETE` | `/api/progress?clientId=...` | 删除学习进度 |

### 快捷键

| 按键 | 作用 |
| --- | --- |
| 字母 / 符号 / 空格 | 输入当前字符 / 补全单词 |
| `Enter` | 进入下一题（填空答对 / 看答案后） |
| `Esc` | 跳过当前单词 / 题目；弹窗打开时关闭弹窗 |

---

## 🗺️ Roadmap

- [x] 跟打模式（逐字母反馈、WPM、正确率、虚拟键盘、断点续练）
- [x] 填空模式（播放、前缀/后缀提示、原句内直接拼写、答案加入错词本）
- [x] 错词本与动态错题优先级（Lv.1 ~ Lv.5、复习次数记录）
- [x] 学习数据统计与最近 7 天趋势图
- [x] SQLite 持久化与旧数据自动迁移
- [x] 深色 / 浅色主题与移动端适配
- [ ] 账号登录与多设备云端同步
- [ ] 自定义词库 / 例句导入
- [ ] 更丰富的例句来源与词库（如考研、专四专八、日语假名等）
- [ ] 基于遗忘曲线的复习提醒
- [x] PWA 安装与离线练习（添加到主屏幕 / 程序坞）
- [ ] 界面多语言（English / 日本語）

> 有好的想法？欢迎提 Issue 或 PR，一起把它变得更好用 🚀

---

## 🤝 参与贡献

欢迎任何形式的贡献 —— 新词库、例句数据、Bug 修复、UI 改进、文档翻译都非常欢迎！详细流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

1. Fork 本仓库并创建你的分支：`git checkout -b feat/your-feature`
2. 提交你的修改：`git commit -m "feat: 添加你的功能"`
3. 推送分支并提交 Pull Request

**适合第一次贡献的方向：**

- 🐛 反馈使用中遇到的问题（附上复现步骤与浏览器版本）
- 📚 补充新的词库或填空例句
- 🌍 完善 README 的英文翻译或界面国际化
- 🎨 优化移动端交互与无障碍体验

提交 PR 前请确认：`node --check server.js && node --check db.js && node --check public/js/app.js` 通过，并在本地浏览器中验证相关页面。

---

## 🌍 English

**ready2Run（准备开润）** is an open-source, zero-dependency English vocabulary trainer for people who want to type faster and remember more.

👉 **[Live demo](https://119.28.56.76.sslip.io)**

### Highlights

- ⌨️ **Typing practice** — letter-by-letter feedback, live WPM / accuracy / time / progress, virtual keyboard highlight, US/UK text-to-speech, per-dictionary resume.
- ✍️ **Fill-in-the-blank sentences** — an English sentence with a missing word plus its Chinese translation. Listen to the full sentence, reveal prefix/suffix letters step by step, or reveal the answer (automatically added to your mistake notebook).
- 📕 **Priority-based mistake notebook** — every word has a priority from Lv.1 to Lv.5. Repeated mistakes escalate priority; correct reviews lower it until the word is mastered and removed. Words are always reviewed from highest to lowest priority.
- 📊 **Statistics** — totals, best WPM, accuracy, a 7-day activity chart, and recent session history.
- 🗄️ **Built-in SQLite persistence** — powered by Node.js `node:sqlite`; no external database or native addon required.
- 🎨 **Polished UI** — dark / light themes, responsive layout, 9 dictionaries (CET-4/6, IELTS, TOEFL, TOEIC, GRE, Kaoyan, NCE 2, IT English), 22,261 words and 22,261 cloze questions.

### Quick start

```bash
# Node.js >= 22.5 required; there is nothing to npm install
npm start
# → http://127.0.0.1:3000
```

### Tech stack

- **Backend:** Node.js native `http` + `node:sqlite` (ESM, zero dependencies)
- **Frontend:** Vanilla HTML / CSS / ES Modules — no framework, no build step
- **Audio:** Edge Read Aloud TTS (server proxy + per-sentence cache, Web Speech fallback) + Web Audio API
- **Data:** JSON dictionaries + curated Tatoeba English–Chinese sentence pairs

Licensed under **AGPL-3.0**. Brand identity is governed by [NOTICE](NOTICE). Dictionary data derived from [qwerty-learner](https://github.com/RealKai42/qwerty-learner) (GPL-3.0); sentence data from [Tatoeba](https://tatoeba.org/) (CC-BY 2.0 FR).

---

## 📄 许可证与数据致谢

- 本项目代码基于 **[GNU Affero General Public License v3.0](LICENSE)** 开源；通过修改版本提供网络服务时，请遵守 AGPL-3.0 第 13 条的源代码提供义务。
- **品牌与标识**：`ready2Run` / `准备开润` 名称、Logo、图标、界面视觉与宣传物料归项目作者所有，AGPL-3.0 不授予商标或品牌使用权；二次开发并公开部署/分发衍生版本时请替换品牌标识，详见 [`NOTICE`](NOTICE)。
- **词库数据**整理自开源项目 [RealKai42/qwerty-learner](https://github.com/RealKai42/qwerty-learner)（GPL-3.0）的公开词库，并做了去重与可键入性清洗。
- **填空例句**来自 [Tatoeba](https://tatoeba.org/) 英汉双语语料（[CC-BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/)）及由拼写页例句转换的项目自编/AI 例句，详见 [`data/sentences/ATTRIBUTION.md`](data/sentences/ATTRIBUTION.md)。
- 界面中的单词与句子朗读默认使用 Microsoft Edge Read Aloud 在线语音（非官方公开 API，生成结果按句缓存；不可用时回退浏览器 Web Speech API）；按键 / 错误 / 完成提示音素材与拼写页例句（含 AI 组句）来自 [RealKai42/qwerty-learner](https://github.com/RealKai42/qwerty-learner)（GPL-3.0）。
- 拼写页词性数据 `data/pos.json` 来自开源词典项目 [ECDICT](https://github.com/skywind3000/ECDICT)（MIT License），并与词库释义中的词性标记互补。
- 拼写页例句来源说明详见 [`data/examples/ATTRIBUTION.md`](data/examples/ATTRIBUTION.md)。

---

## ⭐ Star 支持

如果 ready2Run（准备开润）帮你多背了几个单词、敲得更快了一点，欢迎点一个 **Star** ⭐ —— 这是对开源作者最大的鼓励！

<p align="center">
  <img src="docs/screenshots/practice-light.png" alt="ready2Run · 准备开润" width="72%" />
</p>

<p align="center"><sub>ready2Run · 准备开润 —— 敲击 · 记忆 · 流利 · Made with ❤️ and Node.js</sub></p>
