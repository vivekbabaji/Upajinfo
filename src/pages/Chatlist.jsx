
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ChatWindow.css";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

function ChatList() {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    fetchChats();
  }, []);

  async function fetchChats() {
    try {
      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `${API_BASE_URL}/api/chats`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load chats");
      }

      setChats(result.chats || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openChat(chatId) {
    navigate(`/chat/${chatId}`);
  }

  if (loading) {
    return <p>Loading chats...</p>;
  }

  if (error) {
    return <p className="chat-error">{error}</p>;
  }

  return (
    <div className="chat-list-page">

      <div className="chat-list-header">
        <h2>My Chats</h2>
        <p>Connect with farmers and buyers.</p>
      </div>

      {chats.length === 0 ? (
        <div className="empty-chats">
          <h3>No conversations yet</h3>
          <p>Your conversations will appear here.</p>
        </div>
      ) : (
        <div className="chat-list">

          {chats.map((chat) => (
            <div
              key={chat.id}
              className="chat-list-item"
              onClick={() => openChat(chat.id)}
            >
              <div className="chat-avatar">
                {chat.other_user?.name?.charAt(0).toUpperCase() || "U"}
              </div>

              <div className="chat-info">
                <h3>{chat.other_user?.name || "Unknown User"}</h3>

                <p>
                  {chat.last_message || "Start a conversation"}
                </p>
              </div>

              <div className="chat-meta">
                <span>
                  {chat.last_message_time || ""}
                </span>

                {chat.unread_count > 0 && (
                  <span className="unread-count">
                    {chat.unread_count}
                  </span>
                )}
              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  );
}

export default ChatList;
