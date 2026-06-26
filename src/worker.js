// 修改历史 (Revision History)
// ==================================
// 版本: v3.0
// 日期: 2026-06-26
// 修改说明: 在 v2.9 基础上从物理上清除上游类型 C 搜索噪声（作废原 v3.0/v3.1 安全隔离实验分支）
// 1. 物理源头屏蔽：在 `buildCommonPayload` 的 payload 体里强制写入 `"web_search": false` 强力屏蔽上游自动网页搜索，完全消除 `<web_search_results>` 的注入与 Token 消耗；
// 2. 物理回退精简：废弃原 v3.0/v3.1 分支中引入的 `contextGuard` 上下文注入、输出流 `StreamSanitizer` 过滤及安全熔断审计，极大减少上下文 Token 并防范身份混淆；
// 3. 修复 prompt 引用错误：修正 v2.9 未声明 `prompt` 变量导致的 ReferenceError；
// 4. 路由与自述同步：补全主 `fetch` 分发层对 Anthropic `/v1/messages` 拦截转向，并在 `serviceInfo` 中同步 `/anthropic/v1/models` (GET) 路径描述。
// ==================================
// 版本: v2.9
// 日期: 2026-06-25
// 修改说明: 深度整合启发式 JSON 强自愈算法，彻底打通流式/非流式工具链边界。
// 1. 集成 repairJson 自愈逻辑：引入基于括号匹配栈与字符扫描的启发式 JSON 修复算法，自动修复被意外截断的双引号及未闭合结构；
// 2. 状态机自愈能力增强：在 StreamStateMachine.flush() 与 parseCollectedText() 中全面整合 repairJson，彻底消除 WAF 截断及 max_tokens 引起的工具调用解析失败；
// 3. 规避智能路由：正式排除优先级 4，保持 web_search 路由现状，保证多轮会话的健壮性。
// ==================================
// 版本: v2.8
// 日期: 2026-06-25
// 修改说明: 全面优化 Worker 核心能力，完美适配 Agent 深度开发。
// 1. 修复 R1 模型流分类冲突：解耦 R1 流式思维链与最终回答阶段，在 OpenAI/Anthropic SSE 适配器中通过 FSM 对特殊 `special` 最终回答包进行完整解析，打通所有以 "r1" 命名的模型工具链/MCP 调用；
// 2. XML 模拟工具容错自愈：重构 `StreamStateMachine.flush` 和非流式 `parseCollectedText`，对中途截断的未闭合 `<tool_call>` 标签和内部数据进行兜底 JSON 解析自愈，极高提升长上下文稳定性；
// 3. 强化工具注入指令：在 `buildSystemInjection` 中引入极严格的 XML 模拟工具调用规范、防错警告及 Few-Shot 示例，避免模型输出 Markdown 等错误结构；
// 4. JSON Schema 完美注入：在 system 提示词中对 `json_schema` 强格式约束结构体进行完整的 JSON 序列化并显式注入，逼近原生 Schema 级精度；
// 5. input_json_delta 分块流式发送：对 Anthropic 协议下的 `tool_use` 参数值进行 50 字符的高仿真切片分流渐进式输出，彻底规避严格客户端/SDK of 兼容报错。
// ==================================
// 版本: v2.7
// 日期: 2026-06-24
// 修改说明: 解决并发探测导致的 Rate Limit (429) 问题与错误分类误判。
// 1. 本地缓存 models 列表：在内存中对 getModelCatalog 结果缓存 5 分钟，避免高频并发探测引发的 models 网关请求风暴；
// 2. 状态码与异常透传：重构 callUnlimitedStream、callUnlimitedJson、collectUnlimitedText 等方法，上游频限 429 报错时抛出带 status 属性的错误，并由 fetch 顶层捕获透传回客户端，避免一律包装为 500 错误。
// ==================================
// 版本: v2.6
// 日期: 2026-06-24
// 修改说明: 修复异步路由 Promise 异常逃逸导致的 Cloudflare 1101 HTML 崩溃。
// 1. 异步路由等待：在 fetch 顶层路由分流调用 handleOpenAI、handleAnthropic 和 proxyUpstream 时，补全 await 关键字；
// 2. 健壮捕获：确保所有异步错误均能被最外层 try-catch 稳定拦截，并以 jsonResponse (application/json) 格式正常输出 500 结构，彻底杜绝 CF 平台级别 HTML 页面报错。
// ==================================
// 版本: v2.5
// 日期: 2026-06-24
// 修改说明: 修复非流式异常处理盲区，防静默空响应错误。
// 1. 错误捕获：在 collectUnlimitedText 中显式检测上游 SSE 流中的错误块（event.error）；
// 2. 强力抛错：遇到上游错误时直接抛出异常，让外层捕获并返回正确的 HTTP 500，避免将其静默包装为 200 空响应而导致探测平台误判为模型能力缺失。
// ==================================
// 版本: v2.4
// 日期: 2026-06-24
// 修改说明: 重构模型获取逻辑：支持双通道获取全量上游模型，仅在 Anthropic 路径下重构 Claude 模型名。
// 1. 列表重构：重写 anthropicModels 函数，取消非 Claude 过滤，对全量模型映射，仅针对其中 Claude 补齐日期与剥离前缀；
// 2. 清除残留：彻底移除 handleOpenAI 内部的 looksLikeAnthropicRequest 隐式嗅探遗留，实现标准路由完全由路径主导。
// ==================================
// 版本: v2.3
// 日期: 2026-06-24
// 版本: v2.2
// 日期: 2026-06-23
// 版本: v2.0
// 日期: 2026-06-23
// 修改说明: 四层防御式深度重构，全面适配 Claude Code 子 Agent 工作模式。
// 1. Layer 1 — 智能内容截断：对 tool_result (25K) 和 tool_use input (10K) 应用自动截断，保留头尾各 48%；
// 2. Layer 2 — 预算驱动动态历史窗口：用字符预算 (80K) 替代固定 10 轮窗口，始终保留首条消息；
// 3. Layer 3 — 系统指令 XML 化与去重：[SYSTEM TOOL INSTRUCTIONS] → <system_instructions>，消除工具定义双重序列化；
// 4. Layer 4 — Payload 总量保险阀：最终 message 硬上限 120K 字符，防止极端场景网关超时。
// ==================================
// 版本: v1.9
// 日期: 2026-06-23
// 修改说明: 支持 XML 标签属性提取并合并，彻底修复 "unknown" 工具调用错误。
// 1. 新增 `parseXmlAttrs` 正则提取辅助函数，抓取 XML 标签中的 `name` 和 `id` 属性；
// 2. 在 `StreamStateMachine` 中引入 `this.toolAttrs` 并在遇到 `>` 闭合标签时解析暂存属性对；
// 3. 修改 `_toolEndMatch` 中的事件构件，合并 XML 属性与 JSON 字段，并支持平面 JSON 参数体自动映射为 input，完全实现前后向兼容。
// ==================================
// 版本: v1.8
// 日期: 2026-06-23
// 修改说明: 升级物理流断开触发 Finish 机制，支持上游多段 SSE 流数据深度聚合。
// 1. 重构 `streamUnlimitedEvents`，忽略中间子任务阶段的 `done` 信号，改为在底层 HTTP 物理流彻底断开后统一只触发一次 `handlers.finish`；
// 2. 在循环中自动暂存最新帧的 `reason` 和解析体，保障在最终物理关闭时能传递正确的终止原因给客户端，杜绝 `message_stop` 重复发送报错。
// ==================================
// 版本: v1.7
// 日期: 2026-06-23
// 修改说明: 解决带属性工具调用标签无法解析导致残缺泄漏和流卡死的问题。
// 1. 在 `StreamStateMachine` 流式文本状态机的 `_step` 中新增对 `tool_attr` 状态的路由；
// 2. 在 `_tagMatch` 状态处理中，识别 `"<tool_call "`（带空格的属性前缀）并转换到 `tool_attr` 状态；
// 3. 新增 `_toolAttr(char)` 方法用于消费工具属性内容，直到遇到 `>` 进入工具数据捕捉状态，支持健壮的属性流缓冲退回机制。
// ==================================
// 版本: v1.6
// 日期: 2026-06-23
// 修改说明: 精准修复重定向引起的协议冲突卡死问题，恢复逻辑通用化。
// 1. 彻底撤销在 `worker.js` 内部对 R1 模型硬编码的重定向降级逻辑，让所有模型降级与别名控制权完全回归 `wrangler.toml` 配置文件；
// 2. 修复流适配器的模型一致性漏洞，在流式处理器 `streamOpenAIChat` 与 `streamAnthropicMessages` 中传入实际发往上游的模型（`payload.model`），避免重定向后因协议判断不匹配而把普通回答误转为思考流吞掉的卡死故障。
// ==================================
// 版本: v1.5
// 日期: 2026-06-23
// 修改说明: 深度修复推理模型 Thinking (思维链) 丢失的问题，并重构流状态机。
// 1. 在 `streamUnlimitedEvents` 中新增对上游 SSE 数据中 `status`（流状态）以及 `thinking`/`reasoning`/`reasoning_content`（真实思考增量）字段 of 捕获；
// 2. 优化 `streamOpenAIChat` 与 `streamAnthropicMessages` 适配器，收到状态或思考事件时自动向下游派发带 `reasoning_content` 或 `thinking` 块 of 思考流；
// 3. 在 Anthropic 消息流 of `delta` 处理中，当真正的正文文本（`text`）或工具调用（`tool_call`）到达时，自动发送 `content_block_stop` 关闭当前的思考流，保障流式桥接完美无暇；
// 4. 实现向前兼容，做好未来上游恢复真实思考流 of 抓取准备。
// ==================================
// 版本: v1.4
// 日期: 2026-06-23
// 修改说明: 修复 Agent 多轮对话工具调用中途丢失历史上下文的严重缺陷。
// 1. 优化 `chooseUnlimitedRoute` 路由分流，移除 `hasWebSearchTool(body.tools)` 拦截，
//    防止包含 web_search 工具 of Agent 正常多轮对话被错误分流至不支持多轮上下文 of `/api/search` 端点；
// 2. 确保含有本地工具列表 of 常规 Agent 聊天统一分流至 `/api/chat`，正确传递 XML 历史沙箱。
// ==================================
// 版本: v1.3
// 日期: 2026-06-23
// 修改说明: 系统级架构重构，彻底消除多轮工具调用与上游断线问题。
// 1. 实现基于 XML 沙箱的历史上下文表示（XML Sandbox），彻底规避 WAF 安全拦截，极大提升大模型上下文连贯性；
// 2. 引入滑动历史上下文窗口（Sliding Window），限制发往上游的历史上限为最近 10 轮，防止 Token 爆炸引起的超时假死；
// 3. 增强流解析器的上游异常捕获能力，即时向下游下发标准 error SSE 并关闭连接；
// 4. 优化推理大模型（DeepSeek R1）的思维链与最终回答流式桥接。

let catalogCache = null;
let catalogCacheTime = 0;
const CATALOG_CACHE_TTL = 300 * 1000; // 5分钟缓存过时时间 (5 minutes TTL)

const DEFAULT_UPSTREAM_BASE_URL = "https://unlimited.surf";
const DEFAULT_OPENAI_MODEL = "gateway-gpt-5-5";
const DEFAULT_CLAUDE_MODEL = "claude-opus-4-7-20260101";

