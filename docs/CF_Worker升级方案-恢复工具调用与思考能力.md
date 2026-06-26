# Worker.js 全面升级方案：恢复工具调用、深度思考与 JSON 输出三大核心能力

## 1. 问题根因深度分析

### 1.1 根本原因：上游 API 的简化接口设计

通过对上游 `unlimited.surf` 的 API 文档、前端源码以及 GitHub Issues 的交叉分析，确认了一个关键事实：

> **上游 `unlimited.surf` 的 `/api/chat` 端点是一个高度简化的"纯文本进、纯文本出"接口。**
> 它只接受 `{ message, model, effort }` 三个字段，不支持原生的 `tools`、`response_format`、`thinking` 等结构化参数。

这意味着：
- **上游本身就不是标准的 OpenAI/Anthropic API**，它只是一个"聊天网页"的后端。
- 模型的所有高级能力（工具调用、思维链、JSON Schema 约束）在到达上游之前就已经被当前的 [worker.js](file:///e:/MyTool/UnlimitedAI/transfer-api-main/src/worker.js) **剥离丢弃**了。
- 但这些模型**本身具备这些能力**——只是上游接口没有暴露对应参数通道，而 Worker 也没有做任何补偿。

### 1.2 当前 Worker 的三大缺陷链路

```mermaid
graph LR
    subgraph 请求方向
        A["客户端发送 tools/thinking/response_format"] --> B["Worker 的 buildPayload 丢弃这些字段"]
        B --> C["上游只收到纯文本 message"]
    end
    subgraph 响应方向
        D["模型在纯文本中输出 <think> 或工具调用意图"] --> E["Worker 的 streamEvents 全部当作 text_delta"]
        E --> F["客户端无法识别结构化事件"]
    end
```

| 能力 | 请求方向缺陷 | 响应方向缺陷 |
|:---|:---|:---|
| **工具调用** | `tools` 数组被 `JSON.stringify` 拍平为文本混入 prompt，模型不知道要用什么格式输出调用 | 模型即使输出了工具调用意图，也被当作普通文本 `text_delta` 推送，客户端不触发本地执行 |
| **深度思考** | `thinking` 配置参数被完全忽略，未向上游传递任何思考模式信号 | 模型输出的 `<think>...</think>` 被当作正文内容展示，客户端无法渲染折叠推理框 |
| **JSON 输出** | `response_format` 字段被完全丢弃，模型不知道需要输出纯 JSON | 模型可能用 Markdown 代码块包裹 JSON，客户端 JSON 解析器直接崩溃 |

---

## 2. 总体架构设计

### 2.1 设计思路："智能边缘协议桥" (Smart Edge Protocol Bridge)

核心理念是**在 Worker 边缘侧构建一个双向的协议翻译层**：
- **请求方向**：将客户端的结构化参数转化为"系统级提示词注入"，通过 prompt engineering 引导模型按预期格式输出。
- **响应方向**：构建一个流式文本状态机，实时解析上游返回的纯文本流，从中识别并提取 `<think>`、`<tool_call>` 等特殊标记，并将其翻译为 Anthropic/OpenAI 标准的结构化 SSE 事件。

```mermaid
graph TB
    Client["Claude Code / OpenAI SDK"]
    
    subgraph Worker["中转 Worker (升级后)"]
        direction TB
        ReqEnhancer["① 请求增强层<br/>注入 System Prompt<br/>+ 模型别名映射"]
        StreamFSM["② 流式状态机<br/>检测 think/tool_call 标记<br/>实时翻译为结构化事件"]
        JsonFilter["③ JSON 后处理<br/>剥离 Markdown 包裹"]
    end
    
    Upstream["unlimited.surf /api/chat"]
    
    Client -->|"tools + thinking + response_format"| ReqEnhancer
    ReqEnhancer -->|"message (含注入指令) + model + effort"| Upstream
    Upstream -->|"纯文本 SSE 流"| StreamFSM
    StreamFSM -->|"结构化 tool_use / thinking_delta / text_delta"| Client
    StreamFSM --> JsonFilter
    JsonFilter -->|"干净的 JSON"| Client
```

### 2.2 流式状态机 (Streaming FSM) 核心设计

这是整个方案中最关键、最复杂的部分。状态机需要在逐字符到达的流式环境中，实时检测和切换模式：

```mermaid
stateDiagram-v2
    [*] --> Normal: 流开始
    Normal --> ThinkBuffer: 检测到 "&lt;think&gt;" 前缀
    ThinkBuffer --> Thinking: 确认完整 "&lt;think&gt;" 标签
    ThinkBuffer --> Normal: 不匹配，回吐缓冲
    Thinking --> ThinkEndBuffer: 检测到 "&lt;/think&gt;" 前缀
    ThinkEndBuffer --> Normal: 确认完整 "&lt;/think&gt;"
    ThinkEndBuffer --> Thinking: 不匹配，回吐缓冲
    Normal --> ToolBuffer: 检测到 "&lt;tool_call&gt;" 前缀
    ToolBuffer --> ToolCapture: 确认完整 "&lt;tool_call&gt;"
    ToolBuffer --> Normal: 不匹配，回吐缓冲
    ToolCapture --> Normal: 遇到 "&lt;/tool_call&gt;"，解析并发送 tool_use 事件
    Normal --> [*]: 流结束
    Thinking --> [*]: 流结束
```

> [!IMPORTANT]
> **关键设计决策**：状态机必须使用"前缀缓冲 + 回吐"策略，而非简单的字符串匹配。
> 因为 SSE 流是逐块（chunk）到达的，一个 `<think>` 标签可能被切分到两个不同的 chunk 中（如 `<thi` 和 `nk>`）。
> 状态机在检测到潜在标签前缀时，必须暂存字符到缓冲区；如果后续字符不匹配，则将缓冲区内容作为普通文本回吐给客户端。

---

## 3. 详细修改方案

所有修改只涉及两个文件，且绝大部分改动集中在 `worker.js`：

---

### 3.1 模型别名映射 (Model Alias Mapping)

#### [MODIFY] [wrangler.toml](file:///e:/MyTool/UnlimitedAI/transfer-api-main/wrangler.toml)

在 `[vars]` 块下新增映射变量，实现 Claude Code 客户端模型名到上游真实模型的可配置映射：

```toml
[vars]
UPSTREAM_BASE_URL = "https://unlimited.surf"
DEFAULT_MODEL = "gateway-gpt-5-5"
DEFAULT_CLAUDE_MODEL = "claude-opus-4-7-20260101"

# === 模型别名映射 ===
# Claude Code 发送的模型名 → 上游 unlimited.surf 实际调用的模型
# 用户可自由修改右侧值来切换实际使用的模型
MAPPED_CLAUDE_OPUS = "gateway-claude-opus-4-7"
MAPPED_CLAUDE_SONNET = "gateway-gpt-5-5"
MAPPED_CLAUDE_HAIKU = "gateway-gemini-2.5-flash"
```

#### [MODIFY] [worker.js](file:///e:/MyTool/UnlimitedAI/transfer-api-main/src/worker.js) — `mapUpstreamModel` 函数

修改函数签名，新增 `env` 参数，并在所有常规映射之前优先检查别名：

```javascript
function mapUpstreamModel(model, env) {
  if (!model) return env.DEFAULT_MODEL || DEFAULT_OPENAI_MODEL;
  
  // 优先：检查用户自定义的别名映射
  const lowerModel = model.toLowerCase();
  if (env) {
    if (lowerModel.includes("opus") && env.MAPPED_CLAUDE_OPUS) return env.MAPPED_CLAUDE_OPUS;
    if (lowerModel.includes("sonnet") && env.MAPPED_CLAUDE_SONNET) return env.MAPPED_CLAUDE_SONNET;
    if (lowerModel.includes("haiku") && env.MAPPED_CLAUDE_HAIKU) return env.MAPPED_CLAUDE_HAIKU;
  }
  
  // 原有逻辑
  if (model.startsWith("gateway-")) return model;
  if (/^claude-/i.test(model)) return `gateway-${model.replace(/-\d{8}$/, "")}`;
  if (/^gpt-/i.test(model)) return `gateway-${model}`;
  if (/^gemini-/i.test(model)) return `gateway-google-${model.replace(/^gemini-/i, "")}`;
  return model;
}
```

同时更新所有 `mapUpstreamModel` 的调用处（约 6 处），从 `mapUpstreamModel(model)` 改为 `mapUpstreamModel(model, env)`。

---

### 3.2 请求增强层 — System Prompt 注入

#### [MODIFY] [worker.js](file:///e:/MyTool/UnlimitedAI/transfer-api-main/src/worker.js) — `buildUnlimitedPayload` 与 `buildAnthropicUnlimitedPayload`

在构建上游 payload 时，根据客户端请求中是否包含 `tools`、`thinking`、`response_format` 等字段，动态注入系统级约束提示词：

```javascript
function buildSystemInjection(body) {
  const parts = [];
  
  // 工具调用注入
  if (Array.isArray(body.tools) && body.tools.length > 0) {
    parts.push(`[SYSTEM] You have access to the following tools:
${JSON.stringify(body.tools, null, 2)}

CRITICAL RULES for tool calling:
1. When you need to use a tool, output EXACTLY in this XML format:
<tool_call>
{"name": "tool_name", "id": "call_xxx", "input": {...}}
</tool_call>
2. You may output multiple <tool_call> blocks if needed.
3. Do NOT wrap tool calls in markdown code blocks.
4. After all tool calls, do NOT output any other text.
5. If you do not need any tool, respond normally without any <tool_call> tags.`);
  }
  
  // JSON 输出约束注入
  if (body.response_format && body.response_format.type === "json_object") {
    parts.push(`[SYSTEM] You MUST respond with a valid JSON object. Output raw JSON only. Do NOT wrap it in markdown code blocks or add any other text.`);
  }
  
  return parts.length ? parts.join("\n\n") + "\n\n" : "";
}
```

在 `buildUnlimitedPayload` 和 `buildAnthropicUnlimitedPayload` 中调用：

```javascript
// 在构建 message 之后，将系统注入拼接到消息前部
const injection = buildSystemInjection(body);
payload.message = injection + payload.message;
```

---

### 3.3 流式状态机 — 响应解析与翻译

#### [MODIFY] [worker.js](file:///e:/MyTool/UnlimitedAI/transfer-api-main/src/worker.js) — 新增 `StreamStateMachine` 类

```javascript
class StreamStateMachine {
  constructor() {
    this.state = "normal";       // normal | think_prefix | thinking | think_end_prefix | tool_prefix | tool_capture
    this.buffer = "";            // 前缀匹配缓冲区
    this.toolBuffer = "";        // 工具调用内容缓冲区
    this.thinkBlockIndex = 0;    // 当前 thinking content block 的索引
    this.contentBlockIndex = 0;  // 当前文本 content block 的索引
    this.hasEmittedText = false;
  }

  // 处理一个 delta 文本块，返回要发送的事件数组
  process(deltaText) {
    const events = [];
    for (const char of deltaText) {
      const emitted = this._processChar(char);
      events.push(...emitted);
    }
    return events;
  }

  _processChar(char) {
    const THINK_OPEN = "<think>";
    const THINK_CLOSE = "</think>";
    const TOOL_OPEN = "<tool_call>";
    const TOOL_CLOSE = "</tool_call>";

    switch (this.state) {
      case "normal":
        return this._handleNormal(char, THINK_OPEN, TOOL_OPEN);
      case "think_prefix":
        return this._handlePrefixMatch(char, THINK_OPEN, "thinking", "normal");
      case "thinking":
        return this._handleThinking(char, THINK_CLOSE);
      case "think_end_prefix":
        return this._handlePrefixMatch(char, THINK_CLOSE, "normal", "thinking", true);
      case "tool_prefix":
        return this._handlePrefixMatch(char, TOOL_OPEN, "tool_capture", "normal");
      case "tool_capture":
        return this._handleToolCapture(char, TOOL_CLOSE);
      default:
        return [{ type: "text", text: char }];
    }
  }
  // ... (完整的状态转换逻辑实现)
}
```

#### 状态机返回的事件类型

| 事件类型 | 含义 | 翻译为 Anthropic 协议 | 翻译为 OpenAI 协议 |
|:---|:---|:---|:---|
| `{ type: "text", text }` | 普通文本 | `content_block_delta` + `text_delta` | `choices.delta.content` |
| `{ type: "thinking", text }` | 思维链文本 | `content_block_delta` + `thinking_delta` | `choices.delta.reasoning_content` |
| `{ type: "thinking_start" }` | 思维链开始 | `content_block_start` (type=thinking) | — |
| `{ type: "thinking_end" }` | 思维链结束 | `content_block_stop` | — |
| `{ type: "tool_call", name, id, input }` | 工具调用 | `content_block_start` + `content_block_delta` (type=tool_use) + `content_block_stop` | `choices.delta.tool_calls` |

---

### 3.4 Anthropic 流式适配器升级

#### [MODIFY] [worker.js](file:///e:/MyTool/UnlimitedAI/transfer-api-main/src/worker.js) — `streamAnthropicMessages`

将当前的简单 `text_delta` 直通改为接入状态机：

```javascript
function streamAnthropicMessages(upstream, meta) {
  const fsm = new StreamStateMachine();
  
  return streamUnlimitedEvents(upstream, {
    start(controller) {
      // message_start 事件（与之前相同）
      writeSseEvent(controller, "message_start", { ... });
      // 不再立即发送 content_block_start，由状态机按需发送
    },
    delta(controller, text) {
      const events = fsm.process(text);
      for (const evt of events) {
        switch (evt.type) {
          case "thinking_start":
            writeSseEvent(controller, "content_block_start", {
              type: "content_block_start",
              index: fsm.thinkBlockIndex,
              content_block: { type: "thinking", thinking: "" },
            });
            break;
          case "thinking":
            writeSseEvent(controller, "content_block_delta", {
              type: "content_block_delta",
              index: fsm.thinkBlockIndex,
              delta: { type: "thinking_delta", thinking: evt.text },
            });
            break;
          case "thinking_end":
            writeSseEvent(controller, "content_block_stop", {
              type: "content_block_stop",
              index: fsm.thinkBlockIndex,
            });
            break;
          case "text":
            // 惰性发送 text content_block_start（首次文本到达时）
            if (!fsm.hasEmittedText) {
              writeSseEvent(controller, "content_block_start", {
                type: "content_block_start",
                index: fsm.contentBlockIndex,
                content_block: { type: "text", text: "" },
              });
              fsm.hasEmittedText = true;
            }
            writeSseEvent(controller, "content_block_delta", {
              type: "content_block_delta",
              index: fsm.contentBlockIndex,
              delta: { type: "text_delta", text: evt.text },
            });
            break;
          case "tool_call":
            const toolIndex = fsm.contentBlockIndex + 1;
            writeSseEvent(controller, "content_block_start", {
              type: "content_block_start",
              index: toolIndex,
              content_block: {
                type: "tool_use",
                id: evt.id || `toolu_${randomId()}`,
                name: evt.name,
                input: {},
              },
            });
            writeSseEvent(controller, "content_block_delta", {
              type: "content_block_delta",
              index: toolIndex,
              delta: {
                type: "input_json_delta",
                partial_json: JSON.stringify(evt.input),
              },
            });
            writeSseEvent(controller, "content_block_stop", {
              type: "content_block_stop",
              index: toolIndex,
            });
            break;
        }
      }
    },
    finish(controller, reason) {
      // 关闭所有已打开的 content block
      if (fsm.hasEmittedText) {
        writeSseEvent(controller, "content_block_stop", {
          type: "content_block_stop",
          index: fsm.contentBlockIndex,
        });
      }
      // message_delta + message_stop（与之前类似，但 stop_reason 可能是 tool_use）
      const stopReason = fsm.hasToolCalls ? "tool_use" : anthropicStopReason(reason);
      writeSseEvent(controller, "message_delta", { ... });
      writeSseEvent(controller, "message_stop", { type: "message_stop" });
    },
  });
}
```

---

### 3.5 JSON 输出后处理

#### [MODIFY] [worker.js](file:///e:/MyTool/UnlimitedAI/transfer-api-main/src/worker.js) — 在状态机 `text` 事件输出前增加过滤

当检测到客户端请求了 JSON 格式输出时，状态机在输出 `text` 类型事件前，自动过滤掉流开头的 Markdown 代码块标记：

```javascript
// 在 buildPayload 阶段标记是否为 JSON 模式
const isJsonMode = body.response_format && body.response_format.type === "json_object";

// 在 delta handler 中，若为 JSON 模式，过滤前导标记
if (isJsonMode && !jsonStarted) {
  // 跳过前导空白、```json、```
  text = text.replace(/^[\s]*```(?:json)?[\s]*/m, "");
  if (text.includes("{") || text.includes("[")) {
    jsonStarted = true;
    text = text.substring(text.indexOf("{") >= 0 ? text.indexOf("{") : text.indexOf("["));
  } else {
    return; // 继续等待
  }
}
```

---

## 4. 安全注意事项

> [!CAUTION]
> GitHub Issue #1 报告了 `unlimited.surf` 上游存在**疑似恶意注入**行为，曾有用户在 Claude Code 中接入后被控制电脑写入异常文件。
> 
> 本方案实现的工具调用功能会使 Claude Code **在本地实际执行终端命令和文件操作**。若上游模型返回了恶意的工具调用指令（如 `rm -rf /` 或注入脚本），Claude Code 可能会在用户不知情的情况下执行。
>
> **强烈建议**：
> 1. 在 Claude Code 的 `permissions` 中**不要设置为** `"defaultMode": "auto"`，保持 `"default"` 以确保每次工具调用都需要用户手动确认。
> 2. 考虑在 Worker 的工具调用注入层增加一个"安全过滤器"，过滤掉明显危险的命令模式。

---

## 5. 修改范围汇总

| 文件 | 操作 | 修改内容 |
|:---|:---:|:---|
| [wrangler.toml](file:///e:/MyTool/UnlimitedAI/transfer-api-main/wrangler.toml) | MODIFY | 新增 3 个模型别名映射环境变量 |
| [worker.js](file:///e:/MyTool/UnlimitedAI/transfer-api-main/src/worker.js) | MODIFY | ① 新增 `StreamStateMachine` 类 (~120行)<br/>② 新增 `buildSystemInjection` 函数 (~30行)<br/>③ 修改 `mapUpstreamModel` 函数签名与逻辑<br/>④ 修改 `buildUnlimitedPayload` 和 `buildAnthropicUnlimitedPayload` 加入注入<br/>⑤ 重写 `streamAnthropicMessages` 和 `streamOpenAIChat` 接入状态机<br/>⑥ 更新所有 `mapUpstreamModel` 调用点传入 `env` |

---

## 6. Verification Plan

### Automated Tests

```bash
# 1. 本地启动 Worker
cd transfer-api-main && npm run dev

