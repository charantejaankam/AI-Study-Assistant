import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api';

const Chat = () => {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [summary, setSummary] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchNote();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchNote = async () => {
    try {
      const res = await API.get(`/notes/${noteId}`);
      setNote(res.data);
      if (res.data.summary) setSummary(res.data.summary);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const res = await API.post(`/ai/summarize/${noteId}`);
      setSummary(res.data.summary);
    } catch (err) {
      alert('Failed to generate summary. Check your Gemini API quota.');
    } finally {
      setSummarizing(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const res = await API.post(`/ai/ask/${noteId}`, { question: input });
      const aiMessage = { role: 'ai', text: res.data.answer };
      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      const errMessage = { role: 'ai', text: '⚠️ Failed to get answer. Check your Gemini API quota.' };
      setMessages(prev => [...prev, errMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* Navbar */}
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎓</span>
          <h1 className="text-xl font-bold text-gray-800">AI Study Assistant</h1>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
        >
          ← Back to Dashboard
        </button>
      </nav>

      <div className="max-w-4xl mx-auto w-full px-6 py-6 flex flex-col gap-6 flex-1">

        {/* Note Info */}
        {note && (
          <div className="bg-white rounded-2xl shadow-sm p-5 flex justify-between items-center">
            <div>
              <h2 className="font-bold text-gray-800 text-lg">{note.title}</h2>
              <span className="text-sm text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                {note.subject}
              </span>
            </div>
            <button
              onClick={handleSummarize}
              disabled={summarizing}
              className="bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded-lg font-medium transition disabled:opacity-50"
            >
              {summarizing ? '⏳ Summarizing...' : '✨ Generate Summary'}
            </button>
          </div>
        )}

        {/* Summary */}
        {summary && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5">
            <h3 className="font-semibold text-green-800 mb-3">📋 AI Summary</h3>
            <div className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
              {summary}
            </div>
          </div>
        )}

        {/* Chat Box */}
        <div className="bg-white rounded-2xl shadow-sm flex flex-col flex-1" style={{ minHeight: '400px' }}>

          {/* Messages */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4" style={{ maxHeight: '400px' }}>
            {messages.length === 0 && (
              <div className="text-center text-gray-400 py-12">
                <div className="text-4xl mb-3">💬</div>
                <p className="font-medium">Ask anything about your notes!</p>
                <p className="text-sm mt-1">The AI will answer based on your uploaded content</p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-gray-100 text-gray-800 rounded-bl-none'
                }`}>
                  {msg.role === 'ai' && <span className="font-semibold text-blue-600 block mb-1">🤖 AI</span>}
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 px-4 py-3 rounded-2xl rounded-bl-none">
                  <span className="text-gray-500 text-sm">🤖 AI is thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-100 p-4 flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask a question about your notes..."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition text-sm"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg font-medium transition disabled:opacity-50"
            >
              Send
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Chat;