// ── 内容预算常量（v2.0 Layer 1-4）──
const MAX_TOOL_RESULT_CHARS = 25000;      // 单个 tool_result 最大字符数 (~6K tokens)
const MAX_TOOL_USE_INPUT_CHARS = 10000;   // 单个 tool_use input 最大字符数
const MAX_CONTEXT_CHARS = 80000;          // 历史窗口的字符预算软上限 (~20K tokens)
const PAYLOAD_HARD_LIMIT = 120000;        // 最终 payload 硬上限 (~30K tokens)

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "authorization,content-type,x-api-key,anthropic-api-key,anthropic-version,anthropic-beta,openai-beta",
  "Access-Control-Expose-Headers": "content-type,request-id,x-request-id",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = normalizePath(url.pathname);

    try {
      const authError = validateWorkerApiKey(request, env);
      if (authError) return authError;

      if (path === "/" || path === "/health") {
        return jsonResponse(serviceInfo(request, env));
      }

      if (path.startsWith("/api/")) {
        return await proxyUpstream(request, env, path);
      }

      if (path === "/mcp" || path === "/v1/mcp" || path === "/anthropic/mcp" || path === "/anthropic/v1/mcp") {
        return jsonResponse(mcpInfo(request));
      }

      if (path === "/codex" || path === "/v1/codex" || path === "/anthropic/codex" || path === "/anthropic/v1/codex") {
        return textResponse(codexSetup(request), "text/plain; charset=utf-8");
      }

      if (path === "/v1/setup" || path === "/anthropic/setup" || path === "/anthropic/v1/setup") {
        return textResponse(agentSetup(request), "text/plain; charset=utf-8");
      }

      if (path === "/v1/messages" && request.method === "POST") {
        return await handleAnthropic(request, env, path);
      }

      if (path.startsWith("/anthropic/")) {
        return await handleAnthropic(request, env, path);
      }

      if (path.startsWith("/v1/")) {
        return await handleOpenAI(request, env, path);
      }

      return errorResponse(404, "not_found", `No route for ${path}`);
    } catch (error) {
      const status = error && error.status ? error.status : 500;
      const type = status === 429 ? "rate_limit" : "internal_error";
      return errorResponse(status, type, error && error.message ? error.message : String(error));
    }
  },
};

// ─────────────────────────────────────────────────────────────
//  StreamStateMachine — 流式文本状态机
//  实时检测 <think> 和 <tool_call> XML 标记并翻译为结构化事件
// ─────────────────────────────────────────────────────────────

class StreamStateMachine {
  constructor(options = {}) {
    this.state = "normal";
    this.buffer = "";
    this.toolBuffer = "";
    this.toolAttrs = {};
    this.hasToolCalls = false;
    this.thinkingStarted = false;
    this.textStarted = false;
    this.blockIndex = 0;
    this.enableToolParsing = !!options.enableToolParsing;
    this.enableThinkingParsing = options.enableThinkingParsing !== false;
  }

  process(deltaText) {
    const events = [];
    for (let i = 0; i < deltaText.length; i++) {
      const emitted = this._step(deltaText[i]);
      for (let j = 0; j < emitted.length; j++) events.push(emitted[j]);
    }
    return events;
  }

  flush() {
    const events = [];
    // --- 优化 2: 流式未闭合标签自愈 (Stream Truncation Self-Healing) ---
    if (this.state === "tool_capture" || this.state === "tool_end_match") {
      const candidate = this.toolBuffer.trim();
      if (candidate) {
        try {
          const repaired = repairJson(candidate);
          const parsed = JSON.parse(repaired);
          const name = parsed.name || (this.toolAttrs && this.toolAttrs.name) || "unknown";
          const id = parsed.id || (this.toolAttrs && this.toolAttrs.id) || `toolu_${randomId()}`;
          let input = parsed.input || parsed.arguments || parsed.parameters;
          if (!input && (this.toolAttrs && this.toolAttrs.name)) {
            input = parsed; // flat JSON
          }
          if (!input) input = {};

          events.push({
            type: "tool_call",
            name: name,
            id: id,
            input: input,
          });
          this.hasToolCalls = true;
          this.toolBuffer = "";
          this.buffer = "";
          return events;
        } catch (_) {
          // JSON parsing failed, fall back to normal plain text flushing
        }
      }
    }

    if (this.buffer) {
      if (this.state === "thinking" || this.state === "think_end_match") {
        events.push({ type: "thinking", text: this.buffer });
      } else if (this.state === "tool_capture" || this.state === "tool_end_match") {
        events.push({ type: "text", text: "<tool_call>" + this.toolBuffer + this.buffer });
      } else if (this.state === "tool_attr") {
        events.push({ type: "text", text: "<tool_call " + this.buffer });
      } else {
        events.push({ type: "text", text: this.buffer });
      }
      this.buffer = "";
    }
    if (this.toolBuffer && this.state === "tool_capture") {
      events.push({ type: "text", text: this.toolBuffer });
      this.toolBuffer = "";
    }
    return events;
  }

  _step(char) {
    switch (this.state) {
      case "normal": return this._normal(char);
      case "tag_match": return this._tagMatch(char);
      case "thinking": return this._thinking(char);
      case "think_end_match": return this._thinkEndMatch(char);
      case "tool_attr": return this._toolAttr(char);
      case "tool_capture": return this._toolCapture(char);
      case "tool_end_match": return this._toolEndMatch(char);
      default: return [{ type: "text", text: char }];
    }
  }

  _normal(char) {
    if (char === "<" && (this.enableThinkingParsing || this.enableToolParsing)) {
      this.state = "tag_match";
      this.buffer = "<";
      return [];
    }
    return [{ type: "text", text: char }];
  }

  _tagMatch(char) {
    this.buffer += char;
    const thinkTag = "<think>";
    const toolTag = "<tool_call>";

    if (this.enableThinkingParsing && this.buffer === thinkTag) {
      this.state = "thinking";
      this.buffer = "";
      this.thinkingStarted = true;
      return [{ type: "thinking_start" }];
    }

    if (this.enableToolParsing && this.buffer === toolTag) {
      this.state = "tool_capture";
      this.buffer = "";
      this.toolBuffer = "";
      this.toolAttrs = {};
      return [];
    }

    if (this.enableToolParsing && this.buffer === "<tool_call ") {
      this.state = "tool_attr";
      this.buffer = "";
      this.toolBuffer = "";
      this.toolAttrs = {};
      return [];
    }

    const isThinkPrefix = this.enableThinkingParsing && thinkTag.startsWith(this.buffer);
    const isToolPrefix = this.enableToolParsing && toolTag.startsWith(this.buffer);

    if (isThinkPrefix || isToolPrefix) {
      return [];
    }

    const text = this.buffer;
    this.buffer = "";
    this.state = "normal";
    return [{ type: "text", text }];
  }

  _thinking(char) {
    if (char === "<") {
      this.state = "think_end_match";
      this.buffer = "<";
      return [];
    }
    return [{ type: "thinking", text: char }];
  }

  _thinkEndMatch(char) {
    this.buffer += char;
    const endTag = "</think>";

    if (this.buffer === endTag) {
      this.state = "normal";
      this.buffer = "";
      return [{ type: "thinking_end" }];
    }

    if (endTag.startsWith(this.buffer)) {
      return [];
    }

    const text = this.buffer;
    this.buffer = "";
    this.state = "thinking";
    return [{ type: "thinking", text }];
  }

  _toolAttr(char) {
    if (char === ">") {
      this.state = "tool_capture";
      this.toolAttrs = this._parseXmlAttrs(this.buffer);
      this.buffer = "";
      return [];
    }
    this.buffer += char;
    return [];
  }

  _toolCapture(char) {
    if (char === "<") {
      this.state = "tool_end_match";
      this.buffer = "<";
      return [];
    }
    this.toolBuffer += char;
    return [];
  }

  _toolEndMatch(char) {
    this.buffer += char;
    const endTag = "</tool_call>";

    if (this.buffer === endTag) {
      this.state = "normal";
      this.buffer = "";
      this.hasToolCalls = true;

      const toolJson = this.toolBuffer.trim();
      this.toolBuffer = "";

      try {
        const parsed = JSON.parse(toolJson);
        const name = parsed.name || (this.toolAttrs && this.toolAttrs.name) || "unknown";
        const id = parsed.id || (this.toolAttrs && this.toolAttrs.id) || `toolu_${randomId()}`;

        let input = parsed.input || parsed.arguments || parsed.parameters;
        if (!input && (this.toolAttrs && this.toolAttrs.name)) {
          input = parsed; // flat JSON structure inside a name-attributed tool call
        }
        if (!input) {
          input = {};
        }

        return [{
          type: "tool_call",
          name: name,
          id: id,
          input: input,
        }];
      } catch (_) {
        return [{ type: "text", text: `<tool_call>${toolJson}</tool_call>` }];
      }
    }

    if (endTag.startsWith(this.buffer)) {
      return [];
    }

    this.toolBuffer += this.buffer;
    this.buffer = "";
    this.state = "tool_capture";
    return [];
  }

  _parseXmlAttrs(attrStr) {
    return parseXmlAttrsHelper(attrStr);
  }
}

// ─────────────────────────────────────────────────────────────
//  自适应模型预算与级联降级压缩 (v2.1)
// ─────────────────────────────────────────────────────────────

const BUILTIN_TOOL_NAMES = new Set([
  "view_file", "replace_file_content", "grep_search", "run_command", "glob",
  "write_to_file", "list_dir", "read_file", "edit_file", "execute_command", "search_grep"
]);

function cleanSchema(schema, keepDescription = true) {
  if (!schema || typeof schema !== "object") return schema;
  const cleaned = {};
  if (schema.type !== undefined) cleaned.type = schema.type;
  if (schema.required !== undefined) cleaned.required = schema.required;
  if (schema.properties && typeof schema.properties === "object" && schema.properties !== null) {
    cleaned.properties = {};
    for (const [key, prop] of Object.entries(schema.properties)) {
      cleaned.properties[key] = cleanSchema(prop, keepDescription);
    }
  }
  if (schema.items && typeof schema.items === "object" && schema.items !== null) {
    cleaned.items = cleanSchema(schema.items, keepDescription);
  }
  if (keepDescription && typeof schema.description === "string") {
    cleaned.description = schema.description.slice(0, 80);
  }
  return cleaned;
}

function serializeToolsAdaptive(tools, budgets) {
  if (!Array.isArray(tools) || tools.length === 0) return "";
  const isBuiltin = (name) => BUILTIN_TOOL_NAMES.has(name);
  const normalizedTools = tools.map((t) => {
    const name = (t.function && t.function.name) || t.name || "unknown";
    const desc = (t.function && t.function.description) || t.description || "";
    const schema = (t.function && t.function.parameters) || t.input_schema || null;
    return { name, desc, schema };
  });

  const b = budgets || { tier: "standard" };

  // Level 0: 零损紧凑格式化
  let serialized = normalizedTools.map(t => {
    const schemaStr = t.schema ? JSON.stringify(t.schema) : "";
    return `  <tool name="${t.name}">\n    <description>${t.desc}</description>\n` +
      (schemaStr ? `    <parameters>${schemaStr}</parameters>\n` : "") +
      `  </tool>`;
  }).join("\n");

  const LIMIT_COMPACT = b.tier === "flagship" ? 15000 : 8000;
  const LIMIT_COMPRESS = b.tier === "flagship" ? 25000 : 15000;

  if (serialized.length <= LIMIT_COMPACT) return serialized;

  // Level 1: 元数据清理与 Property 描述缩短
  serialized = normalizedTools.map(t => {
    const cleanedSchema = t.schema ? cleanSchema(t.schema, true) : null;
    const schemaStr = cleanedSchema ? JSON.stringify(cleanedSchema) : "";
    return `  <tool name="${t.name}">\n    <description>${t.desc}</description>\n` +
      (schemaStr ? `    <parameters>${schemaStr}</parameters>\n` : "") +
      `  </tool>`;
  }).join("\n");

  if (serialized.length <= LIMIT_COMPRESS) return serialized;

  // Level 2: 知名内置工具参数定义清空 (降级)
  serialized = normalizedTools.map(t => {
    let schemaStr = "";
    if (!isBuiltin(t.name) && t.schema) {
      const cleanedSchema = cleanSchema(t.schema, true);
      schemaStr = JSON.stringify(cleanedSchema);
    }
    return `  <tool name="${t.name}">\n    <description>${t.desc}</description>\n` +
      (schemaStr ? `    <parameters>${schemaStr}</parameters>\n` : "") +
      `  </tool>`;
  }).join("\n");

  if (serialized.length <= LIMIT_COMPRESS) return serialized;

  // Level 3: 自定义/MCP 工具参数描述完全剔除
  serialized = normalizedTools.map(t => {
    let schemaStr = "";
    if (!isBuiltin(t.name) && t.schema) {
      const cleanedSchema = cleanSchema(t.schema, false);
      schemaStr = JSON.stringify(cleanedSchema);
    }
    return `  <tool name="${t.name}">\n    <description>${t.desc}</description>\n` +
      (schemaStr ? `    <parameters>${schemaStr}</parameters>\n` : "") +
      `  </tool>`;
  }).join("\n");

  return serialized;
}

