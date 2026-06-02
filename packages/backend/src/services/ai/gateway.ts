import { getEnv } from '../../config/env.js';

export type AIProvider = 'deepseek' | 'qwen' | 'anthropic' | 'mock';

export interface AIGenerateParams {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIGenerateResult {
  content: string;
  provider: AIProvider;
  usage: { promptTokens: number; completionTokens: number };
}

/**
 * AI Gateway — abstracts multiple AI providers behind a unified interface.
 * MVP: supports a mock provider for offline development, with DeepSeek as primary.
 */
export class AIGateway {
  private provider: AIProvider;

  constructor(provider?: AIProvider) {
    const env = getEnv();
    this.provider = provider || (env.AI_PROVIDER as AIProvider) || 'mock';
  }

  async generate(params: AIGenerateParams): Promise<AIGenerateResult> {
    switch (this.provider) {
      case 'deepseek':
        return this.callDeepSeek(params);
      case 'qwen':
        return this.callQwen(params);
      case 'anthropic':
        return this.callAnthropic(params);
      case 'mock':
      default:
        return this.mockGenerate(params);
    }
  }

  async generateStream(
    params: AIGenerateParams,
    onChunk: (chunk: string) => void,
  ): Promise<AIGenerateResult> {
    // For now, fall back to non-streaming for mock; real streaming in production
    const result = await this.generate(params);
    // Simulate streaming by sending chunks
    const words = result.content.split('');
    for (let i = 0; i < words.length; i += 10) {
      onChunk(words.slice(i, i + 10).join(''));
      await new Promise((r) => setTimeout(r, 10));
    }
    return result;
  }

  // ─── Provider implementations ───────────────────────────

  private async callDeepSeek(params: AIGenerateParams): Promise<AIGenerateResult> {
    const env = getEnv();
    if (!env.DEEPSEEK_API_KEY) {
      console.warn('DeepSeek API key not configured, falling back to mock');
      return this.mockGenerate(params);
    }

    const response = await fetch(`${env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1'}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: params.userPrompt },
        ],
        temperature: params.temperature ?? 0.7,
        max_tokens: params.maxTokens ?? 2048,
      }),
    });

    if (!response.ok) {
      console.error('DeepSeek API error:', response.status, await response.text());
      return this.mockGenerate(params);
    }

    const data = await response.json() as {
      choices: [{ message: { content: string } }];
      usage: { prompt_tokens: number; completion_tokens: number };
    };

    return {
      content: data.choices[0]?.message?.content || '',
      provider: 'deepseek',
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
      },
    };
  }

  private async callQwen(params: AIGenerateParams): Promise<AIGenerateResult> {
    const env = getEnv();
    if (!env.QWEN_API_KEY) {
      return this.mockGenerate(params);
    }
    // Similar to DeepSeek but with Qwen-specific endpoint
    // For now, fall back to mock
    return this.mockGenerate(params);
  }

  private async callAnthropic(params: AIGenerateParams): Promise<AIGenerateResult> {
    const env = getEnv();
    if (!env.ANTHROPIC_API_KEY) {
      return this.mockGenerate(params);
    }
    // For now, fall back to mock
    return this.mockGenerate(params);
  }

  /**
   * Mock provider — returns structured placeholder content for development.
   * This allows the full app to work without any AI API keys configured.
   */
  private mockGenerate(params: AIGenerateParams): AIGenerateResult {
    const prompt = params.userPrompt.toLowerCase();

    let content: string;

    if (prompt.includes('解题步骤') || prompt.includes('solution') || prompt.includes('讲解')) {
      content = `## 解题步骤

**第一步：理解题意**
仔细阅读题目，明确已知条件和所求问题。

**第二步：分析思路**
根据已知条件，选择合适的数学方法和公式。

**第三步：列式计算**
将已知数据代入公式，逐步推导计算。

**第四步：验证答案**
将结果代回原题验证，确保答案合理。

> 💡 提示：解题时要注意单位统一和符号正确。`;
    } else if (prompt.includes('ppt') || prompt.includes('课件') || prompt.includes('slide')) {
      content = `## PPT 内容建议

### 概念引入
- 从生活实例出发，引出数学概念
- 使用图示辅助理解

### 核心知识点
- 定义和公式
- 推导过程
- 注意事项

### 例题讲解
- 典型例题 2-3 道
- 每道题配有分步解析

### 课堂小结
- 本节课知识框架
- 易错点提醒`;
    } else {
      content = `这是一个关于 "${params.userPrompt.slice(0, 50)}..." 的回复。

作为数学家教 AI，我建议：
1. 从基础概念入手，确保理解透彻
2. 通过典型例题巩固知识点
3. 做针对性练习，逐步提高难度
4. 定期回顾，建立知识体系

> ⚠️ 当前为离线模式（Mock AI），接入真实 API 后可获得更精准的辅导内容。`;
    }

    return {
      content,
      provider: 'mock',
      usage: { promptTokens: 0, completionTokens: 0 },
    };
  }
}

// Singleton instance
let _gateway: AIGateway | null = null;

export function getAIGateway(): AIGateway {
  if (!_gateway) {
    _gateway = new AIGateway();
  }
  return _gateway;
}
