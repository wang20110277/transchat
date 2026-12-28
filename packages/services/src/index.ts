// AI 服务统一出口（M2-1）
// 当前仅接口定义与 MockProvider；GeminiProvider（@google/genai）在 M2-1 落地。
// 页面只依赖这里的 getProvider()，不感知具体实现。

import type { AIProvider, StreamChatOptions } from './provider';

export type { AIProvider, ChatMessage, StreamChatOptions } from './provider';

/** 无密钥时的演示实现：本地拼装流式回复，接口形态与真实实现一致 */
class MockProvider implements AIProvider {
  readonly name = 'mock';

  isConfigured() {
    return true;
  }

  async streamChat({ onChunk, onDone, signal }: StreamChatOptions) {
    const reply = '（演示模式）尚未配置 AI 密钥，当前回复为 Mock 数据。接入真实模型后，这里将展示流式生成的内容。';
    // 按 30ms 一个字符推送，模拟 token 流
    for (const char of reply) {
      if (signal?.aborted) {
        onDone({ ok: true });
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 30));
      onChunk(char);
    }
    onDone({ ok: true });
  }
}

const mockProvider = new MockProvider();

/**
 * 获取当前生效的 AI 服务实现。
 * M2-1：读取 localStorage 中的用户密钥（BYOK），有密钥返回 GeminiProvider，否则返回 Mock。
 */
export function getProvider(): AIProvider {
  return mockProvider;
}
