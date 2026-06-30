import React, { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import Dashboard from './components/Dashboard';
import RescueMode from './components/RescueMode';
import ChatAssistant from './components/ChatAssistant';
import SettingsModal from './components/SettingsModal';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [rescueTask, setRescueTask] = useState(null);

  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem('pulse_stats');
    return saved ? JSON.parse(saved) : {
      totalRescues: 2,
      completedCount: 4,
      focusTime: 50
    };
  });

  // Fetch tasks from fullstack API on mount
  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
      if (!res.ok) throw new Error('Failed to load tasks');
      const data = await res.json();
      
      // Normalize _id to id so existing components work perfectly
      const normalized = data.map(t => ({
        ...t,
        id: t._id || t.id
      }));
      setTasks(normalized);
    } catch (err) {
      console.error('Error fetching tasks from server:', err);
    }
  };

  // Persist Stats Locally (specific to this browser session)
  useEffect(() => {
    localStorage.setItem('pulse_stats', JSON.stringify(stats));
  }, [stats]);

  const handleAddTask = async (title, quadrant, due) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, quadrant, due })
      });
      if (!res.ok) throw new Error('Failed to save task');
      const saved = await res.json();
      
      const normalized = { ...saved, id: saved._id || saved.id };
      setTasks((prev) => [normalized, ...prev]);
    } catch (err) {
      console.error('Error adding task:', err);
    }
  };

  const handleToggleTask = async (taskId) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const nextCompleted = !task.completed;
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: nextCompleted })
      });
      if (!res.ok) throw new Error('Failed to update task');
      const updated = await res.json();
      
      const normalized = { ...updated, id: updated._id || updated.id };
      setTasks((prev) => prev.map((t) => (t.id === taskId ? normalized : t)));
      
      // Stats updating
      if (nextCompleted) {
        setStats((s) => ({ ...s, completedCount: s.completedCount + 1 }));
      } else {
        setStats((s) => ({ ...s, completedCount: Math.max(0, s.completedCount - 1) }));
      }
    } catch (err) {
      console.error('Error updating task state:', err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete task');
      
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (rescueTask && rescueTask.id === taskId) {
        setRescueTask(null);
      }
    } catch (err) {
      console.error('Error deleting task:', err);
    }
  };

  const handleUpdateTaskAI = async (taskId, aiDetails) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(aiDetails)
      });
      if (!res.ok) throw new Error('Failed to save AI details');
      const updated = await res.json();
      
      const normalized = { ...updated, id: updated._id || updated.id };
      setTasks((prev) => prev.map((t) => (t.id === taskId ? normalized : t)));
    } catch (err) {
      console.error('Error saving AI task breakdown:', err);
    }
  };

  const handleAddTasksFromAI = async (newTasksList) => {
    try {
      const promises = newTasksList.map(t => 
        fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: t.title, quadrant: t.quadrant, due: t.due })
        }).then(res => {
          if (!res.ok) throw new Error('API insert failed');
          return res.json();
        })
      );
      
      const savedTasks = await Promise.all(promises);
      const normalized = savedTasks.map(t => ({ ...t, id: t._id || t.id }));
      setTasks((prev) => [...normalized, ...prev]);
    } catch (err) {
      console.error('Error adding tasks from AI:', err);
    }
  };

  const handleUpdateTasksFromAI = (completedUpdates) => {
    completedUpdates.forEach((update) => {
      if (update.completed) {
        handleToggleTask(update.id.toString());
      }
    });
  };

  const handleActivateRescue = (task) => {
    setRescueTask(task);
    setStats((s) => ({
      ...s,
      totalRescues: s.totalRescues + 1
    }));
  };

  const handleCompleteRescue = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: true })
      });
      if (!res.ok) throw new Error('Failed to complete task');
      const updated = await res.json();
      
      const normalized = { ...updated, id: updated._id || updated.id };
      setTasks((prev) => prev.map((t) => (t.id === taskId ? normalized : t)));
      
      setStats((s) => ({
        ...s,
        completedCount: s.completedCount + 1,
        focusTime: s.focusTime + 25
      }));
      setRescueTask(null);
    } catch (err) {
      console.error('Error completing rescued task:', err);
    }
  };

  return (
    <div className="app-container">
      {/* Floating Settings Gear */}
      <button 
        className="btn-glass settings-btn" 
        onClick={() => setIsSettingsOpen(true)}
        title="Settings & Server Key Status"
      >
        <Settings size={18} />
      </button>

      {/* Main Workspace (Dashboard OR Rescue Focus Mode) */}
      {rescueTask ? (
        <RescueMode 
          task={rescueTask} 
          apiKey="backend_managed" // Pass a truthy value so it enables AI coach features
          onCloseRescue={() => setRescueTask(null)}
          onCompleteTask={handleCompleteRescue}
        />
      ) : (
        <Dashboard 
          tasks={tasks}
          addTask={handleAddTask}
          toggleTask={handleToggleTask}
          deleteTask={handleDeleteTask}
          updateTaskAI={handleUpdateTaskAI}
          apiKey="backend_managed" // Pass truthy value to enable AI breakdown calls
          onActivateRescue={handleActivateRescue}
          stats={stats}
        />
      )}

      {/* Persistent Chat Assistant Pane */}
      <ChatAssistant 
        tasks={tasks}
        onAddTasksFromAI={handleAddTasksFromAI}
        onUpdateTasksFromAI={handleUpdateTasksFromAI}
        apiKey="backend_managed" // Pass truthy value to enable chat UI
      />

      {/* Settings Modal Overlay */}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey="configured_on_backend"
        onSave={() => {}}
      />
    </div>
  );
}
