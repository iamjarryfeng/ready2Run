# 句子填空例句数据来源

`data/sentences/*.json` 中的英文例句与中文翻译来自：

- **Tatoeba** — https://tatoeba.org/
- 导出数据：https://downloads.tatoeba.org/exports/
- 许可协议：**CC-BY 2.0 FR** (Creative Commons Attribution 2.0 France)

例句经过以下处理：

1. 从 Tatoeba 英文句子与中文（cmn）句子中提取通过翻译链接关联的双语句对；
2. 过滤非 ASCII 字符、数字、过长或过短、非完整句子等低质量条目；
3. 以词库单词（含常见屈折变化形式：复数、过去式、进行时、比较级等）作为整词匹配；
4. 每个单词选取得分最高、且未被其他单词占用的例句，并挖去目标词生成填空题；
5. 中文翻译优先选择简体中文版本；
6. 人工清理了明显与词义不符的专有名词/派生词误匹配（如 `hamlet` 与《哈姆雷特》、`moth` 与 `mother` 等）；其中 `hamlet` 词条使用项目自编例句 *He lives in a small hamlet near the river.*；
7. 人工替换了 19 条不适合学习场景的粗俗 / 成人向例句（如 `committee`、`tiny`、`mattress`、`shove` 等），统一改为项目自编的干净例句；
8. 为补齐各词库覆盖，使用 `data/examples/` 中已有的拼写页例句生成句子填空题（优先使用 `form` 字段匹配句中变形；IT 词库未扩充）；这些例句来源于 Tatoeba、qwerty-learner 及项目自编/AI 组句，详见 `data/examples/ATTRIBUTION.md`。

字段说明：

| 字段 | 含义 |
| --- | --- |
| `word` | 词库中的原形单词（用于错词本与词典信息） |
| `answer` | 句子中实际缺失的单词形式（可能是屈折变化，如 `explosives`） |
| `before` / `after` | 空格前后的句子片段 |
| `en` | 完整英文句子（用于朗读） |
| `zh` | 整句中文翻译 |
| `trans` | 原形单词的中文释义 |
| `usphone` / `ukphone` | 原形单词的音标 |
| `zh_hl` | 中文译句中对应词义的字符区间 `[start, end]`，用于高亮定位（基于词库释义、扩展词典释义与同义词表自动匹配，剩余未命中条目由 AI 模型辅助标注，全部 21,627 题均已覆盖） |
