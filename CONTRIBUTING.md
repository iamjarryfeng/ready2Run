# 参与贡献 ready2Run（准备开润）

感谢你愿意参与贡献！无论是新词库、例句数据、Bug 修复、界面改进还是文档翻译，都非常欢迎。

## 开发环境

- Node.js ≥ 22.5（推荐 24+）
- 无需 `npm install`（项目零第三方依赖）
- 启动：`npm start`，开发模式：`npm run dev`

## 本地检查

提交 PR 前请确保：

```bash
node --check server.js
node --check db.js
node --check public/js/app.js
npm run check          # 校验词库与句子填空数据
```

并在浏览器中手动验证相关页面。

## 提交 Pull Request

1. Fork 本仓库并创建分支：`git checkout -b feat/your-feature`
2. 提交清晰的 commit message，例如：
   - `feat: 新增 XXX 词库`
   - `fix: 修复移动端虚拟键盘溢出`
   - `docs: 完善英文 README`
3. 推送分支并提交 Pull Request，填写 PR 模板中的检查清单。

## 贡献数据

- **词库**：放在 `data/dicts/`，并在 `data/dicts/index.json` 中登记；单词字段为 `name`、`trans`，可选 `usphone`、`ukphone`。请确保数据来源允许再分发，并在 PR 中说明。
- **句子填空**：放在 `data/sentences/`，字段说明见 `data/sentences/ATTRIBUTION.md`。如引入新的语料来源，请同步更新许可与署名信息。
- 新增或修改数据后请运行 `npm run check`。

## 行为准则

请保持友善、尊重与建设性。我们欢迎不同背景、不同水平的贡献者。