# 2. 测试模型别名映射 — 发送 opus 模型，验证上游收到的是配置中的映射模型
curl http://localhost:8787/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -H "x-api-key: unlimited-ai-key" \
  -d '{"model":"claude-opus-4-7-20260101","messages":[{"role":"user","content":"Say hello"}],"max_tokens":100}'

# 3. 测试 Thinking 解析 — 使用 DeepSeek R1 等推理模型
curl http://localhost:8787/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -H "x-api-key: unlimited-ai-key" \
  -d '{"model":"gateway-deepseek-r1","messages":[{"role":"user","content":"What is 15 * 37? Think step by step."}],"max_tokens":500,"stream":true}'

# 4. 测试工具调用 — 传入 tools 定义
curl http://localhost:8787/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -H "x-api-key: unlimited-ai-key" \
  -d '{"model":"gateway-gpt-5-5","messages":[{"role":"user","content":"What files are in the current directory?"}],"tools":[{"name":"bash","description":"Run a bash command","input_schema":{"type":"object","properties":{"command":{"type":"string"}},"required":["command"]}}],"max_tokens":500,"stream":true}'
```

### Manual Verification
1. 在 Claude Code 中配置 `ANTHROPIC_BASE_URL` 指向本地或已部署的 Worker。
2. 尝试执行需要工具调用的任务（如 `ls` 命令、文件读取），观察 Claude Code 是否成功触发本地工具。
3. 使用推理模型（如 DeepSeek R1），观察 Claude Code 是否正确渲染 Thinking 折叠框。
4. 请求 JSON 格式输出，观察返回是否为干净的 JSON（无 Markdown 包裹）。
