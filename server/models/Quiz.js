const mongoose = require('mongoose');

const QuizSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  note: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Note',
    required: true
  },
  questions: [
    {
      question: { type: String, required: true },
      options: [{ type: String }],
      correctAnswer: { type: String, required: true }
    }
  ],
  score: {
    type: Number,
    default: null
  },
  totalQuestions: {
    type: Number,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Quiz', QuizSchema);