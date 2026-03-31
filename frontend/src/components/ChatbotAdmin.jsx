import { useState, useEffect } from 'react';

export default function ChatbotAdmin() {
  const [kb, setKb] = useState([]);
  const [history, setHistory] = useState([]);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('training');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const kbRes = await fetch('/chatbot/kb');
      const histRes = await fetch('/chatbot/history');
      if (kbRes.ok) setKb(await kbRes.json());
      if (histRes.ok) setHistory(await histRes.json());
    } catch (e) { console.error(e); }
  };

  const handleTrain = async (e) => {
    e.preventDefault();
    if (!newFaq.question || !newFaq.answer) return;
    setLoading(true);
    try {
      const res = await fetch('/chatbot/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFaq)
      });
      if (res.ok) {
        setNewFaq({ question: '', answer: '' });
        fetchData();
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  return (
    <div className="glass-panel chatbot-admin-panel">
      <div className="admin-card-header">
        <h3>🤖 AI Chatbot Management</h3>
        <div className="admin-tabs">
          <button className={`tab-btn ${activeTab === 'training' ? 'active' : ''}`} onClick={() => setActiveTab('training')}>Training (KB)</button>
          <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>Live Conversations</button>
        </div>
      </div>

      {activeTab === 'training' && (
        <div className="tab-content">
          <form className="faq-form" onSubmit={handleTrain}>
            <div className="form-group">
              <label>Knowledge base Question</label>
              <input 
                type="text" 
                className="form-control" 
                value={newFaq.question} 
                onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                placeholder="How do I cancel a transfer?"
              />
            </div>
            <div className="form-group">
              <label>AI Response (Answer)</label>
              <textarea 
                className="form-control" 
                value={newFaq.answer} 
                onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                placeholder="Transfers can be cancelled before processing begins..."
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Updating index...' : 'Train Chatbot Knowledge'}
            </button>
          </form>

          <div className="kb-list">
            <h4>Current Knowledge Base ({kb.length})</h4>
            <div className="kb-items">
              {kb.map((item, i) => (
                <div key={i} className="kb-item">
                  <strong>Q: {item.question}</strong>
                  <p>A: {item.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="tab-content history-list">
          <h4>Recent Conversations Log</h4>
          <div className="history-items">
            {history.length === 0 ? <p>No logs found yet.</p> : history.reverse().map((h, i) => (
              <div key={i} className="history-item">
                <div className="history-meta">
                   <span>👤 {h.user_id}</span>
                   <span>🕒 {new Date(h.timestamp).toLocaleString()}</span>
                </div>
                <div className="history-msg"><strong>User:</strong> {h.message}</div>
                <div className="history-msg"><strong>AI:</strong> {h.response}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        .chatbot-admin-panel { padding: 1.5rem; }
        .admin-card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        .admin-tabs { display: flex; gap: 10px; }
        .tab-btn { background: transparent; border: none; padding: 6px 14px; cursor: pointer; color: #94a3b8; border-bottom: 2px solid transparent; }
        .tab-btn.active { color: #0f62fe; border-bottom: 2px solid #0f62fe; }
        .faq-form { margin-bottom: 2rem; background: rgba(0,0,0,0.05); padding: 1rem; border-radius: 8px; }
        .kb-items, .history-items { display: flex; flex-direction: column; gap: 10px; max-height: 300px; overflow-y: auto; padding-right: 10px; }
        .kb-item, .history-item { padding: 12px; background: rgba(255,255,255,0.05); border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); }
        .history-meta { display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; margin-bottom: 8px; }
        .history-msg { font-size: 13px; margin-bottom: 4px; }
        textarea.form-control { height: 80px; resize: none; }
      `}</style>
    </div>
  );
}
