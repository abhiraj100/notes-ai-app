import { Router } from 'express';
import Note from '../models/Note.js';

const router = Router();

// GET /api/notes — list all notes (with optional search & filter)
router.get('/', async (req, res, next) => {
  try {
    const { search, tag, color, pinned, archived = false, sort = 'updatedAt', order = 'desc' } = req.query;

    const query = { isArchived: archived === 'true' };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }
    if (tag) query.tags = tag;
    if (color) query.color = color;
    if (pinned === 'true') query.isPinned = true;

    const sortObj = {};
    sortObj[sort] = order === 'asc' ? 1 : -1;
    if (sort !== 'isPinned') sortObj.isPinned = -1; // pinned always first

    const notes = await Note.find(query).sort(sortObj).lean();

    res.json({ success: true, count: notes.length, notes });
  } catch (err) {
    next(err);
  }
});

// GET /api/notes/meta/tags — get all unique tags (must be before /:id)
router.get('/meta/tags', async (_req, res, next) => {
  try {
    const tags = await Note.distinct('tags');
    res.json({ success: true, tags: tags.filter(Boolean) });
  } catch (err) {
    next(err);
  }
});

// GET /api/notes/:id — get single note
router.get('/:id', async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ success: true, note });
  } catch (err) {
    next(err);
  }
});

// POST /api/notes — create note
router.post('/', async (req, res, next) => {
  try {
    const { title, content, tags, color, isPinned } = req.body;
    const note = await Note.create({ title, content, tags, color, isPinned });
    res.status(201).json({ success: true, note });
  } catch (err) {
    next(err);
  }
});

// PUT /api/notes/:id — update note
router.put('/:id', async (req, res, next) => {
  try {
    const allowed = ['title', 'content', 'tags', 'color', 'isPinned', 'isArchived', 'aiSummary'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const note = await Note.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ success: true, note });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/notes/:id — delete note
router.delete('/:id', async (req, res, next) => {
  try {
    const note = await Note.findByIdAndDelete(req.params.id);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ success: true, message: 'Note deleted' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notes/:id/pin — toggle pin
router.patch('/:id/pin', async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    note.isPinned = !note.isPinned;
    await note.save();
    res.json({ success: true, note });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notes/:id/archive — toggle archive
router.patch('/:id/archive', async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    note.isArchived = !note.isArchived;
    note.isPinned = false;
    await note.save();
    res.json({ success: true, note });
  } catch (err) {
    next(err);
  }
});

export default router;