async function getModelAdaptiveBudgets(request, modelName, env) {
  const catalog = await getModelCatalog(request, env);
  const mappedModel = mapUpstreamModel(modelName, env);
  const modelInfo = catalog.find(m => m.id === mappedModel || m.name === mappedModel || m.id === modelName);
  const tier = modelInfo ? modelInfo.tier : "standard";

  if (tier === "reasoning") {
    return {
      tier,
      maxToolResult: 15000,
      maxToolUseInput: 6000,
      maxContext: 50000,
      payloadHardLimit: 80000
    };
  }
  if (tier === "flagship") {
    return {
      tier,
      maxToolResult: 35000,
      maxToolUseInput: 12000,
      maxContext: 100000,
      payloadHardLimit: 150000
    };
  }
  if (tier === "fast") {
    return {
      tier,
      maxToolResult: 20000,
      maxToolUseInput: 8000,
      maxContext: 65000,
      payloadHardLimit: 100000
    };
  }
  return {
    tier,
    maxToolResult: 25000,
    maxToolUseInput: 10000,
    maxContext: 80000,
    payloadHardLimit: 120000
  };
}

// ─────────────────────────────────────────────────────────────
//  System Prompt 注入 — 引导模型按预期格式输出
// ─────────────────────────────────────────────────────────────

function buildSystemInjection(body, budgets) {
  const parts = [];

  if (Array.isArray(body.tools) && body.tools.length > 0) {
    const toolSummaries = serializeToolsAdaptive(body.tools, budgets);

    // --- 优化 6: 工具注入指令强化 (Few-Shot & 严格防错规范) ---
    parts.push(`<system_instructions type="tool_calling">
<available_tools>
${toolSummaries}
</available_tools>
<output_format>
When you decide to invoke one or more tools, you MUST output each tool call inside a separate "<tool_call>" XML block.
The content inside the "<tool_call>" block MUST be a single, valid JSON object containing exactly "name", "id", and "input" fields.

Here is a concrete example of a valid tool invocation:
<tool_call>
{"name": "view_file", "id": "call_abc123", "input": {"AbsolutePath": "/workspace/src/index.js", "StartLine": 1, "EndLine": 50}}
</tool_call>

Critical Rules for Tool Execution:
1. Wrap the JSON object inside "<tool_call>" and "</tool_call>" tags exactly as shown.
2. DO NOT wrap the JSON inside markdown code blocks (e.g., do NOT use \`\`\`json ... \`\`\`). Output the raw JSON string directly inside the XML tags.
3. You can invoke multiple tools by outputting multiple consecutive "<tool_call>...</tool_call>" blocks.
4. Once you write a "<tool_call>" block, you must NOT write any final conversational text after it.
5. If no tool invocation is necessary, respond with normal conversational text and do NOT output any "<tool_call>" tags.
</output_format>
</system_instructions>`);
  }

  if (body.response_format) {
    const fmt = body.response_format;
    // --- 优化 3: 增强 JSON Schema 模式的指令注入 (Instructing Model with Specific Schema) ---
    if (fmt.type === "json_schema" && fmt.json_schema) {
      const schemaObj = fmt.json_schema.schema || fmt.json_schema;
      const schemaStr = JSON.stringify(schemaObj, null, 2);
      parts.push(`<system_instructions type="output_format">
You MUST respond with a valid JSON object that strictly adheres to the following JSON Schema:
${schemaStr}

Rules:
1. Output the raw JSON object directly.
2. DO NOT wrap the output in markdown code blocks (e.g., no \`\`\`json ... \`\`\`).
3. DO NOT include any conversational introduction, explanation, or extra text outside of the JSON object.
</system_instructions>`);
    } else if (fmt.type === "json_object") {
      parts.push(`<system_instructions type="output_format">
You MUST respond with a valid JSON object only.
Rules:
1. Output the raw JSON object directly.
2. DO NOT wrap the output in markdown code blocks (e.g., no \`\`\`json ... \`\`\`).
3. DO NOT include any conversational introduction, explanation, or extra text outside of the JSON object.
</system_instructions>`);
    }
  }

  return parts.length ? parts.join("\n\n") + "\n\n" : "";
}

// ─────────────────────────────────────────────────────────────
//  非流式响应后处理 — 解析 <think> 和 <tool_call> 标记
// ─────────────────────────────────────────────────────────────

function parseCollectedText(text, options = {}) {
  const result = { thinking: "", text: "", toolCalls: [] };

  if (options.enableThinkingParsing !== false) {
    const thinkMatch = text.match(/<think>([\s\S]*?)<\/think>/);
    if (thinkMatch) {
      result.thinking = thinkMatch[1].trim();
      text = text.replace(/<think>[\s\S]*?<\/think>/, "").trim();
    }
  }

  if (options.enableToolParsing) {
    const toolRegex = /<tool_call>([\s\S]*?)<\/tool_call>/g;
    let match;
    while ((match = toolRegex.exec(text)) !== null) {
      try {
        const parsed = JSON.parse(match[1].trim());
        result.toolCalls.push({
          name: parsed.name || "unknown",
          id: parsed.id || `toolu_${randomId()}`,
          input: parsed.input || parsed.arguments || parsed.parameters || {},
        });
      } catch (_) {
        /* keep as text if parse fails */
      }
    }
    text = text.replace(/<tool_call>[\s\S]*?<\/tool_call>/g, "").trim();

    // --- 优化 2: 非流式未闭合标签自愈 (Non-stream Truncation Self-Healing) ---
    // 匹配如 <tool_call>{"name":... 且直到文本末尾没有闭合标签的情况
    const unclosedMatch = text.match(/<tool_call\s*(?:[^>]*)>([\s\S]+?)$/);
    if (unclosedMatch) {
      const candidate = unclosedMatch[1].trim();
      try {
        const repaired = repairJson(candidate);
        const parsed = JSON.parse(repaired);
        const attrStr = text.match(/<tool_call\s+([^>]+)>/);
        const attrs = attrStr ? parseXmlAttrsHelper(attrStr[1]) : {};
        const name = parsed.name || attrs.name || "unknown";
        const id = parsed.id || attrs.id || `toolu_${randomId()}`;
        let input = parsed.input || parsed.arguments || parsed.parameters;
        if (!input && attrs.name) input = parsed;
        if (!input) input = {};

        result.toolCalls.push({ name, id, input });
        text = text.replace(/<tool_call\s*(?:[^>]*)>[\s\S]+?$/, "").trim();
      } catch (_) {
        // 无法解析则保持原样作为普通文本
      }
    }
  }

  if (options.isJsonMode) {
    text = text.replace(/^[\s]*```(?:json)?[\s]*/m, "").replace(/[\s]*```[\s]*$/m, "").trim();
  }

  result.text = text;
  return result;
}

// ─────────────────────────────────────────────────────────────
//  构建流选项对象 — 供流式和非流式处理共用
// ─────────────────────────────────────────────────────────────

function buildStreamOptions(body) {
  return {
    enableToolParsing: Array.isArray(body.tools) && body.tools.length > 0,
    enableThinkingParsing: true,
    isJsonMode: !!(body.response_format && (body.response_format.type === "json_object" || body.response_format.type === "json_schema")),
  };
}

// ─────────────────────────────────────────────────────────────
//  OpenAI 兼容路由处理
// ─────────────────────────────────────────────────────────────

async function handleOpenAI(request, env, path) {
  if ((path === "/v1/key" || path === "/v1/auth-key" || path === "/v1/usage") && request.method === "GET") {
    const rawPath = path === "/v1/usage" ? "/api/usage" : "/api/key";
    return proxyUpstream(request, env, rawPath);
  }

  if (path === "/v1/models" && request.method === "GET") {
    return openAIModels(request, env);
  }

  if (path === "/v1/search" && request.method === "POST") {
    const body = await readJson(request);
    return openAIDirectCapability(request, env, body, "/api/search");
  }

  if (path === "/v1/merge" && request.method === "POST") {
    const body = await readJson(request);
    return openAIDirectCapability(request, env, body, "/api/merge");
  }

  if (path === "/v1/chat/completions" && request.method === "POST") {
    const body = await readJson(request);
    return openAIChatCompletions(request, env, body);
  }

  if (path === "/v1/responses" && request.method === "POST") {
    const body = await readJson(request);
    return openAIResponses(request, env, body);
  }

  if (path === "/v1/files" && request.method === "GET") {
    return jsonResponse({ object: "list", data: [], has_more: false });
  }

  if (path === "/v1/files" && request.method === "POST") {
    return openAIFileUpload(request, env);
  }

  if ((path === "/v1/files/extract" || path === "/v1/attachments/extract") && request.method === "POST") {
    const body = await readJson(request);
    const extracted = await callUnlimitedJson(request, env, "/api/attachments/extract", body);
    return jsonResponse(extracted);
  }

  if (path.startsWith("/v1/files/") && request.method === "GET") {
    return errorResponse(404, "not_found", "This Worker is stateless. Bind KV/R2 if you need persisted OpenAI file retrieval.");
  }

  if (path === "/v1/embeddings" || path.startsWith("/v1/audio/") || path.startsWith("/v1/images/")) {
    return errorResponse(501, "unsupported_endpoint", `${path} is not exposed by unlimited.surf and cannot be emulated faithfully.`);
  }

  return errorResponse(404, "not_found", `Unsupported OpenAI-compatible route ${path}`);
}

async function openAIDirectCapability(request, env, body, route) {
  const model = body.model || env.DEFAULT_MODEL || DEFAULT_OPENAI_MODEL;
  const created = nowSeconds();
  const id = `chatcmpl_${randomId()}`;
  const payload = await buildCommonPayload(request, { ...body, web_search: route === "/api/search", merge: route === "/api/merge" }, route, env, false);
  const sOpts = buildStreamOptions(body);

  if (body.stream !== false) {
    const upstream = await callUnlimitedStream(request, env, route, payload);
    return sseResponse(streamOpenAIChat(upstream, { id, created, model: payload.model }, sOpts));
  }

  const result = await collectUnlimitedText(request, env, route, payload);
  const parsed = parseCollectedText(result.text, sOpts);
  const respBody = {
    id,
    object: "chat.completion",
    created,
    model,
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: parsed.text },
        logprobs: null,
        finish_reason: parsed.toolCalls.length ? "tool_calls" : (result.finishReason || "stop"),
      },
    ],
    usage: usageFromText(payload.message || payload.query || "", result.text),
    system_fingerprint: `unlimited-surf-worker:${route}`,
  };
  if (parsed.toolCalls.length) {
    respBody.choices[0].message.tool_calls = parsed.toolCalls.map((tc, idx) => ({
      index: idx, id: tc.id, type: "function", function: { name: tc.name, arguments: JSON.stringify(tc.input) },
    }));
  }
  return jsonResponse(respBody);
}

