
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Chatbot.css";

const API_URL = "/api/chatbot";

function Chatbot() {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm your YouTube Assistant. How can I help you?",
      recommendations: [],
    },
  ]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const userMessage = message.trim();

    if (!userMessage || loading) return;

    const updatedMessages = [
      ...messages,
      { role: "user", content: userMessage },
    ];

    setMessages(updatedMessages);
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          history: messages.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: data.reply,
          recommendations: data.recommendations || [],
        },
      ]);
    } catch (error) {
      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: error.message || "Unable to connect. Please try again.",
          recommendations: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chatbot-container">
      {isOpen && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <div>
              <h3>YouTube Assistant</h3>
              <p>Ask me about YouTube</p>
            </div>

            <button onClick={() => setIsOpen(false)}>×</button>
          </div>

          <div className="chatbot-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={
                  item.role === "user" ? "user-message" : "bot-message"
                }
              >
                <div>{item.content}</div>

                {item.recommendations?.length > 0 && (
                  <div className="chatbot-recommendations">
                    <h4>Recommended Videos</h4>

                    {item.recommendations.map((video) => (
                      <button
                        key={video._id}
                        className="chatbot-video-card"
                        onClick={() => {
                          setIsOpen(false);
                          navigate(`/watch/${video._id}`);
                        }}
                      >
                        <strong>{video.title}</strong>
                        <span>
                          {video.description || "No description available."}
                        </span>
                        <small>Click to watch →</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && <div className="bot-message">Typing...</div>}
          </div>

          <form className="chatbot-input" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Ask something..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={loading}
            />

            <button type="submit" disabled={loading || !message.trim()}>
              ➤
            </button>
          </form>
        </div>
      )}

      <button
        className="chatbot-toggle"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label="Open AI chatbot"
      >
        {isOpen ? "×" : "💬"}
      </button>
    </div>
  );
}

export default Chatbot;
