# coding-agent

一個在終端機裡執行、可以讀取和修改檔案的 Claude coding agent，使用 TypeScript 撰寫。

參考文章：[How to build an agent in JavaScript](https://dev.to/cultureamp/how-to-build-an-agent-in-javascript-2n75)。與原文不同的是，這裡直接使用 Anthropic API（`@anthropic-ai/sdk`），而不是 Google Vertex。

## 需求

- Node.js 22 以上
- pnpm
- Anthropic API key（[在這裡取得](https://console.anthropic.com/settings/keys)）

## 開始使用

```bash
pnpm install
cp .env.example .env   # 填入 ANTHROPIC_API_KEY
pnpm agent             # 編譯後啟動
```

啟動後直接輸入訊息和 Claude 對話，按 `ctrl-c` 離開。

## 工具

| 工具 | 說明 |
|------|------|
| `read_file` | 讀取單一檔案的內容 |
| `list_files` | 列出目錄中的檔案，目錄名稱後面會加 `/` |
| `edit_file` | 把檔案中的 `old_str` 換成 `new_str`；`old_str` 為空字串時建立新檔案 |
| `read_folder` | 遞迴讀取整個資料夾的所有檔案，會略過 `node_modules`、`.git`、`dist` 等目錄 |

Claude 每次要呼叫工具前，都會先顯示請求內容並詢問是否繼續：

```
Tool request: read_file({"path":"src/index.ts"})
Claude: Continue? [yes]:
```

直接按 Enter 或輸入 `yes` 表示同意，輸入其他內容都視為拒絕。

## 運作方式

```
使用者輸入 → conversation
      ↓
runInference(conversation)   呼叫一次 Messages API
      ↓
回應加入 conversation
      ↓
有 tool_use？
  ├─ 有 → 詢問同意 → 執行工具 → 以 user 角色送回 tool_result → 再呼叫一次模型
  └─ 沒有 → 顯示文字，等待下一次輸入
```

對話紀錄只存在記憶體中，程式結束後就會消失。

## 專案結構

```
src/
├── index.ts            # 進入點：終端機輸入輸出、工具同意確認
└── agent/
    ├── agent.ts        # Agent 類別：對話迴圈、呼叫模型、執行工具
    ├── types.ts        # ToolDefinition 型別
    └── tools/
        ├── index.ts    # 註冊所有工具
        ├── readFile.ts
        ├── listFiles.ts
        ├── editFile.ts
        └── readFolder.ts
```

## 新增工具

1. 在 `src/agent/tools/` 新增檔案，匯出一個 `ToolDefinition`：

   ```ts
   export const myTool: ToolDefinition = {
     name: "my_tool",
     description: "告訴 Claude 這個工具做什麼、什麼時候該用",
     input_schema: { type: "object", properties: { /* ... */ }, required: [] },
     func: async (input) => "回傳給 Claude 的字串",
   };
   ```

2. 在 `src/agent/tools/index.ts` 把它加進 `tools` 陣列。

`func` 丟出的錯誤會自動轉成 `is_error: true` 的 `tool_result` 回給 Claude。

## 注意事項

- 工具沒有限制可存取的路徑，`../` 和絕對路徑都能讀寫，唯一的防線是每次執行前的同意確認。
- `read_folder` 不會略過 `.env`，讀取專案根目錄時可能把 API key 送給模型。
- `edit_file` 會替換所有符合 `old_str` 的地方，不只第一處。