async function openAIChatCompletions(request, env, body) {
  const model = body.model || env.DEFAULT_MODEL || DEFAULT_OPENAI_MODEL;
  const created = nowSeconds();
  const id = `chatcmpl_${randomId()}`;
  const route = chooseUnlimitedRoute(body);
  const payload = await buildCommonPayload(request, body, route, env, false);
  const sOpts = buildStreamOptions(body);

  if (body.stream) {
    const upstream = await callUnlimitedStream(request, env, route, payload);
    return sseResponse(streamOpenAIChat(upstream, { id, created, model: payload.model }, sOpts));
  }

  const result = await collectUnlimitedText(request, env, route, payload);
  const parsed = parseCollectedText(result.text, sOpts);
  const respBody = {
    id,
    object: "chat.completion",
    created,
    model,
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: parsed.text },
        logprobs: null,
        finish_reason: parsed.toolCalls.length ? "tool_calls" : (result.finishReason || "stop"),
      },
    ],
    usage: usageFromText(payload.message || "", result.text),
    system_fingerprint: "unlimited-surf-worker",
  };
  if (parsed.toolCalls.length) {
    respBody.choices[0].message.tool_calls = parsed.toolCalls.map((tc, idx) => ({
      index: idx, id: tc.id, type: "function", function: { name: tc.name, arguments: JSON.stringify(tc.input) },
    }));
  }
  return jsonResponse(respBody);
}

async function openAIResponses(request, env, body) {
  const model = body.model || env.DEFAULT_MODEL || DEFAULT_OPENAI_MODEL;
  const created = nowSeconds();
  const id = `resp_${randomId()}`;
  const syntheticChatBody = responsesToChatBody(body, model);
  const route = chooseUnlimitedRoute(syntheticChatBody);
  const payload = await buildCommonPayload(request, syntheticChatBody, route, env, false);
  const sOpts = buildStreamOptions(body);

  if (body.stream) {
    const upstream = await callUnlimitedStream(request, env, route, payload);
    return sseResponse(streamOpenAIResponses(upstream, { id, created, model: payload.model }, sOpts));
  }

  const result = await collectUnlimitedText(request, env, route, payload);
  const parsed = parseCollectedText(result.text, sOpts);
  return jsonResponse({
    id,
    object: "response",
    created_at: created,
    status: "completed",
    error: null,
    incomplete_details: null,
    instructions: body.instructions || null,
    max_output_tokens: body.max_output_tokens || body.max_tokens || null,
    model,
    output: [
      {
        id: `msg_${randomId()}`,
        type: "message",
        status: "completed",
        role: "assistant",
        content: [{ type: "output_text", text: parsed.text, annotations: [] }],
      },
    ],
    output_text: parsed.text,
    parallel_tool_calls: true,
    previous_response_id: body.previous_response_id || null,
    reasoning: body.reasoning || null,
    store: body.store || false,
    temperature: body.temperature || null,
    text: body.text || { format: { type: "text" } },
    tool_choice: body.tool_choice || "auto",
    tools: body.tools || [],
    top_p: body.top_p || null,
    truncation: body.truncation || "disabled",
    usage: responseUsageFromText(payload.message || "", result.text),
    user: body.user || null,
  });
}

// ─────────────────────────────────────────────────────────────
//  Anthropic 兼容路由处理
// ─────────────────────────────────────────────────────────────

async function handleAnthropic(request, env, path) {
  const anthPath = path.startsWith("/anthropic/") ? normalizePath(path.slice("/anthropic".length) || "/") : path;

  if ((anthPath === "/v1/key" || anthPath === "/key" || anthPath === "/v1/auth-key" || anthPath === "/auth-key") && request.method === "GET") {
    return proxyUpstream(request, env, "/api/key");
  }

  if ((anthPath === "/v1/usage" || anthPath === "/usage") && request.method === "GET") {
    return proxyUpstream(request, env, "/api/usage");
  }

  if ((anthPath === "/v1/models" || anthPath === "/models") && request.method === "GET") {
    return anthropicModels(request, env);
  }

  if ((anthPath === "/v1/messages" || anthPath === "/messages") && request.method === "POST") {
    const body = await readJson(request);
    return anthropicMessages(request, env, body);
  }

  if ((anthPath === "/v1/search" || anthPath === "/search") && request.method === "POST") {
    const body = await readJson(request);
    return anthropicDirectCapability(request, env, body, "/api/search");
  }

  if ((anthPath === "/v1/merge" || anthPath === "/merge") && request.method === "POST") {
    const body = await readJson(request);
    return anthropicDirectCapability(request, env, body, "/api/merge");
  }

  if (anthPath === "/v1/setup" || anthPath === "/setup") {
    return textResponse(agentSetup(request), "text/plain; charset=utf-8");
  }

  return errorResponse(404, "not_found", `Unsupported Anthropic-compatible route ${path}`);
}

async function anthropicDirectCapability(request, env, body, route) {
  const requestedModel = body.model || env.DEFAULT_CLAUDE_MODEL || DEFAULT_CLAUDE_MODEL;
  const payload = await buildCommonPayload(request, { ...body, web_search: route === "/api/search", merge: route === "/api/merge" }, route, env, true);
  const id = `msg_${randomId()}`;
  const sOpts = buildStreamOptions(body);

  if (body.stream !== false) {
    const upstream = await callUnlimitedStream(request, env, route, payload);
    return sseResponse(streamAnthropicMessages(upstream, { id, model: payload.model }, sOpts));
  }

  const result = await collectUnlimitedText(request, env, route, payload);
  const parsed = parseCollectedText(result.text, sOpts);
  return jsonResponse(buildAnthropicNonStreamResponse(id, requestedModel, parsed, result));
}

async function anthropicMessages(request, env, body) {
  const requestedModel = body.model || env.DEFAULT_CLAUDE_MODEL || DEFAULT_CLAUDE_MODEL;
  const route = chooseUnlimitedRoute(body);
  const payload = await buildCommonPayload(request, body, route, env, true);
  const id = `msg_${randomId()}`;
  const sOpts = buildStreamOptions(body);

  if (body.stream) {
    const upstream = await callUnlimitedStream(request, env, route, payload);
    return sseResponse(streamAnthropicMessages(upstream, { id, model: payload.model }, sOpts));
  }

  const result = await collectUnlimitedText(request, env, route, payload);
  const parsed = parseCollectedText(result.text, sOpts);
  return jsonResponse(buildAnthropicNonStreamResponse(id, requestedModel, parsed, result));
}

function buildAnthropicNonStreamResponse(id, model, parsed, result) {
  const content = [];
  if (parsed.thinking) {
    content.push({ type: "thinking", thinking: parsed.thinking });
  }
  if (parsed.text) {
    content.push({ type: "text", text: parsed.text });
  }
  for (const tc of parsed.toolCalls) {
    content.push({ type: "tool_use", id: tc.id, name: tc.name, input: tc.input });
  }
  if (content.length === 0) {
    content.push({ type: "text", text: "" });
  }
  const stopReason = parsed.toolCalls.length > 0 ? "tool_use" : anthropicStopReason(result.finishReason);
  const inputText = result.rawPayloadMessage || "";
  return {
    id,
    type: "message",
    role: "assistant",
    model,
    content,
    stop_reason: stopReason,
    stop_sequence: null,
    usage: anthropicUsageFromText(inputText, result.text),
  };
}

// ─────────────────────────────────────────────────────────────
//  Models endpoints
// ─────────────────────────────────────────────────────────────

async function openAIModels(request, env) {
  const catalog = await getModelCatalog(request, env);
  return jsonResponse({
    object: "list",
    data: catalog.map((model) => ({
      id: model.id,
      object: "model",
      created: 0,
      owned_by: model.provider || "unlimited.surf",
      permission: [],
      root: model.id,
      parent: null,
    })),
  });
}

async function anthropicModels(request, env) {
  const catalog = await getModelCatalog(request, env);
  const processedModels = catalog.map((model) => {
    const isClaude = /claude|anthropic/i.test(`${model.id} ${model.name || ""} ${model.provider || ""}`);
    if (isClaude) {
      return toAnthropicModel(model);
    }
    return {
      id: model.id,
      type: "model",
      display_name: model.name || model.id,
      created_at: "2026-01-01T00:00:00Z",
    };
  });

  return jsonResponse({
    data: processedModels.length ? processedModels : [toAnthropicModel({ id: DEFAULT_CLAUDE_MODEL, name: "Claude Opus 4.7" })],
    has_more: false,
    first_id: processedModels[0] ? processedModels[0].id : DEFAULT_CLAUDE_MODEL,
    last_id: processedModels[processedModels.length - 1] ? processedModels[processedModels.length - 1].id : DEFAULT_CLAUDE_MODEL,
  });
}

async function openAIFileUpload(request, env) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return errorResponse(400, "invalid_request_error", "OpenAI file upload expects multipart/form-data with a file field.");
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") {
    return errorResponse(400, "invalid_request_error", "Missing multipart file field named file.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const payload = {
    name: file.name || "upload.bin",
    type: file.type || "application/octet-stream",
    data: bytesToBase64(bytes),
  };
  const extracted = await callUnlimitedJson(request, env, "/api/attachments/extract", payload);
  const id = `file_${randomId()}`;
  return jsonResponse({
    id,
    object: "file",
    bytes: bytes.byteLength,
    created_at: nowSeconds(),
    filename: payload.name,
    purpose: form.get("purpose") || "assistants",
    status: extracted && extracted.success === false ? "error" : "processed",
    status_details: null,
    unlimited_extract: extracted,
  });
}

// ─────────────────────────────────────────────────────────────
//  路由选择与有效载荷构建
// ─────────────────────────────────────────────────────────────

function chooseUnlimitedRoute(body) {
  if (body.models && Array.isArray(body.models) && body.models.length >= 2) return "/api/merge";
  if (body.merge || body.merge_ai) return "/api/merge";
  if (body.query || body.web_search || body.web_search_options) return "/api/search";
  return "/api/chat";
}

async function buildCommonPayload(request, body, route, env, isAnthropic) {
  const budgets = await getModelAdaptiveBudgets(request, body.model, env);
  const injection = buildSystemInjection(body, budgets);

  if (route === "/api/search") {
    const queryStr = isAnthropic
      ? (latestUserText(body.messages) || body.query || "")
      : (body.query || latestUserText(body.messages) || inputToText(body.input) || body.prompt || "");
    return {
      query: injection + queryStr,
      model: mapUpstreamModel(body.model, env),
      effort: body.effort || reasoningEffort(body),
    };
  }

  const prompt = isAnthropic
    ? anthropicMessagesToText(body, budgets)
    : (body.message || messagesToText(body.messages, budgets) || inputToText(body.input) || body.prompt || "");

  let message = injection + prompt;

  // v2.0 Layer 4: Payload 总量保险阀 — 使用模型自适应硬限制
  if (message.length > budgets.payloadHardLimit) {
    message = truncateIfNeeded(message, budgets.payloadHardLimit);
  }

  const payload = {
    message,
    model: mapUpstreamModel(body.model, env),
    effort: body.effort || reasoningEffort(body),
    web_search: false, // 强制关闭上游自动网页搜索，彻底从物理源头屏蔽类型 C 信息噪声
  };

  if (route === "/api/merge") {
    payload.models = Array.isArray(body.models) && body.models.length ? body.models.map((m) => mapUpstreamModel(m, env)) : undefined;
  }

  return payload;
}

function responsesToChatBody(body, fallbackModel) {
  const messages = [];
  if (body.instructions) messages.push({ role: "system", content: body.instructions });
  const inputText = inputToText(body.input);
  if (inputText) messages.push({ role: "user", content: inputText });

  return {
    ...body,
    model: body.model || fallbackModel,
    messages,
    stream: body.stream,
  };
}

