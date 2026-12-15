import type {
  AiChatMessage,
  AiContentIdea,
  AiHealthStatus,
  AppLanguage,
  ContentCategory,
  ContentItem,
  OptimalAiAdvice,
  Platform,
} from '../types';

export interface GenerateIdeasPayload {
  topic: string;
  platform: Platform;
  category: ContentCategory;
  targetAudience?: string;
  tone?: string;
  language: AppLanguage;
  count?: number;
}

export async function fetchAiHealth(): Promise<AiHealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(`Health check failed with status ${res.status}`);
  }
  return (await res.json()) as AiHealthStatus;
}

export async function generateAiContentIdeas(
  payload: GenerateIdeasPayload
): Promise<{ ideas: AiContentIdea[]; model?: string }> {
  const res = await fetch('/api/ai/content-assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    ideas?: AiContentIdea[];
    model?: string;
    message?: string;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      data.message || `AI request failed with status ${res.status}`
    );
  }

  return {
    ideas: Array.isArray(data.ideas) ? data.ideas : [],
    model: data.model,
  };
}

export interface StreamAiChatPayload {
  message: string;
  history: Array<Pick<AiChatMessage, 'role' | 'text'>>;
  platform: Platform;
  category: ContentCategory;
  language: AppLanguage;
  onChunk: (chunkText: string) => void;
  signal?: AbortSignal;
}

export async function streamAiChat(payload: StreamAiChatPayload): Promise<void> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: payload.message,
      history: payload.history,
      platform: payload.platform,
      category: payload.category,
      language: payload.language,
    }),
    signal: payload.signal,
  });

  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(
      errData.message || `Gemini chat failed with status ${res.status}`
    );
  }

  if (!res.body) {
    throw new Error('Streaming response is not available in this browser.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const eventChunk of events) {
      const lines = eventChunk
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim());

      for (const jsonLine of lines) {
        if (!jsonLine) continue;
        const parsed = JSON.parse(jsonLine) as {
          text?: string;
          done?: boolean;
          error?: string;
        };
        if (parsed.error) {
          throw new Error(parsed.error);
        }
        if (parsed.text) {
          payload.onChunk(parsed.text);
        }
      }
    }
  }
}

export interface OptimalAdvicePayload {
  platform: Platform;
  timezone: string;
  language: AppLanguage;
  bestWindow: string;
  bestDay: string;
  posts: Array<Pick<ContentItem, 'title' | 'time' | 'status' | 'category'>>;
}

export async function fetchOptimalTimeAdvice(
  payload: OptimalAdvicePayload
): Promise<OptimalAiAdvice> {
  const res = await fetch('/api/ai/optimal-advice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<OptimalAiAdvice> & {
    message?: string;
  };

  if (!res.ok) {
    throw new Error(
      data.message || `Gemini timing advisor failed with status ${res.status}`
    );
  }

  return {
    headline: data.headline ?? '',
    recommendedSlots: Array.isArray(data.recommendedSlots)
      ? data.recommendedSlots
      : [],
    rationale: data.rationale ?? '',
    nextAction: data.nextAction ?? '',
    model: data.model,
  };
}

