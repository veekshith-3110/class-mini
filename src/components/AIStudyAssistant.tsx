import { useState, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Send, Bot, User, Sparkles, ChevronDown, Trash2, Copy, Check } from "lucide-react";
import { toast } from "sonner";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  onBack: () => void;
}

const MODELS = [
  { id: "openai/gpt-4o-mini", label: "GPT-4o Mini", badge: "Fast" },
  { id: "anthropic/claude-sonnet-4.5", label: "Claude Sonnet 4.5", badge: "Smart" },
  { id: "x-ai/grok-4.1-fast", label: "Grok 4.1 Fast", badge: "Quick" },
  { id: "deepseek/deepseek-v3.2", label: "DeepSeek V3.2", badge: "Deep" },
  { id: "google/gemini-3.1-pro-preview", label: "Gemini 3.1 Pro", badge: "Multi" },
];

const SYSTEM_PROMPT = `You are an AI Study Assistant for students and teachers. You help with:
- Explaining academic concepts clearly
- Answering subject-specific questions (math, science, history, literature, etc.)
- Helping with assignments and homework
- Summarizing topics and creating study notes
- Generating quiz questions on any topic
- Providing step-by-step problem solving

Be concise, accurate, and educational. Use markdown formatting for clarity (bold, lists, code blocks where appropriate).`;

const SUGGESTIONS = [
  "Explain Newton's laws of motion",
  "Help me understand photosynthesis",
  "What are the causes of World War I?",
  "Solve: 2x² + 5x - 3 = 0",
  "Summarize the French Revolution",
  "Generate 5 quiz questions on Python basics",
];

export const AIStudyAssistant = ({ onBack }: Props) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text?: string) => {
    const userText = (text ?? input).trim();
    if (!userText || loading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: userText }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const completion = await (supabase as any).ai.chat.completions.create({
        model: selectedModel,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...newMessages.map((m) => ({ role: m.role, content: m.content })),
        ],
        temperature: 0.7,
        maxTokens: 1500,
      });

      const reply = completion.choices?.[0]?.message?.content ?? "No response received.";
      setMessages([...newMessages, { role: "assistant", content: reply }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "AI request failed";
      toast.error(msg);
      // Remove the user message on failure so they can retry
      setMessages(messages);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const copyMessage = async (content: string, idx: number) => {
    await navigator.clipboard.writeText(content);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const clearChat = () => {
    setMessages([]);
    toast.success("Chat cleared");
  };

  const currentModel = MODELS.find((m) => m.id === selectedModel) ?? MODELS[0];

  // Simple markdown-ish renderer: bold, code blocks, inline code, lists
  const renderContent = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, i) => {
      // Code block start/end handled inline — just render as pre for simplicity
      if (line.startsWith("```")) return <div key={i} className="my-1 border-t border-border/40" />;
      if (line.startsWith("# ")) return <p key={i} className="font-bold text-base mt-2">{line.slice(2)}</p>;
      if (line.startsWith("## ")) return <p key={i} className="font-bold text-sm mt-2">{line.slice(3)}</p>;
      if (line.startsWith("- ") || line.startsWith("* ")) {
        return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>;
      }
      if (/^\d+\. /.test(line)) {
        return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\. /, ""))}</li>;
      }
      if (line === "") return <br key={i} />;
      return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>;
    });
  };

  const formatInline = (text: string) => {
    // Bold **text**
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return <code key={i} className="bg-muted px-1 py-0.5 rounded text-xs font-mono">{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="gradient-primary py-4 px-4 shrink-0">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 rounded-xl bg-primary-foreground/10 hover:bg-primary-foreground/20 transition-colors">
              <ArrowLeft className="w-4 h-4 text-primary-foreground" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-bold text-primary-foreground">AI Study Assistant</h1>
              <p className="text-primary-foreground/60 text-xs">Powered by InsForge AI Gateway</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Model picker */}
            <div className="relative">
              <button
                onClick={() => setShowModelPicker(!showModelPicker)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-foreground/10 hover:bg-primary-foreground/20 transition-colors text-primary-foreground text-xs font-medium"
              >
                <Sparkles className="w-3 h-3" />
                {currentModel.label}
                <ChevronDown className="w-3 h-3" />
              </button>
              {showModelPicker && (
                <div className="absolute right-0 top-full mt-1 w-56 bg-card border border-border rounded-2xl shadow-xl z-50 overflow-hidden">
                  {MODELS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => { setSelectedModel(m.id); setShowModelPicker(false); }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-secondary/60 transition-colors text-left
                        ${m.id === selectedModel ? "bg-primary/10 text-primary font-semibold" : "text-foreground"}`}
                    >
                      {m.label}
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground font-medium">{m.badge}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {messages.length > 0 && (
              <button onClick={clearChat} className="p-2 rounded-xl bg-primary-foreground/10 hover:bg-primary-foreground/20 transition-colors">
                <Trash2 className="w-4 h-4 text-primary-foreground" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-4">

          {messages.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Bot className="w-8 h-8 text-primary-foreground" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Ask me anything academic</h2>
              <p className="text-muted-foreground text-sm mb-8">I can explain concepts, solve problems, generate quizzes, and more.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-left px-4 py-3 rounded-2xl border border-border bg-card hover:border-primary/40 hover:bg-primary/5 transition-all text-sm text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-xl gradient-primary flex items-center justify-center shrink-0 mt-1 shadow">
                  <Bot className="w-4 h-4 text-primary-foreground" />
                </div>
              )}
              <div className={`group relative max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === "user"
                  ? "gradient-primary text-primary-foreground rounded-tr-sm"
                  : "bg-card border border-border text-foreground rounded-tl-sm"
              }`}>
                {msg.role === "assistant" ? (
                  <div className="space-y-0.5">{renderContent(msg.content)}</div>
                ) : (
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                )}
                {msg.role === "assistant" && (
                  <button
                    onClick={() => copyMessage(msg.content, idx)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg bg-secondary hover:bg-secondary/80"
                  >
                    {copiedIdx === idx ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
                  </button>
                )}
              </div>
              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-xl bg-secondary border border-border flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4 text-foreground" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl gradient-primary flex items-center justify-center shrink-0 mt-1 shadow">
                <Bot className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center h-5">
                  <div className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-border bg-card/80 backdrop-blur-sm px-4 py-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex gap-3 items-end bg-background border border-border rounded-2xl px-4 py-3 focus-within:border-primary/50 transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question… (Enter to send, Shift+Enter for new line)"
              rows={1}
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 resize-none focus:outline-none max-h-32"
              style={{ minHeight: "24px" }}
              onInput={(e) => {
                const t = e.currentTarget;
                t.style.height = "auto";
                t.style.height = Math.min(t.scrollHeight, 128) + "px";
              }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="shrink-0 w-9 h-9 gradient-primary rounded-xl flex items-center justify-center disabled:opacity-40 hover:opacity-90 transition-opacity shadow"
            >
              <Send className="w-4 h-4 text-primary-foreground" />
            </button>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-2">
            Using <span className="font-medium text-foreground">{currentModel.label}</span> · InsForge AI Gateway
          </p>
        </div>
      </div>
    </div>
  );
};
