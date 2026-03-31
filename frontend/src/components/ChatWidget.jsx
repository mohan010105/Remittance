import { useState, useEffect, useRef } from 'react';

export default function ChatWidget({ user }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: '👋 Welcome to MJM IntelliPay! I am MJM IntelliPay Bot. How can I assist you today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  // Use the generated avatar image
  const aiAvatar = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/dream-world/132.svg"; // Fallback placeholder if needed, but I'll use a local path in instructions if possible. Actually, I'll just use a styled div with an icon for better reliability in a hackathon.

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch('/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user?.id || 'guest',
          message: userMsg
        })
      });
      if (!res.ok) throw new Error('API down');
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm experiencing a high volume of requests. Please try again or check our Help Center!" }]);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { label: "💳 Balance", query: "Balance checking" },
    { label: "🕒 History", query: "Transaction history" },
    { label: "📍 ATMs", query: "Find ATM near me" },
    { label: "📑 Track", query: "Track transfer" },
    { label: "❌ Cancel", query: "Cancel transfer" },
    { label: "🌍 Countries", query: "Support countries" },
    { label: "💰 Refund", query: "Refund status" },
    { label: "❓ Fees", query: "What are the fees?" }
  ];

  const robotImg = "/assets/robot_avatar.png";

  return (
    <div className={`chat-wrapper ${isOpen ? 'is-open' : ''}`}>
      {!isOpen ? (
        <button className="trigger-button" onClick={() => setIsOpen(true)}>
          <div className="trigger-blob"></div>
          <div className="trigger-icon">
            <img src={robotImg} alt="AI" />
          </div>
        </button>
      ) : (
        <div className="chat-container glassmorphism">
          <div className="chat-header-gradient">
            <div className="header-info">
              <div className="avatar-wrapper">
                <div className="avatar-pulse"></div>
                <div className="avatar-inner">
                  <img src={robotImg} alt="AI" className="header-robot-img" />
                </div>
              </div>
              <div className="title-stack">
                <span className="header-title">MJM IntelliPay Bot</span>
                <span className="header-status">● Online & Ready</span>
              </div>
            </div>
            <button className="close-btn" onClick={() => setIsOpen(false)}>✕</button>
          </div>

          <div className="messages-area" ref={scrollRef}>
            {messages.map((m, i) => (
              <div key={i} className={`message-row ${m.role}`}>
                {m.role === 'assistant' && (
                  <div className="mini-avatar">
                    <img src={robotImg} alt="bot" />
                  </div>
                )}
                <div className="message-bubble">
                  {m.content}
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="message-row assistant">
                <div className="mini-avatar rotating">
                   <img src={robotImg} alt="loading" />
                </div>
                <div className="message-bubble loading-dots">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}

            {!loading && (
              <div className="actions-strip">
                {quickActions.map((action, i) => (
                  <button 
                    key={i} 
                    className="action-pill"
                    onClick={() => { setInput(action.query); }}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="input-footer">
            <form className="input-wrap" onSubmit={handleSend}>
              <input
                type="text"
                placeholder="Ask me anything..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" className="send-btn" disabled={!input.trim()}>
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path fill="currentColor" d="M2.01 21L23 12L2.01 3L2 10l15 2l-15 2z" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .chat-wrapper {
          position: fixed;
          bottom: 30px;
          right: 30px;
          z-index: 9999;
          font-family: 'Outfit', sans-serif;
        }

        /* --- Trigger Button --- */
        .trigger-button {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 64px;
          height: 64px;
          background: linear-gradient(135deg, #0f62fe 0%, #00d1ff 100%);
          color: white;
          border: none;
          border-radius: 50%;
          cursor: pointer;
          font-weight: 600;
          box-shadow: 0 10px 30px rgba(15, 98, 254, 0.4);
          transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          overflow: hidden;
          padding: 0;
        }

        .trigger-button:hover {
          transform: translateY(-5px) scale(1.02);
          box-shadow: 0 15px 40px rgba(15, 98, 254, 0.5);
        }

        .trigger-blob {
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%);
          animation: rotateBlob 8s linear infinite;
        }

        @keyframes rotateBlob {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* --- Chat Container --- */
        .chat-container {
          width: 380px;
          height: 580px;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(25px) saturate(180%);
          -webkit-backdrop-filter: blur(25px) saturate(180%);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 24px;
          display: flex;
          flex-direction: column;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
          overflow: hidden;
          animation: slideUp 0.4s cubic-bezier(0.23, 1, 0.32, 1);
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* --- Header --- */
        .chat-header-gradient {
          padding: 24px;
          background: linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%);
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .header-info { display: flex; align-items: center; gap: 14px; }

        .avatar-wrapper {
          position: relative;
          width: 44px;
          height: 44px;
        }

        .avatar-inner {
          position: relative;
          width: 100%;
          height: 100%;
          background: #0f62fe;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 14px;
          z-index: 2;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        .avatar-pulse {
          position: absolute;
          top: 0; left: 0;
          width: 100%; height: 100%;
          background: #00d1ff;
          border-radius: 14px;
          opacity: 0.5;
          animation: pulseIcon 2s infinite;
        }

        @keyframes pulseIcon {
          0% { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(1.4); opacity: 0; }
        }

        .title-stack { display: flex; flex-direction: column; }
        .header-title { font-size: 16px; font-weight: 700; }
        .header-status { font-size: 11px; opacity: 0.7; color: #00ff88; margin-top: 2px; }

        .close-btn {
          background: rgba(255,255,255,0.1);
          border: none;
          color: white;
          width: 32px; height: 32px;
          border-radius: 50%;
          cursor: pointer;
          transition: background 0.2s;
        }
        .close-btn:hover { background: rgba(255,0,0,0.4); }

        /* --- Messages --- */
        .messages-area {
          flex: 1;
          padding: 24px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 18px;
          scroll-behavior: smooth;
        }

        .messages-area::-webkit-scrollbar { width: 4px; }
        .messages-area::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 10px; }

        .message-row { display: flex; gap: 10px; max-width: 85%; align-items: flex-end; }
        .message-row.user { align-self: flex-end; flex-direction: row-reverse; }
        .message-row.assistant { align-self: flex-start; }

        .mini-avatar {
          width: 28px; height: 28px;
          background: white;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 14px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .message-bubble {
          padding: 12px 16px;
          font-size: 14px;
          line-height: 1.6;
          box-shadow: 0 4px 15px rgba(0,0,0,0.05);
        }

        .message-row.assistant .message-bubble {
          background: white;
          color: #161616;
          border-radius: 18px 18px 18px 4px;
          border: 1px solid rgba(0,0,0,0.03);
        }

        .message-row.user .message-bubble {
          background: #0f62fe;
          color: white;
          border-radius: 18px 18px 4px 18px;
        }

        /* --- Action Pills --- */
        .actions-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }

        .action-pill {
          background: #e0eaff;
          border: 1px solid #c2d4ff;
          color: #3b82f6;
          padding: 10px 18px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .action-pill:hover {
          background: #d0dfff;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(15, 98, 254, 0.1);
        }

        /* --- Footer Input --- */
        .input-footer {
          padding: 20px;
          background: rgba(255,255,255,0.5);
          backdrop-filter: blur(10px);
          border-top: 1px solid rgba(0,0,0,0.05);
        }

        .input-wrap {
          display: flex;
          align-items: center;
          background: white;
          padding: 6px 6px 6px 16px;
          border-radius: 16px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.05);
          border: 1px solid rgba(0,0,0,0.02);
        }

        .input-wrap input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14px;
          background: transparent;
        }

        .send-btn {
          width: 40px; height: 40px;
          background: #0f62fe;
          color: white;
          border: none;
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
        }

        .send-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .send-btn:hover:not(:disabled) { transform: scale(1.05); background: #0050e6; }

        /* --- Loading Animation --- */
        .loading-dots { display: flex; gap: 4px; padding: 12px 20px !important; }
        .loading-dots span {
          width: 6px; height: 6px;
          background: #0f62fe;
          border-radius: 50%;
          animation: dotBounce 1.4s infinite ease-in-out both;
        }
        .loading-dots span:nth-child(1) { animation-delay: -0.32s; }
        .loading-dots span:nth-child(2) { animation-delay: -0.16s; }

        @keyframes dotBounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1.0); }
        }

        .rotating { animation: rotate 2s linear infinite; }
        @keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        .trigger-icon img {
          width: 48px; height: 48px;
          border-radius: 50%;
          object-fit: cover;
        }

        .header-robot-img {
          width: 100%; height: 100%;
          border-radius: 14px;
          object-fit: cover;
        }

        .mini-avatar img {
          width: 100%; height: 100%;
          border-radius: 8px;
          object-fit: cover;
        }
      `}</style>
    </div>
  );
}
