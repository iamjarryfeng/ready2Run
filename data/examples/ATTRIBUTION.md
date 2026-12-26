# 拼写页例句数据来源

`data/examples/<dictId>.json` 用于拼写练习页的「例句 / AI 组句」展示，格式：

```json
{
  "appointment": { "en": "...", "zh": "...", "source": "Tatoeba" },
  "explosive": { "en": "...", "zh": "...", "source": "AI", "form": "explosive" }
}
```

来源与许可：

- **CET-4 / CET-6 / 考研 / 雅思 / 托福 / GRE / 新概念 2 / 托业**：取自开源项目
  [RealKai42/qwerty-learner](https://github.com/RealKai42/qwerty-learner)（GPL-3.0）
  的预生成例句数据（`examples/<dict>.json`），其中带 `source: "AI"` 的句子由该项目使用 AI 生成，
  带 `source: "Tatoeba"` 的来自 Tatoeba（CC-BY 2.0 FR）并经过编辑。
- **程序员英语**，以及上游未覆盖的少量单词：回退使用本项目的 `data/sentences/<dictId>.json`
  （来自 Tatoeba 英汉双语语料，CC-BY 2.0 FR，经筛选清洗）。
- `form` 字段表示例句中实际出现的屈折形式（如 `governed`），用于页面高亮。
- 词性标签（如 `n.`、`vt.`、`adj.`）由前端从词库释义文本中解析展示。
