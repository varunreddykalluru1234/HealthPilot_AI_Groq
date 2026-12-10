import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Brain, Send, Sparkles, MessageSquare, Info, Lightbulb,
  ChevronRight, Trash2, Zap, AlertCircle, Copy, Check, User,
  FileText, Pill, Activity, UserCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useRouter } from '@/context/RouterContext';
import { Badge } from '@/components/ui/Badge';
import { uid, formatDateTime } from '@/utils/helpers';
import { askHealthCopilot, type AIContext } from '@/services/aiService';
import {
  askGroqCopilotStream,
  isGroqAvailable,
  type GroqContext,
  type GroqHistoryMessage,
} from '@/services/groqService';
import type { ChatMessage } from '@/types';
import { ChatMessageContent } from '@/components/chat/ChatMessageContent';

const suggestedQuestions = [
  'Explain my latest report.',
  'What changed from my previous report?',
  'Summarize my health records.',
  'What should I discuss with my doctor?',
  'What reminders do I have?',
  'Summarize my recent health journey.',
];

function loadAiPrefs() {
  try {
    const stored = localStorage.getItem('hp-aiPrefs');
    return stored
      ? JSON.parse(stored)
      : { detailedExplanations: true, suggestedQuestions: true, generalInfo: true };
  } catch {
    return { detailedExplanations: true, suggestedQuestions: true, generalInfo: true };
  }
}

function toGroqHistory(messages: ChatMessage[]): GroqHistoryMessage[] {
  return messages
    .filter((m) => m.content.trim())
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));
}

