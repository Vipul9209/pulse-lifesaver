import express from 'express';

const router = express.Router();

// Helper function to call Gemini REST API
const callGemini = async (prompt, responseMimeType = null) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API Key is missing on the server. Please add GEMINI_API_KEY=YOUR_KEY inside the server/.env file.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  
  const payload = {
    contents: [{
      parts: [{ text: prompt }]
    }]
  };

  if (responseMimeType) {
    payload.generationConfig = { responseMimeType };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Gemini API HTTP Error: status ${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Received empty response from Gemini API');
  
  return text.trim();
};

// POST /api/gemini/breakdown
router.post('/breakdown', async (req, res) => {
  try {
    const { title, due } = req.body;
    if (!title) return res.status(400).json({ error: 'Task title is required' });

    const prompt = `
      You are an expert productivity coach helping a user overcome task friction and start working immediately.
      Analyze the following task and break it down into actionable subtasks.
      Task: "${title}"
      ${due ? `Deadline/Context: ${due}` : ''}

      You must respond with a JSON object containing:
      1. "subtasks": An array of maximum 4 concrete, actionable subtasks that are easy to start. Each subtask must have a "title" (string) and a "duration" (number of minutes, e.g. 15, 20).
      2. "starterAction": A single, high-impact "first step" that takes less than 2 minutes. It should remove the friction of the "blank page". Give them a direct thing to copy-paste, an outline, or a specific URL. Make it extremely specific and actionable.
      3. "resources": An array of 1-2 useful reference links (like google search link, documentation, tool link) with "title" and "link".

      Example format:
      {
        "subtasks": [
          { "title": "Create a blank Google Doc and write the 3 main section headings", "duration": 10 },
          { "title": "Draft the introduction bullet points", "duration": 15 }
        ],
        "starterAction": "Draft outline: Introduction, Key Findings, Next Steps. Open Google Docs and paste these headings.",
        "resources": [
          { "title": "Google Docs Dashboard", "link": "https://docs.google.com" }
        ]
      }
    `;

    const resultText = await callGemini(prompt, 'application/json');
    res.json(JSON.parse(resultText));
  } catch (error) {
    console.error('Gemini breakdown error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/gemini/chat
router.post('/chat', async (req, res) => {
  try {
    const { currentInput, existingTasks } = req.body;
    if (!currentInput) return res.status(400).json({ error: 'Chat input is required' });

    const prompt = `
      You are "Pulse", an active, empathetic, and highly organized AI productivity assistant.
      The user is chatting with you about their tasks, schedule, stress levels, or needs help planning.
      
      Here is the list of their current tasks:
      ${JSON.stringify(existingTasks || [])}

      Input from user: "${currentInput}"

      Your response must be a JSON object containing:
      1. "reply": Your conversational response to the user. Keep it brief, motivational, and direct (max 3-4 sentences). Act like a supportive peer/coach.
      2. "tasksToCreate": (Optional) An array of tasks that the user requested to add. Each task should have:
         - "title" (string)
         - "quadrant" (string, choose ONE: "urgent-important", "important-noturgent", "urgent-notimportant", "delegate-eliminate")
         - "due" (string, optional description like "by tonight", "tomorrow at 5 PM", "in 2 hours")
      3. "tasksToUpdate": (Optional) An array of tasks to mark as completed. Each object should have:
         - "id" (string/number matching their current task ID)
         - "completed" (boolean, true)

      Be smart: If the user says "Add pay bill to urgent" or "remind me to write report by 4 PM", add it to tasksToCreate.
      If the user says "I finished my report" or "done with task 2", identify which task it matches and add it to tasksToUpdate.

      Example response format:
      {
        "reply": "I've added the electricity bill to your Urgent matrix. Let's make sure we pay it now to avoid any late fees!",
        "tasksToCreate": [
          { "title": "Pay electricity bill", "quadrant": "urgent-important", "due": "by tonight" }
        ]
      }
    `;

    const resultText = await callGemini(prompt, 'application/json');
    res.json(JSON.parse(resultText));
  } catch (error) {
    console.error('Gemini chat error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/gemini/coach
router.post('/coach', async (req, res) => {
  try {
    const { title, timeLeftSeconds } = req.body;
    if (!title) return res.status(400).json({ error: 'Task title is required' });

    const minutesLeft = Math.ceil((timeLeftSeconds || 1500) / 60);

    const prompt = `
      You are a high-energy productivity coach helping a user who is in "Rescue Mode" (high focus).
      They are working on: "${title}".
      They have ${minutesLeft} minutes remaining.
      Give them a single, short sentence of hyper-targeted motivation, advice, or encouragement.
      Do not use generic statements like "Keep up the good work". Give specific, brief, punchy advice.
      Maximum 15 words.
    `;

    const text = await callGemini(prompt);
    res.json({ motivation: text });
  } catch (error) {
    console.error('Gemini coach error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

export default router;
