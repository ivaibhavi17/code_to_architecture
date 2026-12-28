const express = require('express');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

const router = express.Router();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Proxy route for LLM Generation
router.post('/generate', authenticateToken, async (req, res) => {
  const { prompt, isSvg, provider } = req.body;
  
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // Determine which API key to use based on requested provider
  // In a real production app, you might only support one, or map them to your own keys
  let apiKey;
  let url;
  let headers = { 'Content-Type': 'application/json' };
  let body = {};

  try {
    if (provider === 'anthropic' || !provider) {
      apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) return res.status(500).json({ error: 'Server missing Anthropic API Key' });
      
      url = 'https://api.anthropic.com/v1/messages';
      headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
      // headers['anthropic-dangerous-direct-browser-access'] = 'true'; // No longer needed since we are on server
      
      body = {
        model: isSvg ? 'claude-3-5-sonnet-20241022' : 'claude-3-5-haiku-20241022',
        max_tokens: isSvg ? 4096 : 1500,
        messages: [{ role: 'user', content: prompt }],
      };
    } else if (provider === 'openai') {
      apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) return res.status(500).json({ error: 'Server missing OpenAI API Key' });
      
      url = 'https://api.openai.com/v1/chat/completions';
      headers['Authorization'] = `Bearer ${apiKey}`;
      body = {
        model: isSvg ? 'gpt-4o' : 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
      };
    } else if (provider === 'gemini') {
      apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) return res.status(500).json({ error: 'Server missing Gemini API Key' });
      
      const model = isSvg ? 'gemini-1.5-pro' : 'gemini-1.5-flash';
      url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      body = { contents: [{ parts: [{ text: prompt }] }] };
    } else if (provider === 'groq') {
      apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) return res.status(500).json({ error: 'Server missing Groq API Key' });

      url = 'https://api.groq.com/openai/v1/chat/completions';
      headers['Authorization'] = `Bearer ${apiKey}`;
      body = {
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
      };
    } else {
      return res.status(400).json({ error: 'Unknown provider' });
    }

    const llmRes = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!llmRes.ok) {
      const errorText = await llmRes.text();
      console.error('LLM API Error:', errorText);
      return res.status(llmRes.status).json({ error: `API Error: ${llmRes.statusText}` });
    }

    const data = await llmRes.json();
    let content = '';

    if (provider === 'anthropic' || !provider) {
      content = data.content?.[0]?.text || '';
    } else if (provider === 'openai' || provider === 'groq') {
      content = data.choices?.[0]?.message?.content || '';
    } else if (provider === 'gemini') {
      content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    res.json({ content });

  } catch (error) {
    console.error('LLM Proxy Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
