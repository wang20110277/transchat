// AI 服务层接口（M2-1 骨架）
// 约定：
// 1. 密钥策略演示期为 BYOK（用户密钥存 localStorage，浏览器直连）；
// 2. 自行部署时不得让 GEMINI_API_KEY 进入 vite define，改走服务端代理（M4-5）；
// 3. 未配置密钥时一切调用回落到 MockProvider，保证 demo 可用。

/** 单轮对话消息 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamChatOptions {
  messages: ChatMessage[];
  /** 收到增量文本时回调 */
  onChunk: (delta: string) => void;
  /** 生成结束（成功或失败都要触发，以便 UI 收起 loading） */
  onDone: (result: { ok: true } | { ok: false; error: string }) => void;
  /** 用户主动停止 */
  signal?: AbortSignal;
}

/** AI 供应商统一接口：Mock 与 Gemini 实现同一契约，运行时按密钥配置切换 */
export interface AIProvider {
  readonly name: string;
  /** 是否已完成配置（MockProvider 恒为 true） */
  isConfigured(): boolean;
  /** 流式对话：边生成边回调 onChunk */
  streamChat(options: StreamChatOptions): Promise<void>;
}
