import { useState, type FormEvent } from "react";
import { sendAssistantMessage, type ChatMessage } from "../api/assistant";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";

const SUGGESTED_PROMPTS = [
  "Suggest a 3-day itinerary for my next trip",
  "What should I pack for a week in Iceland?",
  "Find a cheaper alternative to Paris in spring",
];

function newConversationId(): string {
  return crypto.randomUUID();
}

/**
 * AI chat panel for the Tripwise Assistant, an LLM-powered travel agent.
 * Each prompt the user sends goes to the Tripwise API with the conversation so
 * far; the assistant's reply is appended when the API answers.
 */
export function AssistantPanel({ onClose }: { onClose: () => void }) {
  const { user, account } = useAuth();
  const [conversationId, setConversationId] = useState(newConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (text: string, promptSource: "typed" | "suggested") => {
    const prompt = text.trim();
    if (prompt === "" || thinking) return;
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", content: prompt };
    const conversation = [...messages, userMessage];
    setMessages(conversation);
    setDraft("");
    setError(null);
    setThinking(true);
    // Shared details for the assistant_response_completed Track Event. The prompt text itself
    // is only sent when it's one of the fixed suggested prompts.
    const startedAt = performance.now();
    const responseDetails = {
      conversationId,
      turnNumber: conversation.filter((message) => message.role === "user").length,
      promptSource,
      suggestedPrompt: promptSource === "suggested" ? prompt : "",
      promptLength: prompt.length,
      accountPlan: account?.plan ?? "unknown",
      userRole: user?.role ?? "unknown",
    };
    try {
      const reply = await sendAssistantMessage(conversationId, conversation);
      setMessages((current) => [...current, reply.message]);
      // Tracks that the AI assistant answered the prompt.
      window.pendo?.track("assistant_response_completed", {
        ...responseDetails,
        outcome: "success",
        replyLength: reply.message.content.length,
        latencyMs: Math.round(performance.now() - startedAt),
      });
    } catch (e) {
      setError((e as Error).message);
      // Tracks that the AI assistant call failed (errorStatus 0 means no HTTP response).
      window.pendo?.track("assistant_response_completed", {
        ...responseDetails,
        outcome: "error",
        latencyMs: Math.round(performance.now() - startedAt),
        errorStatus: e instanceof ApiError ? e.status : 0,
      });
    } finally {
      setThinking(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft, "typed");
  };

  const startNewChat = () => {
    setConversationId(newConversationId());
    setMessages([]);
    setError(null);
  };

  return (
    <aside className="assistant" aria-label="Tripwise Assistant">
      <header>
        <h2>Tripwise Assistant</h2>
        <div>
          <button type="button" className="secondary" onClick={startNewChat}>
            New chat
          </button>
          <button type="button" className="secondary" onClick={onClose} aria-label="Close assistant">
            ✕
          </button>
        </div>
      </header>

      <ol className="messages" aria-live="polite">
        {messages.length === 0 && (
          <li className="hint">
            Ask me anything about planning a trip.
            <div className="suggestions">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button key={prompt} type="button" className="secondary" onClick={() => void send(prompt, "suggested")}>
                  {prompt}
                </button>
              ))}
            </div>
          </li>
        )}
        {messages.map((message) => (
          <li key={message.id} className={`message ${message.role}`}>
            {message.content}
          </li>
        ))}
        {thinking && <li className="message assistant">Thinking…</li>}
      </ol>

      {error && <p className="error">{error}</p>}

      <form onSubmit={submit}>
        <label className="sr-only" htmlFor="assistant-input">
          Message the assistant
        </label>
        <textarea
          id="assistant-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message the assistant"
          rows={2}
        />
        <button type="submit" disabled={draft.trim() === "" || thinking}>
          Send
        </button>
      </form>
    </aside>
  );
}
