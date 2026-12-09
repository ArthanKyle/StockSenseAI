import { useState, useRef, useEffect } from "react";
import apiClient from "../lib/api-client";

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string;
}

interface AIChatPanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function AIChatPanel({ isOpen, onToggle }: AIChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      text: "Hello! I am your inventory assistant. How can I help you today?",
      isUser: false,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const MAX_CHARS = 1000;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      isUser: true,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiClient.post<{ response: string }>("/ai/ask", {
        question: inputValue,
      });

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.data.response,
        isUser: false,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      const isUnauthorized = err instanceof Error && (err as { response?: { status?: number } }).response?.status === 401;
      if (isUnauthorized) {
        window.location.href = "/login";
        return;
      }
      setError("Failed to get response. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="ai-chat-panel">
      <div className="ai-chat-header">
        <h3>AI Assistant</h3>
        <button className="ai-chat-toggle" onClick={onToggle}>
          ✕
        </button>
      </div>
      <div className="ai-chat-messages">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`ai-chat-message ${msg.isUser ? "ai-chat-message-user" : "ai-chat-message-ai"}`}
          >
            <span className="ai-chat-message-text">{msg.text}</span>
            <span className="ai-chat-message-time">
              {new Date(msg.timestamp).toLocaleTimeString()}
            </span>
          </div>
        ))}
        {isLoading && (
          <div className="ai-chat-message ai-chat-message-ai ai-chat-message-loading">
            <span className="spinner">Thinking...</span>
          </div>
        )}
        {error && (
          <div className="ai-chat-message ai-chat-message-error">
            <span className="ai-chat-message-text">{error}</span>
            <button className="ai-chat-retry" onClick={() => setError(null)}>
              Retry
            </button>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form className="ai-chat-input-form" onSubmit={handleSubmit}>
        <div className="ai-chat-input-container">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about your inventory..."
            maxLength={MAX_CHARS}
            className="ai-chat-input"
            disabled={isLoading}
          />
          <span className="ai-chat-char-counter">
            {inputValue.length}/{MAX_CHARS}
          </span>
        </div>
        <button
          type="submit"
          className="ai-chat-send"
          disabled={!inputValue.trim() || isLoading}
        >
          Send
        </button>
      </form>
    </div>
  );
}

export default AIChatPanel;

