const router = require('express').Router();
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
      max_tokens: 1024
    })
  });

  const data = await response.json();

  if (!data.choices || data.choices.length === 0) {
    console.log('Groq raw response:', JSON.stringify(data, null, 2));
    throw new Error('No response from Groq');
  }

  return data.choices[0].message.content;
};

// ── SUMMARIZE ──────────────────────────────
// POST /api/ai/summarize/:noteId
router.post('/summarize/:noteId', protect, async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.noteId,
      user: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const prompt = `You are a helpful study assistant. Summarize the following study material into clear, concise bullet points that a student can quickly revise before an exam. Focus on key concepts, definitions, and important points only.

Study Material:
${note.extractedText.slice(0, 10000)}

Provide the summary in this format:
- Key point 1
- Key point 2
(and so on)`;

    const summary = await callGroq(prompt);

    // Save summary to note
    note.summary = summary;
    await note.save();

    res.json({ message: 'Summary generated', summary });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── ASK QUESTION (Q&A) ─────────────────────
// POST /api/ai/ask/:noteId
router.post('/ask/:noteId', protect, async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ message: 'Please provide a question' });
    }

    const note = await Note.findOne({
      _id: req.params.noteId,
      user: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const prompt = `You are a helpful study assistant. Answer the student's question based ONLY on the study material provided below. If the answer is not in the material, say "This topic is not covered in your notes."

Study Material:
${note.extractedText.slice(0, 10000)}

Student's Question: ${question}

Provide a clear, detailed answer:`;

    const answer = await callGroq(prompt);

    res.json({ question, answer });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;