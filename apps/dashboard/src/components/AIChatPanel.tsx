import { X, Send, MessageSquare, AlertCircle } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../store/authStore";
import axios from "axios";

interface Message {
  id: string;
  text: string;
  sender: "user" | "ai";
  timestamp: Date;
}

interface AIChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AIChatPanel({ isOpen, onClose }: AIChatPanelProps) {
  const { token } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hello! I'm your StockSense AI assistant. How can I help you with your inventory today?",
      sender: "ai",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, error]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading || !token) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);
    setError(null);

    try {
      const response = await axios.post(
        "/api/ai/ask",
        { question: inputValue },
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 30000,
        }
      );

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.data.answer || "I couldn't process your request. Please try again.",
        sender: "ai",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      setError("Failed to get response. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="ai-chat-panel-overlay" onClick={onClose}>
      <div
        className="ai-chat-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="AI Copilot"
      >
        <div className="ai-chat-header">
          <div className="ai-chat-title">
            <MessageSquare size={20} className="ai-chat-icon" />
            <h2 className="ai-chat-heading">StockSense AI</h2>
          </div>
          <button onClick={onClose} className="ai-chat-close-btn">
            <X size={20} />
          </button>
        </div>

        <div className="ai-chat-messages">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`ai-message ai-message-${message.sender}`}
            >
              <div className="ai-message-content">
                <p className="ai-message-text">{message.text}</p>
                <time className="ai-message-time">
                  {message.timestamp.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </div>
            </div>
          ))}
          {error && (
            <div className="ai-message ai-message-error">
              <div className="ai-message-content">
                <div className="ai-message-error-content">
                  <AlertCircle size={16} className="ai-message-error-icon" />
                  <span className="ai-message-error-text">{error}</span>
                </div>
                <button
                  onClick={handleSendMessage}
                  className="ai-message-error-retry"
                >
                  Retry
                </button>
              </div>
            </div>
          )}
          {isLoading && (
            <div className="ai-message ai-message-ai ai-message-loading">
              <div className="ai-message-content">
                <div className="ai-message-loading-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="ai-chat-input-area">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about inventory, forecasts, or sales..."
            className="ai-chat-input"
            rows={1}
            maxLength={1000}
          />
          <div className="ai-chat-input-actions">
            <span className="ai-chat-char-count">
              {inputValue.length}/1000
            </span>
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="ai-chat-send-btn"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}