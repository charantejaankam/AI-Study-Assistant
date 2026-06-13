const router = require('express').Router();
const Quiz = require('../models/Quiz');
const Note = require('../models/Note');
const protect = require('../middleware/authMiddleware');

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Helper — call Groq API
const callGroq = async (prompt) => {
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2048
    })
  });

  const data = await response.json();

  if (!data.choices || data.choices.length === 0) {
    console.log('Groq raw response:', JSON.stringify(data, null, 2));
    throw new Error('No response from Groq');
  }

  return data.choices[0].message.content;
};

// ── GENERATE QUIZ ──────────────────────────
// POST /api/quiz/generate/:noteId
router.post('/generate/:noteId', protect, async (req, res) => {
  try {
    const { numQuestions = 5 } = req.body;

    const note = await Note.findOne({
      _id: req.params.noteId,
      user: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const prompt = `You are a helpful study assistant. Generate exactly ${numQuestions} multiple choice questions from the study material below.

Study Material:
${note.extractedText.slice(0, 10000)}

Return ONLY a valid JSON array, no explanation, no markdown, no code blocks. Just the raw JSON like this:
[
  {
    "question": "What is ...?",
    "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
    "correctAnswer": "A) ..."
  }
]`;

    const raw = await callGroq(prompt);

    // Clean and parse JSON
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const questions = JSON.parse(cleaned);

    // Save quiz to MongoDB
    const quiz = await Quiz.create({
      user: req.user.id,
      note: note._id,
      questions,
      totalQuestions: questions.length
    });

    res.status(201).json({
      message: 'Quiz generated successfully',
      quizId: quiz._id,
      questions
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── SUBMIT QUIZ SCORE ──────────────────────
// POST /api/quiz/submit/:quizId
router.post('/submit/:quizId', protect, async (req, res) => {
  try {
    const { score } = req.body;

    if (score === undefined || score === null) {
      return res.status(400).json({ message: 'Score is required' });
    }

    const quiz = await Quiz.findOne({
      _id: req.params.quizId,
      user: req.user.id
    });

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    quiz.score = score;
    await quiz.save();

    const percentage = Math.round((score / quiz.totalQuestions) * 100);

    res.json({
      message: 'Score saved',
      score,
      totalQuestions: quiz.totalQuestions,
      percentage,
      feedback: percentage >= 80 ? 'Excellent! 🎉' : percentage >= 50 ? 'Good effort! Keep revising 📚' : 'Need more practice. Review your notes! 💪'
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── GET ALL QUIZZES FOR A NOTE ─────────────
// GET /api/quiz/:noteId
router.get('/:noteId', protect, async (req, res) => {
  try {
    const quizzes = await Quiz.find({
      note: req.params.noteId,
      user: req.user.id
    }).sort({ createdAt: -1 });

    res.json(quizzes);

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ── GET PROGRESS ───────────────────────────
// GET /api/quiz/progress/all
router.get('/progress/all', protect, async (req, res) => {
  try {
    const quizzes = await Quiz.find({
      user: req.user.id,
      score: { $ne: null }
    })
    .populate('note', 'title subject')
    .sort({ createdAt: -1 });

    const progress = quizzes.map(q => ({
      noteTitle: q.note.title,
      subject: q.note.subject,
      score: q.score,
      totalQuestions: q.totalQuestions,
      percentage: Math.round((q.score / q.totalQuestions) * 100),
      date: q.createdAt
    }));

    res.json(progress);

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;