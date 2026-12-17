import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Clock3,
  Copy,
  KanbanSquare,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import {
  fetchAiHealth,
  generateAiContentIdeas,
  streamAiChat,
} from '../utils/aiClient';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import type {
  AiChatMessage,
  AiContentIdea,
  AiHealthStatus,
  ContentCategory,
  Platform,
} from '../types';

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'LinkedIn', 'Facebook'];
const CATEGORIES: ContentCategory[] = [
  'Public Relations',
  'Digital Marketing',
  'Edukasi',
  'Komunikasi Organisasi',
];

function extractTimeHHMM(raw: string, platform: Platform): string {
  const match = raw.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (match) {
    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }
  const fallback: Record<Platform, string> = {
    Instagram: '19:00',
    TikTok: '19:30',
    LinkedIn: '08:30',
    Facebook: '12:30',
  };
  return fallback[platform];
}

export function AiAssistantPage() {
  const { settings, t, addContent, openCreateModal } = usePostwise();

  const [activeTab, setActiveTab] = useState<'generator' | 'chat'>('generator');
  const [aiHealth, setAiHealth] = useState<AiHealthStatus | null>(null);

  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState<Platform>('Instagram');
  const [category, setCategory] = useState<ContentCategory>('Public Relations');
  const [targetAudience, setTargetAudience] = useState('');
  const [tone, setTone] = useState<string>(t.aiAssistant.tones[0]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [ideas, setIdeas] = useState<AiContentIdea[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  // Multi-turn streaming Gemini chat state
  const [chatMessages, setChatMessages] = useState<AiChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatStreaming, setChatStreaming] = useState(false);
  const [chatError, setChatError] = useState('');
  const [copiedChatId, setCopiedChatId] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    fetchAiHealth()
      .then((status) => {
        if (active) setAiHealth(status);
      })
      .catch(() => {
        // Keep null if offline
      });
    return () => {
      active = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages]);

  const glassCard =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out';

  const inputClass =
    'w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/60 dark:bg-[#141A24]/90 px-3.5 py-2.5 text-sm text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35 focus:border-[#2C5282]';

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const result = await generateAiContentIdeas({
        topic: topic.trim(),
        platform,
        category,
        targetAudience: targetAudience.trim() || undefined,
        tone,
        language: settings.language,
        count: 3,
      });
      setIdeas(result.ideas);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to generate AI ideas.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (idea: AiContentIdea, idx: number) => {
    const text = `${idea.caption}\n\n${idea.hashtags.join(' ')}`.trim();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleSaveToPlanner = (idea: AiContentIdea) => {
    const timeHHMM = extractTimeHHMM(idea.recommendedTime, platform);
    addContent({
      title: idea.title,
      description: `${idea.hook} — ${idea.rationale}`.slice(0, 180),
      caption: `${idea.caption}\n\n${idea.hashtags.join(' ')}`.trim(),
      date: '2026-11-26',
      time: timeHHMM,
      platform,
      category,
      status: 'Draft',
      plannerStage: 'Ideas',
      format: idea.format,
      targetAudience: targetAudience.trim() || 'General PR & Social Audience',
    });
    setToastMsg(fmt(t.aiAssistant.addedToast, { title: idea.title }));
    window.setTimeout(() => setToastMsg(''), 3200);
  };

  const handleSchedule = (idea: AiContentIdea) => {
    const timeHHMM = extractTimeHHMM(idea.recommendedTime, platform);
    openCreateModal({
      title: idea.title,
      description: idea.hook,
      caption: `${idea.caption}\n\n${idea.hashtags.join(' ')}`.trim(),
      date: '2026-11-26',
      time: timeHHMM,
      platform,
      category,
      format: idea.format,
      status: 'Scheduled',
      targetAudience: targetAudience.trim() || 'General PR & Social Audience',
    });
  };

  const handleSendChat = async (promptText?: string) => {
    const textToSend = (promptText ?? chatInput).trim();
    if (!textToSend || chatStreaming) return;

    const historySnapshot = chatMessages.map(({ role, text }) => ({ role, text }));
    const userMsg: AiChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: textToSend,
    };
    const modelMsgId = `model-${Date.now() + 1}`;
    const placeholderModelMsg: AiChatMessage = {
      id: modelMsgId,
      role: 'model',
      text: '',
    };

    setChatMessages((prev) => [...prev, userMsg, placeholderModelMsg]);
    if (!promptText) setChatInput('');
    setChatError('');
    setChatStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAiChat({
        message: textToSend,
        history: historySnapshot,
        platform,
        category,
        language: settings.language,
        signal: controller.signal,
        onChunk: (chunkText) => {
          setChatMessages((prev) =>
            prev.map((m) =>
              m.id === modelMsgId ? { ...m, text: m.text + chunkText } : m
            )
          );
        },
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to stream response from Gemini.';
      setChatError(msg);
      setChatMessages((prev) =>
        prev.filter((m) => !(m.id === modelMsgId && m.text.trim() === ''))
      );
    } finally {
      setChatStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleCopyChat = async (msg: AiChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedChatId(msg.id);
      window.setTimeout(() => setCopiedChatId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleScheduleChatDraft = (msg: AiChatMessage) => {
    const firstLine = msg.text.split('\n').find((l) => l.trim().length > 0) ?? 'Gemini PR Draft';
    openCreateModal({
      title: firstLine.replace(/^[*#-\s]+/, '').slice(0, 80),
      caption: msg.text.slice(0, 1200),
      platform,
      category,
      date: '2026-11-26',
      time: extractTimeHHMM('', platform),
      status: 'Draft',
      targetAudience: targetAudience.trim() || 'General PR & Social Audience',
    });
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#1A202C] text-white border border-[#D69E2E]/40 px-4 py-3 text-sm font-medium shadow-xl"
        >
          <Check className="w-4 h-4 text-[#F6C453] shrink-0" />
          <span className="break-words">{toastMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <ScrollSection>
        <div className={`${glassCard} p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4`}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D69E2E]/18 border border-[#D69E2E]/45 text-[11px] font-bold text-[#975A16] dark:text-[#F6C453]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t.aiAssistant.badge}</span>
              </div>

              {aiHealth && (
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                    aiHealth.aiConfigured
                      ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#D69E2E]/14 border-[#D69E2E]/40 text-[#975A16] dark:text-[#F6C453]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      aiHealth.aiConfigured ? 'bg-emerald-500' : 'bg-[#D69E2E]'
                    }`}
                  />
                  <span className="break-words">
                    {aiHealth.aiConfigured
                      ? fmt(t.aiAssistant.statusReady, { model: aiHealth.model })
                      : t.aiAssistant.statusMissing}
                  </span>
                </div>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
              <ScrollWords
                key={`ai-title-${settings.language}`}
                text={t.aiAssistant.title}
              />
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]/85 mt-1 max-w-2xl leading-relaxed">
              {t.aiAssistant.subtitle}
            </p>
          </div>

          {/* Mode Switcher */}
          <div
            role="tablist"
            aria-label={t.aiAssistant.title}
            className="grid grid-cols-2 sm:inline-flex w-full xl:w-auto p-1 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.06] border border-[#2C5282]/16 dark:border-white/10 gap-1 shrink-0 self-start xl:self-center"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'generator'}
              onClick={() => setActiveTab('generator')}
              className={`h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === 'generator'
                  ? 'bg-[#2C5282] text-white shadow-sm'
                  : 'text-[#475569] dark:text-[#CBD5E1]/85 hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5 shrink-0" />
              {t.aiAssistant.tabGenerator}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              onClick={() => setActiveTab('chat')}
              className={`h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === 'chat'
                  ? 'bg-[#2C5282] text-white shadow-sm'
                  : 'text-[#475569] dark:text-[#CBD5E1]/85 hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              {t.aiAssistant.tabChat}
            </button>
          </div>
        </div>
      </ScrollSection>

      {activeTab === 'chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Context Sidebar for Chat */}
          <ScrollSection className="lg:col-span-4 min-w-0">
            <div className={`${glassCard} p-5 sm:p-6 space-y-4`}>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#2C5282]/12 dark:border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-4 h-4 text-[#D69E2E] shrink-0" />
                  <h2 className="text-sm font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8] truncate">
                    {t.aiAssistant.chatTitle}
                  </h2>
                </div>
                {chatMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      abortControllerRef.current?.abort();
                      setChatMessages([]);
                      setChatError('');
                      setChatStreaming(false);
                    }}
                    className="h-7 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#2C5282]/20 dark:border-white/15 text-[11px] font-semibold text-[#2C5282] dark:text-[#90CDF4] hover:border-[#D69E2E] whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    {t.aiAssistant.chatClear}
                  </button>
                )}
              </div>

              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 leading-relaxed">
                {t.aiAssistant.chatSubtitle}
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                  {t.aiAssistant.platformLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatform(p)}
                      className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
                        platform === p
                          ? 'bg-[#2C5282] text-white border-[#2C5282] shadow-sm'
                          : 'bg-[#F0F4F8]/70 dark:bg-white/[0.04] text-[#1A202C] dark:text-[#F0F4F8]/85 border-[#2C5282]/18 dark:border-white/12 hover:border-[#D69E2E]/60'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                  {t.aiAssistant.categoryLabel}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ContentCategory)}
                  className={inputClass}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="dark:bg-[#1A202C]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#2C5282]/12 dark:border-white/10">
                {t.aiAssistant.chatQuickPrompts.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={chatStreaming}
                    onClick={() => void handleSendChat(qp)}
                    className="w-full text-left p-2.5 rounded-xl border border-[#2C5282]/16 dark:border-white/12 bg-[#F0F4F8]/70 dark:bg-white/[0.04] hover:border-[#D69E2E] text-xs text-[#1A202C] dark:text-[#F0F4F8]/90 leading-snug transition-colors disabled:opacity-60"
                  >
                    “{qp}”
                  </button>
                ))}
              </div>
            </div>
          </ScrollSection>

          {/* Streaming Chat Conversation Area */}
          <div className="lg:col-span-8 min-w-0">
            <div className={`${glassCard} p-4 sm:p-6 flex flex-col min-h-[420px] sm:min-h-[480px] max-h-[72vh] lg:max-h-[680px]`}>
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {chatMessages.length === 0 ? (
                  <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#2C5282]/12 dark:bg-[#2C5282]/35 border border-[#2C5282]/25 flex items-center justify-center text-[#2C5282] dark:text-[#F6C453] mb-3">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h2 className="text-base font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                      {t.aiAssistant.chatTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4A5568] dark:text-[#CBD5E1]/75 mt-1.5 max-w-md leading-relaxed">
                      {t.aiAssistant.chatEmpty}
                    </p>
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-wrap ${
                          msg.role === 'user'
                            ? 'bg-[#2C5282] text-white shadow-sm'
                            : 'bg-[#F0F4F8] dark:bg-white/[0.06] text-[#1A202C] dark:text-[#F0F4F8] border border-[#2C5282]/15 dark:border-white/10'
                        }`}
                      >
                        {msg.text || (
                          <span className="inline-flex items-center gap-1.5 text-[#4A5568] dark:text-[#CBD5E1]">
                            <Sparkles className="w-3.5 h-3.5 animate-spin text-[#D69E2E]" />
                            {t.aiAssistant.chatStreaming}
                          </span>
                        )}

                        {msg.role === 'model' && msg.text && !chatStreaming && (
                          <div className="flex flex-wrap items-center gap-2 mt-3 pt-2 border-t border-[#2C5282]/12 dark:border-white/10">
                            <button
                              type="button"
                              onClick={() => void handleCopyChat(msg)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/[0.08] border border-[#2C5282]/18 dark:border-white/12 text-[11px] font-semibold hover:border-[#D69E2E]"
                            >
                              {copiedChatId === msg.id ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              {copiedChatId === msg.id
                                ? t.aiAssistant.copied
                                : t.aiAssistant.chatCopy}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleScheduleChatDraft(msg)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-[11px] font-bold"
                            >
                              <CalendarPlus className="w-3 h-3" />
                              {t.aiAssistant.chatUseDraft}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
                <div ref={chatBottomRef} />
              </div>

              {chatError && (
                <div className="mt-3 rounded-2xl bg-red-500/12 border border-red-400/35 p-3 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{chatError}</span>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendChat();
                }}
                className="mt-4 pt-3 border-t border-[#2C5282]/14 dark:border-white/10 flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={t.aiAssistant.chatPlaceholder}
                  disabled={chatStreaming}
                  className={`${inputClass} h-10 flex-1`}
                />
                <button
                  type="submit"
                  disabled={chatStreaming || !chatInput.trim()}
                  className="h-10 px-5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] disabled:opacity-60 text-[#1A202C] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  {chatStreaming ? t.aiAssistant.chatStreaming : t.aiAssistant.chatSend}
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
      /* Main Split Workspace */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Brief Form */}
        <ScrollSection className="lg:col-span-4 min-w-0">
          <form onSubmit={handleGenerate} className={`${glassCard} p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2 pb-2.5 border-b border-[#2C5282]/12 dark:border-white/10">
              <Wand2 className="w-4 h-4 text-[#D69E2E] shrink-0" />
              <h2 className="text-sm font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                {t.aiAssistant.briefTitle}
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.aiAssistant.topicLabel}
              </label>
              <textarea
                rows={4}
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t.aiAssistant.topicPlaceholder}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                  {t.aiAssistant.platformLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatform(p)}
                      className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
                        platform === p
                          ? 'bg-[#2C5282] text-white border-[#2C5282] shadow-sm'
                          : 'bg-[#F0F4F8]/70 dark:bg-white/[0.04] text-[#1A202C] dark:text-[#F0F4F8]/85 border-[#2C5282]/18 dark:border-white/12 hover:border-[#D69E2E]/60'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                  {t.aiAssistant.categoryLabel}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ContentCategory)}
                  className={inputClass}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="dark:bg-[#1A202C]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.aiAssistant.audienceLabel}
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder={t.aiAssistant.audiencePlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.aiAssistant.toneLabel}
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className={inputClass}
              >
                {t.aiAssistant.tones.map((item) => (
                  <option key={item} value={item} className="dark:bg-[#1A202C]">
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading || !topic.trim()}
              className="w-full py-3 px-4 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] disabled:opacity-60 text-[#1A202C] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#D69E2E]/25 transition-all duration-200 hover:-translate-y-0.5"
            >
              <Sparkles className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>
                {loading
                  ? t.aiAssistant.generatingBtn
                  : t.aiAssistant.generateBtn}
              </span>
            </button>
          </form>
        </ScrollSection>

        {/* Right Recommendations Area */}
        <div className="lg:col-span-8 min-w-0 space-y-4">
          {errorMsg && (
            <div className="rounded-2xl bg-red-500/12 border border-red-400/35 p-4 text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading ? (
            <div className={`${glassCard} p-10 flex flex-col items-center justify-center text-center min-h-[360px]`}>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                className="w-12 h-12 rounded-2xl bg-[#2C5282] text-[#F6C453] flex items-center justify-center shadow-lg mb-4"
              >
                <Sparkles className="w-6 h-6" />
              </motion.div>
              <p className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                {t.aiAssistant.generatingBtn}
              </p>
            </div>
          ) : ideas.length === 0 ? (
            <div className={`${glassCard} p-10 flex flex-col items-center justify-center text-center min-h-[360px]`}>
              <div className="w-14 h-14 rounded-2xl bg-[#2C5282]/12 dark:bg-[#2C5282]/35 border border-[#2C5282]/25 flex items-center justify-center text-[#2C5282] dark:text-[#F6C453] mb-4">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="text-base font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                {t.aiAssistant.emptyTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#4A5568] dark:text-[#CBD5E1]/75 mt-2 max-w-md leading-relaxed">
                {t.aiAssistant.emptySub}
              </p>
            </div>
          ) : (
            <ScrollStagger className="space-y-4" stagger={0.08}>
              {ideas.map((idea, idx) => (
                <ScrollItem key={`${idea.title}-${idx}`}>
                  <article className={`${glassCard} p-5 sm:p-6 space-y-4 hover:border-[#D69E2E]/60`}>
                    {/* Top Metadata Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#2C5282] text-white text-[11px] font-bold">
                        {idea.format}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E6EEF6] dark:bg-white/[0.08] text-[#1A202C] dark:text-[#F0F4F8] text-[11px] font-semibold font-mono tabular-nums">
                        <Clock3 className="w-3 h-3 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                        {idea.recommendedDay} · {idea.recommendedTime}
                      </span>
                    </div>

                    {/* Title & Hook */}
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-extrabold font-display text-[#1A202C] dark:text-[#F0F4F8] break-words [overflow-wrap:anywhere]">
                        {idea.title}
                      </h3>
                      <div className="mt-2 p-3 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/14 dark:border-white/10">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#2C5282] dark:text-[#F6C453]">
                          {t.aiAssistant.hookLabel}
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-[#1A202C] dark:text-[#F0F4F8] mt-0.5 break-words [overflow-wrap:anywhere]">
                          “{idea.hook}”
                        </p>
                      </div>
                    </div>

                    {/* Caption + Hashtags */}
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#4A5568] dark:text-[#CBD5E1]/75 mb-1">
                        {t.aiAssistant.captionLabel}
                      </div>
                      <p className="text-xs sm:text-sm text-[#1A202C] dark:text-[#F0F4F8]/90 whitespace-pre-line leading-relaxed break-words [overflow-wrap:anywhere]">
                        {idea.caption}
                      </p>
                      {idea.hashtags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2.5">
                          {idea.hashtags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-md bg-[#2C5282]/10 dark:bg-[#2C5282]/35 text-[#2C5282] dark:text-[#90CDF4] text-[11px] font-semibold break-all"
                            >
                              {tag.startsWith('#') ? tag : `#${tag}`}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Strategic Rationale */}
                    <div className="pt-3 border-t border-[#2C5282]/12 dark:border-white/10 text-xs leading-relaxed">
                      <span className="font-bold text-[#2C5282] dark:text-[#F6C453]">
                        {t.aiAssistant.rationaleLabel}:{' '}
                      </span>
                      <span className="text-[#4A5568] dark:text-[#CBD5E1]/80">
                        {idea.rationale}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => void handleCopy(idea, idx)}
                        className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8] dark:bg-white/[0.06] hover:border-[#D69E2E] text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedIdx === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {copiedIdx === idx
                          ? t.aiAssistant.copied
                          : t.aiAssistant.copyCaption}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveToPlanner(idea)}
                        className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <KanbanSquare className="w-3.5 h-3.5 shrink-0" />
                        {t.aiAssistant.addToPlanner}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSchedule(idea)}
                        className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                        {t.aiAssistant.scheduleBtn}
                      </button>
                    </div>
                  </article>
                </ScrollItem>
              ))}
            </ScrollStagger>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
