import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api';

const Dashboard = () => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      const res = await API.get('/notes');
      setNotes(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await API.delete(`/notes/${id}`);
      setNotes(notes.filter(n => n._id !== id));
    } catch (err) {
      alert('Failed to delete note');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Navbar */}
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎓</span>
          <h1 className="text-xl font-bold text-gray-800">AI Study Assistant</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-gray-600 text-sm">Hi, {user?.name} 👋</span>
          <button
            onClick={handleLogout}
            className="text-sm text-red-500 hover:text-red-700 font-medium transition"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-6 py-8">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">My Notes</h2>
            <p className="text-gray-500 text-sm mt-1">
              {notes.length} note{notes.length !== 1 ? 's' : ''} uploaded
            </p>
          </div>
          <button
            onClick={() => navigate('/upload')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition flex items-center gap-2"
          >
            <span>+</span> Upload Notes
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">⏳</div>
            <p>Loading your notes...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && notes.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
            <div className="text-6xl mb-4">📚</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No notes yet</h3>
            <p className="text-gray-400 mb-6">Upload your first PDF to get started</p>
            <button
              onClick={() => navigate('/upload')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition"
            >
              Upload Your First Note
            </button>
          </div>
        )}

        {/* Notes Grid */}
        {!loading && notes.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {notes.map(note => (
              <div key={note._id} className="bg-white rounded-2xl shadow-sm p-6 hover:shadow-md transition">

                {/* Note Header */}
                <div className="flex justify-between items-start mb-3">
                  <div className="text-3xl">📄</div>
                  <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-full font-medium">
                    {note.subject}
                  </span>
                </div>

                {/* Note Info */}
                <h3 className="font-semibold text-gray-800 mb-1 truncate">{note.title}</h3>
                <p className="text-xs text-gray-400 mb-4">
                  {new Date(note.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}
                </p>

                {/* Summary badge */}
                {note.summary && (
                  <div className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full inline-block mb-4">
                    ✅ Summary ready
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => navigate(`/chat/${note._id}`)}
                    className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm py-2 rounded-lg font-medium transition"
                  >
                    💬 Chat
                  </button>
                  <button
                    onClick={() => navigate(`/quiz/${note._id}`)}
                    className="flex-1 bg-purple-50 hover:bg-purple-100 text-purple-600 text-sm py-2 rounded-lg font-medium transition"
                  >
                    📝 Quiz
                  </button>
                  <button
                    onClick={() => handleDelete(note._id)}
                    className="bg-red-50 hover:bg-red-100 text-red-500 text-sm px-3 py-2 rounded-lg transition"
                  >
                    🗑️
                  </button>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default Dashboard;