export function CopilotPage() {
  const { state, dispatch, isDemo } = useApp();
  const { navigate } = useRouter();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [groqError, setGroqError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const aiPrefs = loadAiPrefs();

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const groqEnabled = isGroqAvailable();
  const messages = state.conversations;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, streamingText]);

  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const handleSend = useCallback((question?: string) => {
    const q = question ?? input.trim();
    if (!q || isTyping) return;

    const userMsg: ChatMessage = {
      id: uid('msg-'),
      role: 'user',
      content: q,
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_CHAT_MESSAGE', message: userMsg });
    setInput('');
    setIsTyping(true);
    setStreamingText('');
    setGroqError(null);

    if (groqEnabled) {
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      const groqCtx: GroqContext = {
        profile: state.profile,
        measurements: state.measurements,
        reports: state.reports,
        medications: state.medications,
        reminders: state.reminders,
        goals: state.goals,
      };

      const history = toGroqHistory(messages);

      askGroqCopilotStream(
        q,
        history,
        groqCtx,
        (chunk) => setStreamingText((prev) => prev + chunk),
        (full) => {
          const assistantMsg: ChatMessage = {
            id: uid('msg-'),
            role: 'assistant',
            content: full,
            basedOnData: ['Groq AI', `${state.reports.length} Report(s)`, 'Your Health Profile'],
            timestamp: new Date().toISOString(),
          };
          dispatch({ type: 'ADD_CHAT_MESSAGE', message: assistantMsg });
          setStreamingText('');
          setIsTyping(false);
        },
        (err) => {
          console.error('[Groq]', err);
          setGroqError(err.message);
          setStreamingText('');

          const context: AIContext = {
            profile: state.profile,
            measurements: state.measurements,
            reports: state.reports,
            medications: state.medications,
            reminders: state.reminders,
            goals: state.goals,
            isDemo,
          };
          const fallback = askHealthCopilot(q, context);
          const assistantMsg: ChatMessage = {
            id: uid('msg-'),
            role: 'assistant',
            content: fallback.content,
            basedOnData: fallback.basedOnData,
            generalInfo: fallback.generalInfo,
            suggestedQuestions: fallback.suggestedQuestions,
            timestamp: new Date().toISOString(),
          };
          dispatch({ type: 'ADD_CHAT_MESSAGE', message: assistantMsg });
          setIsTyping(false);
        },
        ctrl.signal,
      );
    } else {
      setTimeout(() => {
        const context: AIContext = {
          profile: state.profile,
          measurements: state.measurements,
          reports: state.reports,
          medications: state.medications,
          reminders: state.reminders,
          goals: state.goals,
          isDemo,
        };
        const response = askHealthCopilot(q, context);
        const assistantMsg: ChatMessage = {
          id: uid('msg-'),
          role: 'assistant',
          content: response.content,
          basedOnData: response.basedOnData,
          generalInfo: response.generalInfo,
          suggestedQuestions: response.suggestedQuestions,
          timestamp: new Date().toISOString(),
        };
        dispatch({ type: 'ADD_CHAT_MESSAGE', message: assistantMsg });
        setIsTyping(false);
      }, 800 + Math.random() * 600);
    }
  }, [input, isTyping, groqEnabled, messages, state, dispatch, isDemo]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    abortRef.current?.abort();
    setStreamingText('');
    setIsTyping(false);
    dispatch({ type: 'CLEAR_CONVERSATIONS' });
  };

  return (
    <div className="flex flex-col w-full min-w-0 h-[calc(100dvh-12rem)] sm:h-[calc(100dvh-9.5rem)] lg:h-[calc(100dvh-7.5rem)]">
      {/* Assistant Header & Context Bar */}
      <div className="mb-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center shadow-sm shadow-blue-600/20 flex-shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-heading text-lg sm:text-xl font-bold text-[#0F172A]">AI Health Assistant</h1>
                {groqEnabled ? (
                  <Badge variant="blue" icon={<Zap className="w-3 h-3" />}>Groq AI Live</Badge>
                ) : (
                  isDemo && <Badge variant="amber" icon={<Sparkles className="w-3 h-3" />}>Demo AI Mode</Badge>
                )}
              </div>
              <p className="text-xs text-[#64748B] truncate">
                Grounded in your personal medical reports, vitals, and medications
              </p>
            </div>
          </div>

          {messages.length > 0 && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#64748B] hover:text-[#EF4444] hover:border-red-200 hover:bg-red-50/40 transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear chat
            </button>
          )}
        </div>

        {/* Medical Report Context Indicators */}
        <div className="flex items-center gap-2 flex-wrap px-3 py-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mr-1">Active Context:</span>
          <button
            onClick={() => navigate('reports')}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] hover:bg-blue-100/70 transition-colors cursor-pointer"
          >
            <FileText className="w-3 h-3" />
            {state.reports.length} Medical Report{state.reports.length === 1 ? '' : 's'}
          </button>
          <button
            onClick={() => navigate('medications')}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F0FDFA] text-[#0F766E] border border-[#CCFBF1] hover:bg-teal-100/70 transition-colors cursor-pointer"
          >
            <Pill className="w-3 h-3" />
            {state.medications.length} Medication{state.medications.length === 1 ? '' : 's'}
          </button>
          <button
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-[#0F172A] border border-slate-200 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <Activity className="w-3 h-3 text-[#0EA5A4]" />
            {state.measurements.length} Vital Reading{state.measurements.length === 1 ? '' : 's'}
          </button>
          {state.profile && (
            <button
              onClick={() => navigate('profile')}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-[#16A34A] border border-green-200/80 hover:bg-green-100/70 transition-colors cursor-pointer"
            >
              <UserCheck className="w-3 h-3" />
              Profile Synced
            </button>
          )}
        </div>
      </div>

      {groqError && (
        <div className="flex items-start gap-2 p-3 mb-3 bg-amber-50 rounded-xl border border-amber-200">
          <AlertCircle className="w-4 h-4 text-[#F59E0B] flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-800">Groq AI unavailable — using local AI fallback</p>
            <p className="text-xs text-amber-700 mt-0.5">{groqError}</p>
          </div>
        </div>
      )}

      {/* Main Chat Container */}
      <div className="flex-1 min-h-0 flex flex-col bg-white rounded-2xl shadow-card border border-slate-200/80 overflow-hidden">
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-6 space-y-4">
          {messages.length === 0 && !isTyping && (
            <div className="flex flex-col items-center justify-center h-full text-center py-8 px-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center mb-4 shadow-md shadow-blue-600/20">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="font-heading font-bold text-[#0F172A] text-lg mb-1.5">
                How can I help you understand your health today?
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] max-w-md mb-6 leading-relaxed">
                {groqEnabled
                  ? 'I analyze your uploaded medical reports, vitals, and medications in real time to give clear explanations and doctor visit questions.'
                  : 'I can explain your reports, summarize your records, track changes, and suggest questions for your doctor based on your data.'}
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5 w-full max-w-xl">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => handleSend(q)}
                    className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs sm:text-sm font-medium text-[#0F172A] hover:border-[#2563EB]/50 hover:bg-[#EFF6FF]/60 hover:text-[#2563EB] transition-all text-left cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
                    <span className="truncate">{q}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center shadow-xs flex-shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
              )}

              <div className="max-w-[88%] sm:max-w-[80%] min-w-0 break-words">
                {msg.role === 'user' ? (
                  <div className="bg-[#2563EB] text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm shadow-blue-600/15">
                    <p className="text-[14.5px] leading-relaxed whitespace-pre-line font-medium">{msg.content}</p>
                    <p className="text-[10px] text-blue-100 mt-1 text-right">{formatDateTime(msg.timestamp)}</p>
                  </div>
                ) : (
                  <div className="bg-slate-50/70 rounded-2xl rounded-tl-sm p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-xs text-[#0F172A]">HealthPilot Assistant</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] font-semibold">
                          AI
                        </span>
                      </div>
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="flex items-center gap-1 text-[11px] font-semibold text-[#64748B] hover:text-[#2563EB] transition-colors px-2 py-0.5 rounded-md hover:bg-white cursor-pointer"
                        title="Copy response"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#16A34A]" />
                            <span className="text-[#16A34A]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <ChatMessageContent content={msg.content} />

                    {msg.basedOnData && msg.basedOnData.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200/70">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">Context used</p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.basedOnData.map((s, i) => <Badge key={i} variant="teal">{s}</Badge>)}
                        </div>
                      </div>
                    )}

                    {aiPrefs.generalInfo && msg.generalInfo && (
                      <div className="pt-2.5 border-t border-slate-200/70">
                        <p className="text-xs font-semibold text-[#2563EB] mb-1 flex items-center gap-1">
                          <Info className="w-3.5 h-3.5" /> General health information
                        </p>
                        <p className="text-xs text-[#334155] leading-relaxed bg-[#EFF6FF]/60 p-2.5 rounded-xl border border-[#DBEAFE]">
                          {msg.generalInfo}
                        </p>
                      </div>
                    )}

                    {aiPrefs.suggestedQuestions && msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200/70">
                        <p className="text-xs font-semibold text-amber-700 mb-1.5 flex items-center gap-1">
                          <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B]" /> Questions to discuss with your doctor
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestedQuestions.map((q, i) => (
                            <button
                              key={i}
                              onClick={() => handleSend(q)}
                              disabled={isTyping}
                              className="flex items-start gap-1.5 text-xs text-[#0F172A] bg-amber-50/70 border border-amber-200/80 rounded-xl px-2.5 py-1.5 hover:border-[#F59E0B] hover:bg-amber-100/60 transition-all disabled:opacity-50 text-left cursor-pointer"
                            >
                              <ChevronRight className="w-3 h-3 text-[#F59E0B] flex-shrink-0 mt-0.5" />
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="text-[11px] text-[#64748B] pt-1">{formatDateTime(msg.timestamp)}</p>
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-200 text-[#0F172A] flex items-center justify-center shadow-2xs flex-shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isTyping && streamingText && (
            <div className="flex items-start gap-3 justify-start animate-fade-in">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center shadow-xs flex-shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="max-w-[88%] sm:max-w-[80%] min-w-0 break-words bg-slate-50/70 rounded-2xl rounded-tl-sm p-4 sm:p-5 border border-[#DBEAFE] shadow-2xs space-y-2">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
                  <span className="font-heading font-bold text-xs text-[#0F172A]">HealthPilot Assistant</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] font-semibold animate-pulse">
                    Generating…
                  </span>
                </div>
                <div>
                  <ChatMessageContent content={streamingText} />
                  <span className="inline-block w-2 h-4 bg-[#2563EB] animate-pulse rounded-sm ml-1 align-middle" />
                </div>
              </div>
            </div>
          )}

          {isTyping && !streamingText && (
            <div className="flex items-start gap-3 justify-start animate-fade-in">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center shadow-xs flex-shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="bg-slate-50 rounded-2xl rounded-tl-sm px-4 py-3 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-[#2563EB] rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
                  <div className="w-2 h-2 bg-[#0EA5A4] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-2 bg-[#2563EB] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                  <span className="text-xs text-[#64748B] ml-2 font-medium">Reviewing your records…</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Composer */}
        <div className="border-t border-slate-200/80 bg-slate-50/50 p-3.5 sm:p-4">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={groqEnabled ? 'Ask AI Health Assistant about your reports, vitals, or medications…' : 'Ask about your health information…'}
              rows={1}
              className="flex-1 resize-none input-base max-h-32 bg-white"
              style={{ minHeight: '44px' }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isTyping}
              className="w-11 h-11 rounded-xl bg-[#2563EB] text-white flex items-center justify-center hover:bg-[#1D4ED8] transition-all shadow-sm shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 cursor-pointer active:scale-[0.97]"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-[#64748B] mt-2 text-center">
            HealthPilot AI explains your recorded data and is not a substitute for professional medical advice.
          </p>
        </div>
      </div>
    </div>
  );
}
