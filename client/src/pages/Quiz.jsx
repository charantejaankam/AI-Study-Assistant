import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api';

const Quiz = () => {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [quizId, setQuizId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [numQuestions, setNumQuestions] = useState(5);

  useEffect(() => {
    fetchNote();
  }, []);

  const fetchNote = async () => {
    try {
      const res = await API.get(`/notes/${noteId}`);
      setNote(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setQuestions([]);
    setAnswers({});
    setSubmitted(false);
    setResult(null);
    try {
      const res = await API.post(`/quiz/generate/${noteId}`, { numQuestions });
      setQuestions(res.data.questions);
      setQuizId(res.data.quizId);
    } catch (err) {
      alert('Failed to generate quiz. Check your Gemini API quota.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (qIndex, option) => {
    if (submitted) return;
    setAnswers({ ...answers, [qIndex]: option });
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      alert('Please answer all questions before submitting!');
      return;
    }

    let score = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correctAnswer) score++;
    });

    setSubmitted(true);

    try {
      const res = await API.post(`/quiz/submit/${quizId}`, { score });
      setResult(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">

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

      <div className="max-w-3xl mx-auto px-6 py-8">

        {/* Note Info + Generate */}
        {note && (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h2 className="font-bold text-gray-800 text-lg">{note.title}</h2>
                <span className="text-sm text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                  {note.subject}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2 rounded-lg font-medium text-sm transition disabled:opacity-50"
                >
                  {loading ? '⏳ Generating...' : '📝 Generate Quiz'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
            <div className="text-4xl mb-3">🤖</div>
            <p className="text-gray-600 font-medium">AI is generating your quiz...</p>
            <p className="text-gray-400 text-sm mt-1">This may take a few seconds</p>
          </div>
        )}

        {/* Questions */}
        {!loading && questions.length > 0 && (
          <div className="space-y-5">
            {questions.map((q, qIndex) => (
              <div key={qIndex} className="bg-white rounded-2xl shadow-sm p-6">
                <p className="font-semibold text-gray-800 mb-4">
                  Q{qIndex + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((option, oIndex) => {
                    let style = 'border border-gray-200 text-gray-700 hover:border-purple-400 hover:bg-purple-50';

                    if (submitted) {
                      if (option === q.correctAnswer) {
                        style = 'border-2 border-green-500 bg-green-50 text-green-700';
                      } else if (option === answers[qIndex] && option !== q.correctAnswer) {
                        style = 'border-2 border-red-400 bg-red-50 text-red-700';
                      }
                    } else if (answers[qIndex] === option) {
                      style = 'border-2 border-purple-500 bg-purple-50 text-purple-700';
                    }

                    return (
                      <button
                        key={oIndex}
                        onClick={() => handleAnswer(qIndex, option)}
                        className={`w-full text-left px-4 py-3 rounded-lg text-sm transition ${style}`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Submit Button */}
            {!submitted && (
              <button
                onClick={handleSubmit}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-xl transition"
              >
                Submit Quiz
              </button>
            )}

            {/* Result */}
            {submitted && result && (
              <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
                <div className="text-5xl mb-4">
                  {result.percentage >= 80 ? '🎉' : result.percentage >= 50 ? '👍' : '💪'}
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">
                  {result.score} / {result.totalQuestions}
                </h3>
                <p className="text-3xl font-bold text-purple-600 mb-3">{result.percentage}%</p>
                <p className="text-gray-600 mb-6">{result.feedback}</p>
                <button
                  onClick={handleGenerate}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition"
                >
                  Try Again
                </button>
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!loading && questions.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
            <div className="text-5xl mb-4">📝</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No quiz yet</h3>
            <p className="text-gray-400 mb-2">Click "Generate Quiz" to create MCQs from your notes</p>
          </div>
        )}

      </div>
    </div>
  );
};

export default Quiz;