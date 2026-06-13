const router = require('express').Router();
const Note = require('../models/Note');
const protect = require('../middleware/authMiddleware');
const upload = require('../config/multer');
const PDFParser = require('pdf2json');
const fs = require('fs');

// ── UPLOAD PDF ─────────────────────────────
// POST /api/notes/upload
router.post('/upload', protect, upload.single('pdf'), async (req, res) => {
  try {
    const { title, subject } = req.body;

    // Check fields
    if (!title || !subject) {
      return res.status(400).json({ message: 'Title and subject are required' });
    }

    // Check file
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    // Extract text from PDF
    // Extract text from PDF
// Extract text from PDF
const extractedText = await new Promise((resolve, reject) => {
  const pdfParser = new PDFParser();
  pdfParser.on('pdfParser_dataReady', (pdfData) => {
    const text = pdfData.Pages.map(page =>
      page.Texts.map(t => {
        try {
          return decodeURIComponent(t.R[0].T);
        } catch {
          return t.R[0].T;
        }
      }).join(' ')
    ).join('\n');
    resolve(text);
  });
  pdfParser.on('pdfParser_dataError', (err) => reject(err));
  pdfParser.loadPDF(req.file.path);
});

    if (!extractedText || extractedText.trim().length === 0) {
      return res.status(400).json({ message: 'Could not extract text from PDF' });
    }

    // Save to MongoDB
    const note = await Note.create({
      user: req.user.id,
      title,
      subject,
      filename: req.file.filename,
      extractedText
    });

    res.status(201).json({
      message: 'PDF uploaded successfully',
      note: {
        id: note._id,
        title: note.title,
        subject: note.subject,
        filename: note.filename,
        createdAt: note.createdAt
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── GET ALL NOTES ──────────────────────────
// GET /api/notes
router.get('/', protect, async (req, res) => {
  try {
    const notes = await Note.find({ user: req.user.id })
      .select('-extractedText')
      .sort({ createdAt: -1 });

    res.json(notes);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ── GET SINGLE NOTE ────────────────────────
// GET /api/notes/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    res.json(note);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ── DELETE NOTE ────────────────────────────
// DELETE /api/notes/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Delete file from uploads folder
    const filePath = `uploads/${note.filename}`;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await note.deleteOne();
    res.json({ message: 'Note deleted successfully' });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;