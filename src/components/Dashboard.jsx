import React, { useState } from 'react';
import { 
  Plus, Check, Trash2, Zap, Brain, Calendar, 
  AlertTriangle, Clock, Award, ShieldAlert 
} from 'lucide-react';
import { breakdownTask } from '../services/gemini';

export default function Dashboard({ 
  tasks, 
  addTask, 
  toggleTask, 
  deleteTask, 
  updateTaskAI, 
  apiKey, 
  onActivateRescue,
  stats
}) {
  const [newTitle, setNewTitle] = useState('');
  const [newQuadrant, setNewQuadrant] = useState('urgent-important');
  const [newDue, setNewDue] = useState('');
  const [loadingBreakdownId, setLoadingBreakdownId] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask(newTitle.trim(), newQuadrant, newDue.trim());
    setNewTitle('');
    setNewDue('');
  };

  const handleAIBreakdown = async (taskId, title, due) => {
    if (!apiKey) {
      alert("Please configure your Gemini API Key first via the settings icon (top-right).");
      return;
    }
    setLoadingBreakdownId(taskId);
    try {
      const result = await breakdownTask(apiKey, title, due);
      updateTaskAI(taskId, {
        subtasks: result.subtasks || [],
        starterAction: result.starterAction || '',
        resources: result.resources || [],
        aiAnalyzed: true
      });
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingBreakdownId(null);
    }
  };

  const renderQuadrant = (quadrantKey, title, className, iconColor) => {
    const quadrantTasks = tasks.filter(t => t.quadrant === quadrantKey);

    return (
      <div className={`glass-panel matrix-quadrant ${className}`}>
        <div className="quadrant-header">
          <h3 className="quadrant-title" style={{ color: iconColor }}>
            {title}
          </h3>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold' }}>
            {quadrantTasks.length} {quadrantTasks.length === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        <div className="quadrant-tasks-list">
          {quadrantTasks.length === 0 ? (
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center', 
              flexGrow: 1, 
              color: 'var(--text-muted)', 
              fontSize: '12px',
              padding: '20px'
            }}>
              No tasks here. Clean slate!
            </div>
          ) : (
            quadrantTasks.map(task => (
              <div 
                key={task.id} 
                className={`task-card ${quadrantKey === 'urgent-important' && !task.completed ? 'pulse-urgency' : ''}`}
              >
                <div className="task-card-header">
                  <div 
                    className={`task-card-checkbox ${task.completed ? 'checked' : ''}`}
                    onClick={() => toggleTask(task.id)}
                  >
                    {task.completed && <Check size={12} style={{ color: '#080B11' }} />}
                  </div>

                  <span className={`task-card-title ${task.completed ? 'completed' : ''}`}>
                    {task.title}
                  </span>

                  <div className="task-card-actions">
                    {!task.completed && (
                      <button 
                        className="task-action-btn"
                        onClick={() => handleAIBreakdown(task.id, task.title, task.due)}
                        title="AI Breakdown & starter resources"
                        disabled={loadingBreakdownId === task.id}
                      >
                        <Brain size={15} style={{ color: task.aiAnalyzed ? 'var(--color-success)' : 'inherit' }} />
                      </button>
                    )}
                    {quadrantKey === 'urgent-important' && !task.completed && (
                      <button 
                        className="task-action-btn" 
                        onClick={() => onActivateRescue(task)}
                        title="Activate high-focus Rescue Mode"
                        style={{ color: 'var(--color-danger)' }}
                      >
                        <Zap size={15} />
                      </button>
                    )}
                    <button 
                      className="task-action-btn delete-btn"
                      onClick={() => deleteTask(task.id)}
                      title="Delete task"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {task.due && (
                  <div className="task-card-meta">
                    <span>
                      <Calendar size={11} /> {task.due}
                    </span>
                  </div>
                )}

                {loadingBreakdownId === task.id && (
                  <div className="ai-breakdown-box" style={{ animation: 'pulse-glow 1.5s infinite' }}>
                    <div style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>
                      Decomposing task with Gemini...
                    </div>
                  </div>
                )}

                {task.aiAnalyzed && !task.completed && (
                  <div className="ai-breakdown-box">
                    <div style={{ fontWeight: '700', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                      <Brain size={12} />
                      Actionable Plan:
                    </div>
                    {task.subtasks && task.subtasks.length > 0 && (
                      <ul className="ai-subtasks-list">
                        {task.subtasks.map((sub, idx) => (
                          <li key={idx} className="ai-subtask-item">
                            <Clock size={10} style={{ color: 'var(--text-muted)' }} />
                            <span>{sub.title} <span style={{ color: 'var(--color-primary)', fontSize: '10px' }}>({sub.duration}m)</span></span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {task.starterAction && (
                      <div className="ai-starter-action">
                        <span><strong>Kickstarter:</strong> {task.starterAction}</span>
                      </div>
                    )}

                    {task.resources && task.resources.length > 0 && (
                      <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {task.resources.map((res, idx) => (
                          <a 
                            key={idx}
                            href={res.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="action-link"
                            style={{ color: 'var(--color-primary)', fontSize: '10px' }}
                          >
                            {res.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="main-content">
      {/* Welcome Banner */}
      <div className="dashboard-header">
        <div className="user-welcome">
          <h1>Pulse Dashboard</h1>
          <p>Overcome task friction. Ship on time.</p>
        </div>
      </div>

      {/* Quick Add Bar */}
      <form onSubmit={handleSubmit} className="glass-panel quick-add-form" style={{ padding: '16px' }}>
        <input
          type="text"
          className="input-glass"
          placeholder="What are we saving from deadline? (e.g. Finish chemistry assignment)"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          required
          style={{ flexGrow: 3 }}
        />
        <select
          className="input-glass"
          value={newQuadrant}
          onChange={(e) => setNewQuadrant(e.target.value)}
          style={{ flexGrow: 1, minWidth: '150px' }}
        >
          <option value="urgent-important">🔥 Urgent & Important</option>
          <option value="important-noturgent">📅 Important (Not Urgent)</option>
          <option value="urgent-notimportant">⚡ Urgent (Not Important)</option>
          <option value="delegate-eliminate">🗑️ Delegate / Eliminate</option>
        </select>
        <input
          type="text"
          className="input-glass"
          placeholder="Deadline context (e.g., in 2 hours, tonight)"
          value={newDue}
          onChange={(e) => setNewDue(e.target.value)}
          style={{ flexGrow: 1, minWidth: '150px' }}
        />
        <button type="submit" className="btn-glass btn-primary" style={{ padding: '12px 20px' }}>
          <Plus size={18} />
          Add
        </button>
      </form>

      {/* Stats Bar */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon rescues">
            <ShieldAlert size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.totalRescues}</span>
            <span className="stat-label">Last-Minute Rescues</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon completed">
            <Award size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.completedCount}</span>
            <span className="stat-label">Tasks Rescued</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon focus">
            <Clock size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.focusTime}m</span>
            <span className="stat-label">Focus Sessions</span>
          </div>
        </div>
      </div>

      {/* 2x2 Matrix */}
      <div className="matrix-container">
        {renderQuadrant(
          'urgent-important', 
          '🔥 Urgent & Important (Do Now)', 
          'q-urgent-important', 
          'var(--color-danger)'
        )}
        {renderQuadrant(
          'important-noturgent', 
          '📅 Important (Schedule/Plan)', 
          'q-important-noturgent', 
          'var(--color-secondary)'
        )}
        {renderQuadrant(
          'urgent-notimportant', 
          '⚡ Urgent (Delegate/Automate)', 
          'q-urgent-notimportant', 
          'var(--color-warning)'
        )}
        {renderQuadrant(
          'delegate-eliminate', 
          '🗑️ Less Critical (Limit/Eliminate)', 
          'q-delegate-eliminate', 
          'var(--text-muted)'
        )}
      </div>
    </div>
  );
}
