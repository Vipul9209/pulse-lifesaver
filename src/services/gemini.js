/**
 * Breaks down a large task into concrete steps, dynamic action initiators, and resources.
 * Calls backend Express proxy.
 * @param {string} _apiKey - Kept for signature compatibility (key is handled by backend server)
 * @param {string} taskTitle 
 * @param {string} deadline 
 * @returns {Promise<{subtasks: Array<{title: string, duration: number}>, starterAction: string, resources: Array<{title: string, link: string}>}>}
 */
export const breakdownTask = async (_apiKey, taskTitle, deadline = '') => {
  try {
    const response = await fetch('/api/gemini/breakdown', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title: taskTitle, due: deadline })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error calling breakdown task proxy:', error);
    // Return a graceful fallback if server or API key fails
    return {
      subtasks: [
        { title: `Deconstruct details of ${taskTitle}`, duration: 20 },
        { title: `Begin drafting outline of ${taskTitle}`, duration: 15 }
      ],
      starterAction: `Spend 5 minutes outline-planning for: ${taskTitle}.`,
      resources: [
        { title: "Search Google", link: `https://www.google.com/search?q=${encodeURIComponent(taskTitle)}` }
      ]
    };
  }
};

/**
 * Handles conversational queries about scheduling, prioritization, or general advice.
 * Calls backend Express proxy.
 * @param {string} _apiKey - Kept for signature compatibility
 * @param {Array} history 
 * @param {string} currentInput 
 * @param {Array<object>} existingTasks 
 * @returns {Promise<{reply: string, tasksToCreate?: Array<object>, tasksToUpdate?: Array<object>}>}
 */
export const chatWithAssistant = async (_apiKey, history, currentInput, existingTasks = []) => {
  try {
    const response = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ currentInput, existingTasks })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error calling chat assistant proxy:', error);
    return {
      reply: `Sorry, there was an issue processing that. Please check if the backend server is running and the Gemini API key is configured inside server/.env.`
    };
  }
};

/**
 * Gets real-time coaching / encouraging statements based on a task and time remaining.
 * Calls backend Express proxy.
 * @param {string} _apiKey - Kept for signature compatibility
 * @param {string} taskTitle 
 * @param {number} timeLeftSeconds 
 * @returns {Promise<string>}
 */
export const getCoachingMoment = async (_apiKey, taskTitle, timeLeftSeconds) => {
  try {
    const response = await fetch('/api/gemini/coach', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title: taskTitle, timeLeftSeconds })
    });

    if (!response.ok) throw new Error("HTTP error");

    const data = await response.json();
    return data.motivation || "Keep focused! You are doing great.";
  } catch (error) {
    console.error('Error calling coach proxy:', error);
    return "Focus on the current step. You are closer than you think!";
  }
};
