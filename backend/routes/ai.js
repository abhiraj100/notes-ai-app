import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import Note from '../models/Note.js';

const router = Router();

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Helper: call Claude
const callClaude = async (prompt, maxTokens = 500) => {
  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  });
  return message.content[0].text.trim();
};

// Validation middleware
const requireContent = (req, res, next) => {
  const content = req.body.content || req.body.text;
  if (!content || content.trim().length < 10) {
    return res.status(400).json({ error: 'Content must be at least 10 characters.' });
  }
  next();
};

// POST /api/ai/summarize
router.post('/summarize', requireContent, async (req, res, next) => {
  try {
    const { content, noteId } = req.body;
    const prompt = `Summarize the following note in 2-3 concise sentences. Keep it informative and capture the key points.\n\nNote:\n${content}\n\nSummary:`;

    const summary = await callClaude(prompt, 300);

    if (noteId) {
      await Note.findByIdAndUpdate(noteId, { aiSummary: summary });
    }

    res.json({ success: true, summary });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/generate-title
router.post('/generate-title', requireContent, async (req, res, next) => {
  try {
    const { content } = req.body;
    const prompt = `Generate a concise, catchy title (max 8 words) for the following note. Return ONLY the title, no quotes or extra text.\n\nNote:\n${content}\n\nTitle:`;

    const title = await callClaude(prompt, 50);

    res.json({ success: true, title: title.replace(/^["']|["']$/g, '').trim() });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/improve-writing
router.post('/improve-writing', requireContent, async (req, res, next) => {
  try {
    const { content, style = 'professional' } = req.body;

    const styleGuide = {
      professional: 'professional and polished',
      casual: 'friendly and conversational',
      academic: 'formal and academic',
      creative: 'vivid and engaging',
    };

    const prompt = `Improve the writing of the following text to make it more ${styleGuide[style] ?? styleGuide.professional}. Fix grammar, enhance clarity, improve flow, but preserve the original meaning and key ideas. Return ONLY the improved text.\n\nOriginal:\n${content}\n\nImproved:`;

    const improved = await callClaude(prompt, 1000);

    res.json({ success: true, improved });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/to-bullets
router.post('/to-bullets', requireContent, async (req, res, next) => {
  try {
    const { content } = req.body;
    const prompt = `Convert the following text into clear, concise bullet points. Each bullet should start with "• " and capture one distinct idea. Keep bullets brief and scannable.\n\nText:\n${content}\n\nBullet Points:`;

    const bullets = await callClaude(prompt, 600);

    res.json({ success: true, bullets });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/suggest-tags
router.post('/suggest-tags', requireContent, async (req, res, next) => {
  try {
    const { content } = req.body;
    const prompt = `Suggest 3-5 relevant tags for the following note. Return ONLY a JSON array of lowercase strings, e.g. ["tag1", "tag2", "tag3"]. No explanation.\n\nNote:\n${content}\n\nTags:`;

    const raw = await callClaude(prompt, 100);
    let tags = [];
    try {
      const match = raw.match(/\[.*\]/s);
      tags = match ? JSON.parse(match[0]) : [];
    } catch {
      tags = raw
        .replace(/[\[\]"]/g, '')
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
    }

    res.json({ success: true, tags: tags.slice(0, 5) });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/expand
router.post('/expand', requireContent, async (req, res, next) => {
  try {
    const { content } = req.body;
    const prompt = `Expand on the following note by adding more detail, context, and depth. Keep the same tone and style. Return ONLY the expanded text.\n\nOriginal:\n${content}\n\nExpanded:`;

    const expanded = await callClaude(prompt, 1000);

    res.json({ success: true, expanded });
  } catch (err) {
    next(err);
  }
});

export default router;