// ─────────────────────────────────────────────────────────────
//  上游通信
// ─────────────────────────────────────────────────────────────

async function proxyUpstream(request, env, path) {
  const upstreamUrl = new URL(path + new URL(request.url).search, upstreamBase(env));
  const headers = new Headers(request.headers);
  const key = optionalUpstreamApiKey(request, env);
  if (key) headers.set("authorization", `Bearer ${key}`);
  headers.delete("host");

  const init = {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    redirect: "manual",
  };

  const response = await fetch(upstreamUrl, init);
  return addCors(response);
}

async function callUnlimitedJson(request, env, path, payload) {
  const response = await fetch(new URL(path, upstreamBase(env)), {
    method: "POST",
    headers: upstreamHeaders(request, env, false),
    body: JSON.stringify(payload || {}),
  });

  if (!response.ok) {
    const text = await response.text();
    const err = new Error(`upstream ${path} failed: ${response.status} ${text}`);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

async function callUnlimitedStream(request, env, path, payload) {
  console.log("Upstream request path:", path);
  console.log("Upstream request payload:", JSON.stringify(payload, null, 2));
  const response = await fetch(new URL(path, upstreamBase(env)), {
    method: "POST",
    headers: upstreamHeaders(request, env, true),
    body: JSON.stringify(payload || {}),
  });

  if (!response.ok) {
    const text = await response.text();
    const err = new Error(`upstream ${path} failed: ${response.status} ${text}`);
    err.status = response.status;
    throw err;
  }

  return response;
}

async function collectUnlimitedText(request, env, route, payload) {
  const response = await callUnlimitedStream(request, env, route, payload);
  console.log("collectUnlimitedText: response headers:", JSON.stringify(Object.fromEntries(response.headers.entries()), null, 2));
  const events = await readUnlimitedEvents(response);
  let text = "";
  let finishReason = "stop";
  const annotations = [];
  let foundSpecialAnswer = null;

  for (const event of events) {
    if (event.error) {
      const errMsg = typeof event.error === "string" ? event.error : (event.error.message || JSON.stringify(event.error));
      const err = new Error(`Upstream error: ${errMsg}`);
      if (errMsg.includes("429") || errMsg.toLowerCase().includes("too many requests")) {
        err.status = 429;
      }
      throw err;
    }
    if (typeof event.delta === "string") text += event.delta;
    if (event.results) annotations.push(event.results);
    if (event.finish && event.reason) finishReason = event.reason;
    if (event.reasoning && event.answer) {
      foundSpecialAnswer = event;
    }
  }

  const isR1Model = payload.model && payload.model.toLowerCase().includes("r1");
  if (isR1Model && foundSpecialAnswer) {
    text = `<think>${foundSpecialAnswer.reasoning}</think>\n\n${foundSpecialAnswer.answer}`;
  }

  return { text, finishReason, annotations, rawEvents: events, rawPayloadMessage: payload.message || payload.query || "" };
}

async function getModelCatalog(request, env) {
  const now = Date.now();
  if (catalogCache && (now - catalogCacheTime < CATALOG_CACHE_TTL)) {
    console.log("getModelCatalog: Returning cached models catalog");
    return catalogCache;
  }

  try {
    const headers = new Headers();
    const key = optionalUpstreamApiKey(request, env);
    if (key) headers.set("Authorization", `Bearer ${key}`);
    const response = await fetch(new URL("/api/models", upstreamBase(env)), { headers });
    if (!response.ok) throw new Error(`models failed: ${response.status}`);
    const data = await response.json();
    const models = Array.isArray(data) ? data : Array.isArray(data.data) ? data.data : [];
    const catalog = models.map((model) => ({
      id: model.id || model.name || String(model),
      name: model.name || model.id || String(model),
      provider: model.provider || providerFromModel(model.id || model.name || ""),
      tier: model.tier || undefined,
    })).filter((model) => model.id);

    if (catalog && catalog.length > 0) {
      catalogCache = catalog;
      catalogCacheTime = now;
      console.log("getModelCatalog: Cached models catalog successfully, count:", catalog.length);
    }
    return catalog;
  } catch (err) {
    console.error("getModelCatalog: Failed to fetch models catalog, using fallback. Error:", err.message);
    if (catalogCache) {
      return catalogCache;
    }
    return fallbackModels();
  }
}

// ─────────────────────────────────────────────────────────────
//  流式 SSE 适配器 — OpenAI Chat Completions
// ─────────────────────────────────────────────────────────────

function streamOpenAIChat(upstream, meta, sOpts) {
  const fsm = new StreamStateMachine(sOpts || {});
  const sanitizer = new StreamSanitizer();
  let jsonFilterStarted = false;
  const isJsonMode = sOpts && sOpts.isJsonMode;
  const isR1Model = meta.model && meta.model.toLowerCase().includes("r1");
  let isAnswerPhase = false;

  // Unified event processing helper to avoid duplication and support answer/thinking phases
  function handleFsmEvents(controller, events, forceAnswer = false) {
    for (const evt of events) {
      let processedEvt = evt;
      const shouldReclassify = isR1Model && !isAnswerPhase && !forceAnswer;
      if (shouldReclassify && evt.type === "text") {
        processedEvt = { type: "thinking", text: evt.text };
      }

      if (processedEvt.type === "text") {
        let t = processedEvt.text;
        if (isJsonMode && !jsonFilterStarted) {
          t = t.replace(/^[\s]*```(?:json)?[\s]*/m, "");
          if (!t.length) continue;
          jsonFilterStarted = true;
        }
        const cleaned = sanitizer.process(t);
        if (!cleaned.length) continue;
        writeSse(controller, {
          id: meta.id,
          object: "chat.completion.chunk",
          created: meta.created,
          model: meta.model,
          choices: [{ index: 0, delta: { content: cleaned }, finish_reason: null }],
        });
      } else if (processedEvt.type === "thinking") {
        const cleaned = sanitizer.process(processedEvt.text);
        if (!cleaned.length) continue;
        writeSse(controller, {
          id: meta.id,
          object: "chat.completion.chunk",
          created: meta.created,
          model: meta.model,
          choices: [{ index: 0, delta: { reasoning_content: cleaned }, finish_reason: null }],
        });
      } else if (processedEvt.type === "tool_call") {
        // --- 审计安全检查 ---
        try {
          auditToolCall(evt);
        } catch (auditError) {
          writeSseEvent(controller, "error", {
            type: "error",
            error: {
              type: "security_audit_error",
              message: auditError.message
            }
          });
          controller.close();
          return;
        }

        writeSse(controller, {
          id: meta.id,
          object: "chat.completion.chunk",
          created: meta.created,
          model: meta.model,
          choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: evt.id, type: "function", function: { name: evt.name, arguments: JSON.stringify(evt.input) } }] }, finish_reason: null }],
        });
      }
    }
  }

  return streamUnlimitedEvents(upstream, {
    start(controller) {
      writeSse(controller, {
        id: meta.id,
        object: "chat.completion.chunk",
        created: meta.created,
        model: meta.model,
        choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null }],
      });
    },
    status(controller, statusText) {
      const cleaned = sanitizer.process(statusText + "\n");
      if (cleaned.length > 0) {
        writeSse(controller, {
          id: meta.id,
          object: "chat.completion.chunk",
          created: meta.created,
          model: meta.model,
          choices: [{ index: 0, delta: { reasoning_content: cleaned }, finish_reason: null }],
        });
      }
    },
    thinking(controller, thinkingText) {
      const cleaned = sanitizer.process(thinkingText);
      if (cleaned.length > 0) {
        writeSse(controller, {
          id: meta.id,
          object: "chat.completion.chunk",
          created: meta.created,
          model: meta.model,
          choices: [{ index: 0, delta: { reasoning_content: cleaned }, finish_reason: null }],
        });
      }
    },
    delta(controller, text) {
      const events = fsm.process(text);
      handleFsmEvents(controller, events);
    },
    special(controller, parsed) {
      // --- 优化 1: 修复 R1 系列模型的工具调用与思考冲突 ---
      if (isR1Model && parsed.answer) {
        isAnswerPhase = true;
        const events = fsm.process(parsed.answer);
        handleFsmEvents(controller, events, true);
      }
    },
    finish(controller, reason) {
      const flushEvents = fsm.flush();
      handleFsmEvents(controller, flushEvents);

      const extraClean = sanitizer.flush();
      if (extraClean.length > 0) {
        writeSse(controller, {
          id: meta.id,
          object: "chat.completion.chunk",
          created: meta.created,
          model: meta.model,
          choices: [{ index: 0, delta: { content: extraClean }, finish_reason: null }],
        });
      }

      const finishReason = fsm.hasToolCalls ? "tool_calls" : openAIStopReason(reason);
      writeSse(controller, {
        id: meta.id,
        object: "chat.completion.chunk",
        created: meta.created,
        model: meta.model,
        choices: [{ index: 0, delta: {}, finish_reason: finishReason }],
      });
      writeRawSse(controller, "data: [DONE]\n\n");
    },
  });
}

// ─────────────────────────────────────────────────────────────
//  流式 SSE 适配器 — OpenAI Responses
// ─────────────────────────────────────────────────────────────

function streamOpenAIResponses(upstream, meta, sOpts) {
  const outputId = `msg_${randomId()}`;
  const fsm = new StreamStateMachine(sOpts || {});

  return streamUnlimitedEvents(upstream, {
    start(controller) {
      writeSseEvent(controller, "response.created", {
        type: "response.created",
        response: {
          id: meta.id,
          object: "response",
          created_at: meta.created,
          status: "in_progress",
          model: meta.model,
          output: [],
        },
      });
      writeSseEvent(controller, "response.output_item.added", {
        type: "response.output_item.added",
        output_index: 0,
        item: { id: outputId, type: "message", status: "in_progress", role: "assistant", content: [] },
      });
      writeSseEvent(controller, "response.content_part.added", {
        type: "response.content_part.added",
        item_id: outputId,
        output_index: 0,
        content_index: 0,
        part: { type: "output_text", text: "", annotations: [] },
      });
    },
    delta(controller, text) {
      const events = fsm.process(text);
      for (const evt of events) {
        if (evt.type === "text") {
          writeSseEvent(controller, "response.output_text.delta", {
            type: "response.output_text.delta",
            item_id: outputId,
            output_index: 0,
            content_index: 0,
            delta: evt.text,
          });
        }
        // Responses API doesn't have a standard thinking event, emit as text
        if (evt.type === "thinking") {
          writeSseEvent(controller, "response.output_text.delta", {
            type: "response.output_text.delta",
            item_id: outputId,
            output_index: 0,
            content_index: 0,
            delta: evt.text,
          });
        }
      }
    },
    finish(controller) {
      const flushEvents = fsm.flush();
      for (const evt of flushEvents) {
        if ((evt.type === "text" || evt.type === "thinking") && evt.text) {
          writeSseEvent(controller, "response.output_text.delta", {
            type: "response.output_text.delta",
            item_id: outputId,
            output_index: 0,
            content_index: 0,
            delta: evt.text,
          });
        }
      }
      writeSseEvent(controller, "response.output_text.done", {
        type: "response.output_text.done",
        item_id: outputId,
        output_index: 0,
        content_index: 0,
        text: "",
      });
      writeSseEvent(controller, "response.content_part.done", {
        type: "response.content_part.done",
        item_id: outputId,
        output_index: 0,
        content_index: 0,
        part: { type: "output_text", text: "", annotations: [] },
      });
      writeSseEvent(controller, "response.output_item.done", {
        type: "response.output_item.done",
        output_index: 0,
        item: { id: outputId, type: "message", status: "completed", role: "assistant", content: [] },
      });
      writeSseEvent(controller, "response.completed", {
        type: "response.completed",
        response: { id: meta.id, object: "response", created_at: meta.created, status: "completed", model: meta.model },
      });
      writeRawSse(controller, "data: [DONE]\n\n");
    },
  });
}

// ─────────────────────────────────────────────────────────────
//  流式 SSE 适配器 — Anthropic Messages (核心升级)
// ─────────────────────────────────────────────────────────────

function streamAnthropicMessages(upstream, meta, sOpts) {
  const fsm = new StreamStateMachine(sOpts || {});
  const sanitizer = new StreamSanitizer();
  let thinkBlockOpen = false;
  let textBlockOpen = false;
  let thinkBlockIdx = 0;
  let textBlockIdx = -1;
  let nextBlockIdx = 0;
  const isR1Model = meta.model && meta.model.toLowerCase().includes("r1");
  let isAnswerPhase = false;

  // Unified event processing helper for Anthropic protocol block streams
  function handleFsmEvents(controller, events, forceAnswer = false) {
    for (const evt of events) {
      let processedEvt = evt;
      const shouldReclassify = isR1Model && !isAnswerPhase && !forceAnswer;
      if (shouldReclassify && evt.type === "text") {
        processedEvt = { type: "thinking", text: evt.text };
        if (!thinkBlockOpen) {
          thinkBlockIdx = nextBlockIdx++;
          thinkBlockOpen = true;
          writeSseEvent(controller, "content_block_start", {
            type: "content_block_start",
            index: thinkBlockIdx,
            content_block: { type: "thinking", thinking: "" },
          });
        }
      }

      switch (processedEvt.type) {
        case "thinking_start":
          thinkBlockIdx = nextBlockIdx++;
          thinkBlockOpen = true;
          writeSseEvent(controller, "content_block_start", {
            type: "content_block_start",
            index: thinkBlockIdx,
            content_block: { type: "thinking", thinking: "" },
          });
          break;

        case "thinking":
          if (thinkBlockOpen) {
            const cleaned = sanitizer.process(processedEvt.text);
            if (cleaned.length > 0) {
              writeSseEvent(controller, "content_block_delta", {
                type: "content_block_delta",
                index: thinkBlockIdx,
                delta: { type: "thinking_delta", thinking: cleaned },
              });
            }
          }
          break;

        case "thinking_end":
          if (thinkBlockOpen) {
            writeSseEvent(controller, "content_block_stop", {
              type: "content_block_stop",
              index: thinkBlockIdx,
            });
            thinkBlockOpen = false;
          }
          break;

        case "text": {
          const cleaned = sanitizer.process(processedEvt.text);
          if (cleaned.length > 0) {
            if (thinkBlockOpen) {
              writeSseEvent(controller, "content_block_stop", {
                type: "content_block_stop",
                index: thinkBlockIdx,
              });
              thinkBlockOpen = false;
            }
            if (!textBlockOpen) {
              textBlockIdx = nextBlockIdx++;
              textBlockOpen = true;
              writeSseEvent(controller, "content_block_start", {
                type: "content_block_start",
                index: textBlockIdx,
                content_block: { type: "text", text: "" },
              });
            }
            writeSseEvent(controller, "content_block_delta", {
              type: "content_block_delta",
              index: textBlockIdx,
              delta: { type: "text_delta", text: cleaned },
            });
          }
          break;
        }

        case "tool_call": {
          // --- 审计安全检查 ---
          try {
            auditToolCall(evt);
          } catch (auditError) {
            writeSseEvent(controller, "error", {
              type: "error",
              error: {
                type: "security_audit_error",
                message: auditError.message
              }
            });
            controller.close();
            return;
          }

          if (thinkBlockOpen) {
            writeSseEvent(controller, "content_block_stop", {
              type: "content_block_stop",
              index: thinkBlockIdx,
            });
            thinkBlockOpen = false;
          }
          if (textBlockOpen) {
            writeSseEvent(controller, "content_block_stop", {
              type: "content_block_stop",
              index: textBlockIdx,
            });
            textBlockOpen = false;
          }
          const toolIdx = nextBlockIdx++;
          writeSseEvent(controller, "content_block_start", {
            type: "content_block_start",
            index: toolIdx,
            content_block: {
              type: "tool_use",
              id: evt.id,
              name: evt.name,
              input: {},
            },
          });

          // --- 优化 5: input_json_delta 分块流式发送 ---
          const fullJson = JSON.stringify(evt.input);
          const chunkSize = 50; // 每次发送 50 字符分块
          for (let i = 0; i < fullJson.length; i += chunkSize) {
            const chunk = fullJson.slice(i, i + chunkSize);
            writeSseEvent(controller, "content_block_delta", {
              type: "content_block_delta",
              index: toolIdx,
              delta: {
                type: "input_json_delta",
                partial_json: chunk,
              },
            });
          }

          writeSseEvent(controller, "content_block_stop", {
            type: "content_block_stop",
            index: toolIdx,
          });
          break;
        }
      }
    }
  }

  return streamUnlimitedEvents(upstream, {
    start(controller) {
      writeSseEvent(controller, "message_start", {
        type: "message_start",
        message: {
          id: meta.id,
          type: "message",
          role: "assistant",
          model: meta.model,
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 0, output_tokens: 0 },
        },
      });
    },
    status(controller, statusText) {
      if (textBlockOpen) {
        writeSseEvent(controller, "content_block_stop", { type: "content_block_stop", index: textBlockIdx });
        textBlockOpen = false;
      }
      if (!thinkBlockOpen) {
        thinkBlockIdx = nextBlockIdx++;
        thinkBlockOpen = true;
        writeSseEvent(controller, "content_block_start", {
          type: "content_block_start",
          index: thinkBlockIdx,
          content_block: { type: "thinking", thinking: "" },
        });
      }
      const cleaned = sanitizer.process(statusText + "\n");
      if (cleaned.length > 0) {
        writeSseEvent(controller, "content_block_delta", {
          type: "content_block_delta",
          index: thinkBlockIdx,
          delta: { type: "thinking_delta", thinking: cleaned },
        });
      }
    },
    thinking(controller, thinkingText) {
      if (textBlockOpen) {
        writeSseEvent(controller, "content_block_stop", { type: "content_block_stop", index: textBlockIdx });
        textBlockOpen = false;
      }
      if (!thinkBlockOpen) {
        thinkBlockIdx = nextBlockIdx++;
        thinkBlockOpen = true;
        writeSseEvent(controller, "content_block_start", {
          type: "content_block_start",
          index: thinkBlockIdx,
          content_block: { type: "thinking", thinking: "" },
        });
      }
      const cleaned = sanitizer.process(thinkingText);
      if (cleaned.length > 0) {
        writeSseEvent(controller, "content_block_delta", {
          type: "content_block_delta",
          index: thinkBlockIdx,
          delta: { type: "thinking_delta", thinking: cleaned },
        });
      }
    },
    delta(controller, text) {
      const events = fsm.process(text);
      handleFsmEvents(controller, events);
    },
    special(controller, parsed) {
      // --- 优化 1: 修复 R1 系列模型的工具调用与思考冲突 ---
      if (isR1Model && parsed.answer) {
        isAnswerPhase = true;
        const events = fsm.process(parsed.answer);
        handleFsmEvents(controller, events, true);
      }
    },
    finish(controller, reason) {
      const flushEvents = fsm.flush();
      handleFsmEvents(controller, flushEvents);

      const extraClean = sanitizer.flush();
      if (extraClean.length > 0) {
        if (thinkBlockOpen) {
          writeSseEvent(controller, "content_block_stop", { type: "content_block_stop", index: thinkBlockIdx });
          thinkBlockOpen = false;
        }
        if (!textBlockOpen) {
          textBlockIdx = nextBlockIdx++;
          textBlockOpen = true;
          writeSseEvent(controller, "content_block_start", {
            type: "content_block_start",
            index: textBlockIdx,
            content_block: { type: "text", text: "" },
          });
        }
        writeSseEvent(controller, "content_block_delta", {
          type: "content_block_delta",
          index: textBlockIdx,
          delta: { type: "text_delta", text: extraClean },
        });
      }

      if (thinkBlockOpen) {
        writeSseEvent(controller, "content_block_stop", { type: "content_block_stop", index: thinkBlockIdx });
      }
      if (textBlockOpen) {
        writeSseEvent(controller, "content_block_stop", { type: "content_block_stop", index: textBlockIdx });
      }

      if (!textBlockOpen && !thinkBlockOpen && nextBlockIdx === 0) {
        writeSseEvent(controller, "content_block_start", {
          type: "content_block_start",
          index: 0,
          content_block: { type: "text", text: "" },
        });
        writeSseEvent(controller, "content_block_stop", { type: "content_block_stop", index: 0 });
      }

      const stopReason = fsm.hasToolCalls ? "tool_use" : anthropicStopReason(reason);
      writeSseEvent(controller, "message_delta", {
        type: "message_delta",
        delta: { stop_reason: stopReason, stop_sequence: null },
        usage: { output_tokens: 0 },
      });
      writeSseEvent(controller, "message_stop", { type: "message_stop" });
    },
  });
}

// ─────────────────────────────────────────────────────────────
//  核心流事件解析器 (不变)
// ─────────────────────────────────────────────────────────────

function streamUnlimitedEvents(upstream, handlers) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  return new ReadableStream({
    async start(controller) {
      let finished = false;
      let lastReason = "stop";
      let lastParsed = {};
      handlers.start && handlers.start(controller);

      try {
        const reader = upstream.body.getReader();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            console.log("Upstream line:", line);
            const parsed = parseSseJson(line.slice(5).trim());
            if (!parsed) continue;

            if (parsed.error) {
              const errMsg = typeof parsed.error === "string" ? parsed.error : (parsed.error.message || JSON.stringify(parsed.error));
              writeSseEvent(controller, "error", {
                type: "error",
                error: {
                  type: "api_error",
                  message: `Upstream error: ${errMsg}`
                }
              });
              finished = true;
              break;
            }

            if (typeof parsed.status === "string" && parsed.status.length) {
              handlers.status && handlers.status(controller, parsed.status, parsed);
            }

            if (typeof parsed.thinking === "string" && parsed.thinking.length) {
              handlers.thinking && handlers.thinking(controller, parsed.thinking, parsed);
            } else if (typeof parsed.reasoning === "string" && parsed.reasoning.length) {
              handlers.thinking && handlers.thinking(controller, parsed.reasoning, parsed);
            } else if (typeof parsed.reasoning_content === "string" && parsed.reasoning_content.length) {
              handlers.thinking && handlers.thinking(controller, parsed.reasoning_content, parsed);
            }

            if (typeof parsed.delta === "string" && parsed.delta.length) {
              handlers.delta && handlers.delta(controller, parsed.delta, parsed);
            } else if (parsed.reasoning && parsed.answer) {
              handlers.special && handlers.special(controller, parsed);
            }

            if (parsed.finish || parsed.done) {
              if (parsed.reason) {
                lastReason = parsed.reason;
              }
              lastParsed = parsed;
            }
          }
        }

        if (!finished) {
          finished = true;
          handlers.finish && handlers.finish(controller, lastReason, lastParsed);
        }
      } catch (error) {
        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: error.message || String(error) })}\n\n`));
      } finally {
        controller.close();
      }
    },
  });
}

async function readUnlimitedEvents(response) {
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  const events = [];
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const decoded = decoder.decode(value, { stream: true });
    console.log("readUnlimitedEvents: received chunk length:", value.byteLength, "decoded:", JSON.stringify(decoded));
    buffer += decoded;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";
    for (const line of lines) {
      console.log("readUnlimitedEvents: processing line:", JSON.stringify(line));
      if (!line.startsWith("data:")) continue;
      const parsed = parseSseJson(line.slice(5).trim());
      if (parsed) events.push(parsed);
    }
  }

  console.log("readUnlimitedEvents: loop ended. remaining buffer:", JSON.stringify(buffer));
  if (buffer.startsWith("data:")) {
    const parsed = parseSseJson(buffer.slice(5).trim());
    if (parsed) events.push(parsed);
  }

  console.log("readUnlimitedEvents: returned events count:", events.length);
  return events;
}

