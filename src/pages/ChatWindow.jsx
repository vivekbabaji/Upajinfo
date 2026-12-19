
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import "./ChatWindow.css";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

function ChatWindow() {
  const { userId, chatId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [contactName, setContactName] = useState(location.state?.farmerName || "");
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadConversation() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("access_token");
        if (!token) {
          throw new Error("Please login to start a conversation.");
        }

        if (userId) {
          const response = await fetch(`${API_BASE_URL}/api/chats`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ user_id: userId }),
          });
          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.message || "Unable to start this conversation.");
          }

          if (!cancelled) {
            navigate(`/chat/${result.chat_id}`, {
              replace: true,
              state: location.state,
            });
          }
          return;
        }

        if (!chatId) {
          throw new Error("Conversation not found.");
        }

        const response = await fetch(`${API_BASE_URL}/api/chats/${chatId}/messages`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load messages.");
        }

        if (!cancelled) {
          setMessages(result.messages);
          setContactName(result.other_user?.name || "Your conversation");
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load this conversation."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadConversation();

    return () => {
      cancelled = true;
    };
  }, [chatId, location.state, navigate, userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSubmit(event) {
    event.preventDefault();
    const content = message.trim();
    if (!content || !chatId || isSending) {
      return;
    }

    setError("");
    setIsSending(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(`${API_BASE_URL}/api/chats/${chatId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Message could not be sent.");
      }

      setMessages((currentMessages) => [...currentMessages, result.message]);
      setMessage("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Message could not be sent."
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <main className="chat-window">
      <header className="chat-header">
        <Link to="/chats" className="chat-back-link">← Chats</Link>
        <div>
          <h1>{contactName || "Chat with Farmer"}</h1>
          {location.state?.productName && <p>Product: {location.state.productName}</p>}
        </div>
      </header>

      {error && <p className="chat-error" role="alert">{error}</p>}

      <section className="messages-container" aria-live="polite" aria-label="Messages">
        {loading ? (
          <p className="chat-status">Loading conversation...</p>
        ) : messages.length === 0 ? (
          <div className="empty-chat">
            <h2>Start a conversation</h2>
            <p>Send your first message to {contactName || "this farmer"}.</p>
          </div>
        ) : (
          <>
            {messages.map((item) => (
              <article
                className={`chat-message${item.is_mine ? " chat-message-mine" : ""}`}
                key={item.id}
              >
                <p>{item.content}</p>
                <small>{item.is_mine ? "You" : contactName}</small>
              </article>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </section>

      <form className="message-input" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="chat-message">Message</label>
        <input
          id="chat-message"
          type="text"
          placeholder="Type your message..."
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          disabled={loading || !chatId || isSending}
        />
        <button type="submit" disabled={loading || !chatId || !message.trim() || isSending}>
          {isSending ? "Sending..." : "Send"}
        </button>
      </form>
    </main>
  );
}

export default ChatWindow;
