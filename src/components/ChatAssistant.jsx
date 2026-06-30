import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, MessageCircle, AlertCircle } from 'lucide-react';
import { chatWithAssistant } from '../services/gemini';

export default function ChatAssistant({ tasks, onAddTasksFromAI, onUpdateTasksFromAI, apiKey }) {
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: "Hey! I'm Pulse, your Last-Minute Life Saver assistant. Type something like 'Add prepare report by tonight to urgent' or ask me to draft a plan to tackle your workload!",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    if (!apiKey) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'user',
          text: input,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        {
          sender: 'assistant',
          text: "I need a Gemini API Key to answer your questions. Please configure it in the settings modal at the top-right of your screen.",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true
        }
      ]);
      setInput('');
      return;
    }

    const userText = input.trim();
    setInput('');
    setLoading(true);

    // Add user message
    const userMsg = {
      sender: 'user',
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      // Map history for Gemini API
      const history = messages.map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      // Call assistant
      const result = await chatWithAssistant(apiKey, history, userText, tasks);

      // Create tasks if assistant returned tasksToCreate
      if (result.tasksToCreate && result.tasksToCreate.length > 0) {
        onAddTasksFromAI(result.tasksToCreate);
      }

      // Update tasks if assistant returned tasksToUpdate
      if (result.tasksToUpdate && result.tasksToUpdate.length > 0) {
        onUpdateTasksFromAI(result.tasksToUpdate);
      }

      // Add assistant response
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: result.reply || "I've handled that update for you!",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: "Sorry, I ran into an error processing that. Let's try again.",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestion = (text) => {
    setInput(text);
  };

  return (
    <div className="glass-panel chat-container">
      <div className="chat-header">
        <div className="chat-avatar">P</div>
        <div>
          <h3 style={{ fontSize: '14px', fontWeight: '800' }}>Pulse Assistant</h3>
          <span style={{ fontSize: '11px', color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-success)' }} />
            AI Co-Pilot Online
          </span>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-message ${msg.sender}`}>
            <div className="message-bubble" style={{ 
              borderColor: msg.isError ? 'var(--color-danger)' : 'var(--glass-border)',
              background: msg.isError ? 'rgba(255, 75, 92, 0.1)' : undefined
            }}>
              {msg.isError && <AlertCircle size={14} style={{ color: 'var(--color-danger)', marginBottom: '4px', verticalAlign: 'middle', marginRight: '4px' }} />}
              {msg.text}
              <div className="chat-message-time">{msg.time}</div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="chat-message assistant">
            <div className="message-bubble" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span className="pulse-urgency" style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-primary)' }} />
              <span className="pulse-urgency" style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-primary)', animationDelay: '0.2s' }} />
              <span className="pulse-urgency" style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-primary)', animationDelay: '0.4s' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {messages.length === 1 && (
        <div style={{ padding: '0 8px 16px 8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 'bold' }}>
            Quick Prompts:
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button 
              className="btn-glass" 
              onClick={() => handleSuggestion("Add pay my electric bill by tonight to Urgent")}
              style={{ fontSize: '11px', padding: '6px 12px' }}
            >
              ⚡ Add Urgent Task
            </button>
            <button 
              className="btn-glass" 
              onClick={() => handleSuggestion("Draft a plan to finish studying for biology")}
              style={{ fontSize: '11px', padding: '6px 12px' }}
            >
              📚 Study Plan Help
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSend} className="chat-input-wrapper">
        <input
          type="text"
          className="input-glass"
          placeholder="Ask Pulse to prioritize, plan, or add tasks..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="btn-glass btn-primary" style={{ padding: '10px 14px' }} disabled={loading}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