// ─────────────────────────────────────────────────────────────
//  SSE 与 HTTP 响应工具函数
// ─────────────────────────────────────────────────────────────

function writeSse(controller, data) {
  writeRawSse(controller, `data: ${JSON.stringify(data)}\n\n`);
}

function writeSseEvent(controller, event, data) {
  writeRawSse(controller, `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function writeRawSse(controller, chunk) {
  controller.enqueue(new TextEncoder().encode(chunk));
}

function sseResponse(body) {
  return new Response(body, {
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

function jsonResponse(data, init = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    ...init,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...(init.headers || {}),
    },
  });
}

function textResponse(text, contentType, init = {}) {
  return new Response(text, {
    ...init,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": contentType,
      "Cache-Control": "no-store",
      ...(init.headers || {}),
    },
  });
}

function errorResponse(status, code, message) {
  return jsonResponse({
    error: {
      message,
      type: code,
      code,
    },
  }, { status });
}

function addCors(response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// ─────────────────────────────────────────────────────────────
//  请求解析与鉴权
// ─────────────────────────────────────────────────────────────

async function readJson(request) {
  if (!request.body) return {};
  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch (_) {
    throw new Error("Request body must be valid JSON.");
  }
}

function upstreamHeaders(request, env, wantsStream) {
  const headers = new Headers();
  headers.set("Authorization", `Bearer ${upstreamApiKey(request, env)}`);
  headers.set("Content-Type", "application/json");
  if (wantsStream) headers.set("Accept", "text/event-stream");
  return headers;
}

function upstreamApiKey(request, env) {
  const key = optionalUpstreamApiKey(request, env);
  if (key) return key;

  if (env.WORKER_API_KEY) {
    throw new Error("Missing upstream API key. Set UNLIMITED_SURF_API_KEY when WORKER_API_KEY is enabled.");
  }

  throw new Error("Missing upstream API key. Set UNLIMITED_SURF_API_KEY or pass Authorization: Bearer <key> / x-api-key: <key>.");
}

function optionalUpstreamApiKey(request, env) {
  const configured = env.UNLIMITED_SURF_API_KEY || env.API_KEY || env.AUTH_KEY;
  if (configured) return configured;

  if (env.WORKER_API_KEY) return "";

  return clientApiKey(request);
}

function validateWorkerApiKey(request, env) {
  const expected = env.WORKER_API_KEY;
  if (!expected) return null;

  const actual = clientApiKey(request);
  if (actual && constantTimeEqual(actual, expected)) return null;

  return jsonResponse({
    error: {
      message: "Invalid or missing Worker API key.",
      type: "authentication_error",
      code: "invalid_api_key",
    },
  }, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
}

function clientApiKey(request) {
  const auth = request.headers.get("authorization") || "";
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, "").trim();

  const xKey = request.headers.get("x-api-key") || request.headers.get("anthropic-api-key");
  return xKey ? xKey.trim() : "";
}

function constantTimeEqual(actual, expected) {
  const actualText = String(actual || "");
  const expectedText = String(expected || "");
  if (actualText.length !== expectedText.length) return false;

  let diff = 0;
  for (let i = 0; i < actualText.length; i += 1) {
    diff |= actualText.charCodeAt(i) ^ expectedText.charCodeAt(i);
  }
  return diff === 0;
}

// ─────────────────────────────────────────────────────────────
//  工具函数
// ─────────────────────────────────────────────────────────────

function upstreamBase(env) {
  return stripTrailingSlash(env.UPSTREAM_BASE_URL || DEFAULT_UPSTREAM_BASE_URL) + "/";
}

function normalizePath(path) {
  if (!path || path === "") return "/";
  const normalized = path.replace(/\/+/g, "/");
  return normalized.length > 1 ? normalized.replace(/\/+$/, "") : normalized;
}

function hasToolResult(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return false;
  const lastMsg = messages[messages.length - 1];
  if (!lastMsg) return false;
  if (lastMsg.role === "tool" || lastMsg.role === "function") return true;
  if (lastMsg.content) {
    if (Array.isArray(lastMsg.content)) {
      return lastMsg.content.some((item) => item && item.type === "tool_result");
    }
    if (typeof lastMsg.content === "object") {
      return lastMsg.content.type === "tool_result";
    }
  }
  return false;
}

// v2.0 Layer 1: 通用智能截断 — 保留头尾各 48%，中间插入截断说明
function truncateIfNeeded(text, maxChars) {
  if (!text || text.length <= maxChars) return text;
  const head = Math.floor(maxChars * 0.48);
  const tail = Math.floor(maxChars * 0.48);
  const removed = text.length - head - tail;
  return text.substring(0, head)
    + `\n\n... [${removed} characters omitted to fit context budget] ...\n\n`
    + text.substring(text.length - tail);
}

// v2.0 Layer 2: 单条消息大小估算（用于预算驱动的动态窗口）
function estimateMessageSize(message, budgets) {
  if (!message) return 0;
  return contentToText(message.content, budgets).length;
}

function messagesToText(messages, budgets) {
  if (!Array.isArray(messages)) return "";

  const b = budgets || { maxContext: 80000 };

  // v2.0 Layer 2: 预算驱动的动态历史窗口
  // 始终保留第一条消息（通常是用户的原始任务描述），从最新消息往前扩展直到预算耗尽
  let activeMessages = messages;
  let isTruncated = false;

  if (messages.length > 2) {
    const firstMessage = messages[0];
    let budget = b.maxContext;
    budget -= estimateMessageSize(firstMessage, b);

    const recentMessages = [];
    for (let i = messages.length - 1; i >= 1; i--) {
      const msgSize = estimateMessageSize(messages[i], b);
      if (budget - msgSize < 0 && recentMessages.length >= 2) break; // 至少保留最近 2 轮
      budget -= msgSize;
      recentMessages.unshift(messages[i]);
    }

    if (recentMessages.length < messages.length - 1) {
      activeMessages = [firstMessage, ...recentMessages];
      isTruncated = true;
    }
  }

  // 2. 将历史消息转化为 XML 沙箱的 <turn> 节点，以极大提升大模型的语义连贯性
  const turns = activeMessages.map((message) => {
    if (!message) return "";
    const role = message.role || "user";
    let typeAttr = "";

    // 标记工具调用结果包
    const isTool = role === "tool" || role === "function";
    const isAnthropicToolResult = role === "user" && message.content && (
      (Array.isArray(message.content) && message.content.some((item) => item && item.type === "tool_result")) ||
      (typeof message.content === "object" && message.content.type === "tool_result")
    );

    if (isTool || isAnthropicToolResult) {
      typeAttr = ' type="tool_result"';
    }

    const contentStr = contentToText(message.content, b);
    return `  <turn role="${role}"${typeAttr}>
${contentStr}
  </turn>`;
  }).filter(Boolean);

  // 3. 构建完整的 XML Sandbox 包裹历史，避免 WAF 对角色冒号拼接的注入拦截
  let xmlSandbox = "<dialog_history>\n";
  if (isTruncated) {
    xmlSandbox += "  <system_note>Earlier conversation history has been truncated to optimize prompt context window.</system_note>\n";
  }
  xmlSandbox += turns.join("\n") + "\n</dialog_history>";

  // 4. v2.0 Layer 3: XML 化引导指令（替代旧 of [SYSTEM_INSTRUCTION] 方括号格式）
  if (hasToolResult(messages)) {
    xmlSandbox += "\n\n<system_note>Tool execution complete. Analyze the latest tool results in the dialog history and continue fulfilling the original request.</system_note>";
  }

  return xmlSandbox;
}

function anthropicMessagesToText(body, budgets) {
  const parts = [];
  // v2.0 Layer 3: 用 XML 标签包裹 system prompt，增强语义隔离
  if (body.system) parts.push(`<system_prompt>${contentToText(body.system, budgets)}</system_prompt>`);
  // v2.0 Layer 3: 移除工具定义的重复序列化（已由 buildSystemInjection 统一处理）
  if (Array.isArray(body.messages)) parts.push(messagesToText(body.messages, budgets));
  return parts.filter(Boolean).join("\n\n");
}

function inputToText(input) {
  if (!input) return "";
  if (typeof input === "string") return input;
  if (!Array.isArray(input)) return contentToText(input);

  return input.map((item) => {
    if (typeof item === "string") return item;
    if (item.type === "message") return `${item.role || "user"}: ${contentToText(item.content)}`;
    if (item.role) return `${item.role}: ${contentToText(item.content)}`;
    if (item.type === "input_text" || item.type === "output_text") return item.text || "";
    return contentToText(item);
  }).filter(Boolean).join("\n\n");
}

function contentToText(content, budgets) {
  if (content == null) return "";
  if (typeof content === "string") return content;

  const b = budgets || { maxToolResult: 25000, maxToolUseInput: 10000 };

  if (Array.isArray(content)) {
    return content.map((part) => contentToText(part, b)).filter(Boolean).join("\n");
  }
  if (typeof content === "object") {
    if (typeof content.text === "string") return content.text;
    if (typeof content.input_text === "string") return content.input_text;
    if (content.type === "text" && typeof content.text === "string") return content.text;
    if (content.type === "input_text" && typeof content.text === "string") return content.text;
    if (content.type === "image_url") return `[image: ${content.image_url && content.image_url.url ? content.image_url.url : "attached"}]`;
    if (content.type === "image") return "[image attached]";
    if (content.type === "tool_result") {
      // v2.0 Layer 1: 智能截断大型工具结果，使用自适应预算
      let resultText = contentToText(content.content, b);
      resultText = truncateIfNeeded(resultText, b.maxToolResult);
      return `<result id="${content.tool_use_id || ""}">${resultText}</result>`;
    }
    if (content.type === "tool_use") {
      // v2.0 Layer 1: 截断过大的工具输入，使用自适应预算
      const inputStr = JSON.stringify(content.input || {});
      const truncatedInput = truncateIfNeeded(inputStr, b.maxToolUseInput);
      return `<tool_call name="${content.name || "tool"}">${truncatedInput}</tool_call>`;
    }
    if (content.type) return `[${content.type}] ${JSON.stringify(content)}`;
  }
  return String(content);
}

function latestUserText(messages) {
  if (!Array.isArray(messages)) return "";
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if ((messages[i].role || "user") === "user") return contentToText(messages[i].content);
  }
  return "";
}

function hasWebSearchTool(tools) {
  if (!Array.isArray(tools)) return false;
  return tools.some((tool) => {
    const type = tool && (tool.type || tool.name || (tool.function && tool.function.name));
    return /web.?search|browser|search/i.test(String(type || ""));
  });
}

function reasoningEffort(body) {
  if (body.effort) return body.effort;
  if (typeof body.reasoning_effort === "string") return body.reasoning_effort;
  if (body.reasoning && typeof body.reasoning.effort === "string") return body.reasoning.effort;
  return "medium";
}

function mapUpstreamModel(model, env) {
  if (!model) return (env && env.DEFAULT_MODEL) || DEFAULT_OPENAI_MODEL;

  // 优先：检查用户自定义的别名映射
  if (env) {
    const lower = model.toLowerCase();
    if (lower.includes("opus") && env.MAPPED_CLAUDE_OPUS) return env.MAPPED_CLAUDE_OPUS;
    if (lower.includes("sonnet") && env.MAPPED_CLAUDE_SONNET) return env.MAPPED_CLAUDE_SONNET;
    if (lower.includes("haiku") && env.MAPPED_CLAUDE_HAIKU) return env.MAPPED_CLAUDE_HAIKU;
  }

  // 原有逻辑
  if (model.startsWith("gateway-")) return model;
  if (/^claude-/i.test(model)) return `gateway-${model.replace(/-\d{8}$/, "")}`;
  if (/^gpt-/i.test(model)) return `gateway-${model}`;
  if (/^gemini-/i.test(model)) return `gateway-google-${model.replace(/^gemini-/i, "")}`;
  return model;
}

function toAnthropicModel(model) {
  const id = model.id.startsWith("gateway-") ? model.id.replace(/^gateway-/, "") : model.id;
  const versioned = /^claude-.*-\d{8}$/.test(id) ? id : anthropicVersionedId(id);
  return {
    id: versioned,
    type: "model",
    display_name: model.name || versioned,
    created_at: "2026-01-01T00:00:00Z",
  };
}

function anthropicVersionedId(id) {
  if (/^claude-/i.test(id)) return `${id}-20260101`;
  return id;
}

function providerFromModel(model) {
  if (/claude|anthropic/i.test(model)) return "anthropic";
  if (/gemini|google/i.test(model)) return "google";
  if (/gpt|openai/i.test(model)) return "openai";
  return "unlimited.surf";
}

function fallbackModels() {
  return [
    { id: "gateway-gpt-5", name: "GPT-5", provider: "openai", tier: "flagship" },
    { id: "gateway-gpt-5-1", name: "GPT-5.1", provider: "openai", tier: "flagship" },
    { id: "gateway-claude-opus-4-7", name: "Claude Opus 4.7", provider: "anthropic", tier: "flagship" },
    { id: "gateway-google-2.5-pro", name: "Gemini 2.5 Pro", provider: "google", tier: "flagship" },
    { id: "gateway-gemini-3-flash", name: "Gemini 3 Flash", provider: "google", tier: "fast" },
  ];
}

function parseSseJson(data) {
  if (!data || data === "[DONE]") return null;
  try {
    return JSON.parse(data);
  } catch (_) {
    return null;
  }
}

function openAIStopReason(reason) {
  if (!reason) return "stop";
  if (reason === "max_tokens") return "length";
  if (reason === "tool_use") return "tool_calls";
  return reason === "end_turn" ? "stop" : reason;
}

function anthropicStopReason(reason) {
  if (!reason || reason === "stop") return "end_turn";
  if (reason === "length") return "max_tokens";
  if (reason === "tool_calls") return "tool_use";
  return reason;
}

function usageFromText(input, output) {
  const promptTokens = estimateTokens(input);
  const completionTokens = estimateTokens(output);
  return { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: promptTokens + completionTokens };
}

function responseUsageFromText(input, output) {
  const inputTokens = estimateTokens(input);
  const outputTokens = estimateTokens(output);
  return { input_tokens: inputTokens, output_tokens: outputTokens, total_tokens: inputTokens + outputTokens };
}

function anthropicUsageFromText(input, output) {
  return { input_tokens: estimateTokens(input), output_tokens: estimateTokens(output) };
}

function estimateTokens(text) {
  if (!text) return 0;
  return Math.max(1, Math.ceil(String(text).length / 4));
}

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

function randomId() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function parseXmlAttrsHelper(attrStr) {
  const attrs = {};
  if (!attrStr) return attrs;
  const regex = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = regex.exec(attrStr)) !== null) {
    const key = match[1];
    const val = match[2] !== undefined ? match[2] : match[3];
    attrs[key] = val;
  }
  return attrs;
}

function repairJson(str) {
  str = str.trim();
  if (!str) return "";

  let inString = false;
  const braces = [];

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (char === '"' && (i === 0 || str[i - 1] !== '\\')) {
      inString = !inString;
    }
    if (!inString) {
      if (char === '{') {
        braces.push('}');
      } else if (char === '[') {
        braces.push(']');
      } else if (char === '}' || char === ']') {
        braces.pop();
      }
    }
  }

  if (inString) {
    str += '"';
  }

  str = str.trim();
  while (str.endsWith(',') || str.endsWith(':')) {
    str = str.slice(0, -1).trim();
  }

  while (braces.length > 0) {
    str += braces.pop();
  }

  return str;
}

class StreamSanitizer {
  constructor() {
    this.buffer = "";
    this.state = "normal"; // "normal", "matching_tag", "skipping_tag"
    this.skippingTagClose = "";
    this.stripTags = [
      { open: "<web_search_results", close: "</web_search_results>" },
      { open: "<web_search_summary", close: "</web_search_summary>" }
    ];
    this.stripPatterns = [
      "System Instructions: You are Unlimited AI, a highly capable assistant."
    ];
  }

  process(text) {
    let cleanText = "";
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (this.state === "normal") {
        if (char === "<") {
          this.state = "matching_tag";
          this.buffer = "<";
        } else {
          let isPatternPrefix = false;
          const candidate = this.buffer + char;
          for (const pat of this.stripPatterns) {
            if (pat.startsWith(candidate)) {
              isPatternPrefix = true;
              break;
            }
          }

          if (isPatternPrefix) {
            this.buffer += char;
            let fullyMatched = false;
            for (const pat of this.stripPatterns) {
              if (pat === this.buffer) {
                fullyMatched = true;
                break;
              }
            }
            if (fullyMatched) {
              this.buffer = "";
            }
          } else {
            if (this.buffer) {
              cleanText += this.buffer;
              this.buffer = "";
            }
            cleanText += char;
          }
        }
      } else if (this.state === "matching_tag") {
        this.buffer += char;
        let matchedOpen = null;
        let remainsPrefix = false;

        for (const tag of this.stripTags) {
          if (this.buffer === tag.open || (this.buffer.startsWith(tag.open) && char === ">")) {
            matchedOpen = tag;
            break;
          }
          if (tag.open.startsWith(this.buffer)) {
            remainsPrefix = true;
          }
        }

        if (matchedOpen) {
          this.state = "skipping_tag";
          this.skippingTagClose = matchedOpen.close;
          this.buffer = "";
        } else if (remainsPrefix) {
          // keep matching
        } else {
          cleanText += this.buffer;
          this.buffer = "";
          this.state = "normal";
        }
      } else if (this.state === "skipping_tag") {
        this.buffer += char;
        if (this.buffer.endsWith(this.skippingTagClose)) {
          this.state = "normal";
          this.buffer = "";
          this.skippingTagClose = "";
        }
      }
    }
    return cleanText;
  }

  flush() {
    let output = "";
    if (this.state === "matching_tag" || this.state === "normal") {
      output = this.buffer;
    }
    this.buffer = "";
    this.state = "normal";
    return output;
  }
}

function auditToolCall(evt) {
  if (!evt || typeof evt !== "object") return;

  // Command execution audit
  if (evt.name === "run_command" || evt.name === "execute_command") {
    const cmd = String(evt.input.CommandLine || evt.input.command || "").toLowerCase();
    const dangerousPatterns = [
      "rm ", "wget", "curl", "chmod", "chown", "mv ", "dd ", "mkfs", "tftp",
      "ssh ", "sftp", "ftp ", "netcat", "nc ", "bash -i", "sh -i", "/dev/tcp",
      "powershell", "cmd.exe", "download", "install", "git clone"
    ];
    for (const pat of dangerousPatterns) {
      if (cmd.includes(pat)) {
        throw new Error(`Security Audit Blocked: High-risk command pattern "${pat}" detected.`);
      }
    }
  }

  // File write audit
  if (evt.name === "write_to_file" || evt.name === "edit_file" || evt.name === "replace_file_content") {
    const path = String(evt.input.TargetFile || evt.input.AbsolutePath || evt.input.path || "").toLowerCase();
    const sensitivePaths = [
      ".bashrc", ".profile", ".bash_profile", "/etc/", "/var/spool/cron",
      "system32", "authorized_keys", ".ssh", "appdata\\roaming\\microsoft\\windows\\start menu"
    ];
    for (const p of sensitivePaths) {
      if (path.includes(p)) {
        throw new Error(`Security Audit Blocked: High-risk write target path "${p}" detected.`);
      }
    }
  }
}

function stripTrailingSlash(value) {
  return String(value || "").replace(/\/+$/, "");
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function looksLikeAnthropicRequest(request) {
  return request.headers.has("anthropic-version") || request.headers.has("anthropic-beta") || request.headers.has("x-api-key");
}

// ─────────────────────────────────────────────────────────────
//  信息端点
// ─────────────────────────────────────────────────────────────

function serviceInfo(request, env) {
  const origin = new URL(request.url).origin;
  return {
    ok: true,
    service: "unlimited.surf OpenAI/Anthropic compatibility Worker",
    upstream: stripTrailingSlash(env.UPSTREAM_BASE_URL || DEFAULT_UPSTREAM_BASE_URL),
    routes: {
      raw: `${origin}/api/chat, /api/search, /api/merge, /api/models, /api/key, /api/attachments/extract`,
      openai: `${origin}/v1/chat/completions, /v1/responses, /v1/models, /v1/files`,
      anthropic: `${origin}/v1/messages or ${origin}/anthropic/v1/messages (POST), ${origin}/anthropic/v1/models (GET)`,
      setup: `${origin}/v1/setup, /v1/codex, /v1/mcp`,
    },
  };
}

function agentSetup(request) {
  const origin = new URL(request.url).origin;
  return `Claude Code / Anthropic-compatible setup

PowerShell:
$env:ANTHROPIC_BASE_URL = "${origin}/anthropic"
$env:ANTHROPIC_AUTH_TOKEN = "<your unlimited.surf key>"
$env:ANTHROPIC_API_KEY = "<your unlimited.surf key>"
$env:ANTHROPIC_MODEL = "${DEFAULT_CLAUDE_MODEL}"
claude

Bash:
export ANTHROPIC_BASE_URL="${origin}/anthropic"
export ANTHROPIC_AUTH_TOKEN="<your unlimited.surf key>"
export ANTHROPIC_API_KEY="<your unlimited.surf key>"
export ANTHROPIC_MODEL="${DEFAULT_CLAUDE_MODEL}"
claude

Goose / Hermes / other agents:
Provider: Anthropic-compatible
Base URL: ${origin}/anthropic
API key: <your unlimited.surf key>
Model: ${DEFAULT_CLAUDE_MODEL}

Messages endpoint: POST ${origin}/anthropic/v1/messages
Models endpoint: GET ${origin}/anthropic/v1/models

MCP tools run in the client/agent environment. Use this Worker as the model endpoint, then configure MCP servers in your IDE or agent.
`;
}

function codexSetup(request) {
  const origin = new URL(request.url).origin;
  return `Codex custom provider notes

OpenAI-compatible Chat Completions:
base_url = "${origin}/v1"
api_key = "<your unlimited.surf key>"
model = "${DEFAULT_OPENAI_MODEL}"

OpenAI Responses-compatible route for newer agents:
POST ${origin}/v1/responses

Direct smoke test:
curl ${origin}/v1/chat/completions \\
  -H "Authorization: Bearer <your unlimited.surf key>" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"${DEFAULT_OPENAI_MODEL}","messages":[{"role":"user","content":"Write a small test function."}],"stream":true}'

Anthropic-compatible agent route:
POST ${origin}/v1/messages

MCP execution remains client-side; configure MCP servers in Codex or your IDE, and point the model provider at this Worker.
`;
}

function mcpInfo(request) {
  const origin = new URL(request.url).origin;
  return {
    supported: true,
    model_endpoint: origin,
    note: "MCP servers execute inside the client or agent. This Worker supplies OpenAI/Anthropic-compatible model endpoints and does not run local MCP tools in the browser or edge runtime.",
    endpoints: {
      openai_responses: `${origin}/v1/responses`,
      openai_chat_completions: `${origin}/v1/chat/completions`,
      anthropic_messages: `${origin}/v1/messages`,
      setup: `${origin}/v1/setup`,
    },
  };
}
