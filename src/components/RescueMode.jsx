import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, AlertOctagon, CheckCircle, Volume2, Sparkles } from 'lucide-react';
import { getCoachingMoment } from '../services/gemini';

export default function RescueMode({ task, apiKey, onCloseRescue, onCompleteTask }) {
  // 25 minutes for focus
  const FOCUS_TIME = 25 * 60;
  const BREAK_TIME = 5 * 60;

  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isRunning, setIsRunning] = useState(false);
  const [timerType, setTimerType] = useState('focus'); // 'focus' | 'break'
  const [coachingLogs, setCoachingLogs] = useState([
    { text: `Rescue Mission Activated! Objective: Rescuing "${task.title}" before it's too late.`, type: 'info' }
  ]);
  const [loadingCoach, setLoadingCoach] = useState(false);

  const timerRef = useRef(null);
  const audioContextRef = useRef(null);

  // Play white-noise or ambient sound when timer is running
  // We can use Web Audio API to synthesize a low focus hum/ambient synth sound natively!
  const playFocusSound = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Generate a soft low-frequency oscillator hum for deep work focus
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(100, ctx.currentTime); // low hum
      
      gainNode.gain.setValueAtTime(0.02, ctx.currentTime); // very soft
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      
      return { osc, gainNode };
    } catch (e) {
      console.warn("AudioContext block/not supported", e);
      return null;
    }
  };

  const soundInstance = useRef(null);

  useEffect(() => {
    if (isRunning && timerType === 'focus') {
      soundInstance.current = playFocusSound();
    } else {
      if (soundInstance.current) {
        try {
          soundInstance.current.osc.stop();
        } catch (e) {}
        soundInstance.current = null;
      }
    }
    return () => {
      if (soundInstance.current) {
        try {
          soundInstance.current.osc.stop();
        } catch (e) {}
      }
    };
  }, [isRunning, timerType]);

  // Timer loop
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsRunning(false);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isRunning]);

  // Dynamic coaching triggers based on time progress
  useEffect(() => {
    // Coach every 5 minutes (300 seconds elapsed)
    const timeElapsed = (timerType === 'focus' ? FOCUS_TIME : BREAK_TIME) - timeLeft;
    if (timeElapsed > 0 && timeElapsed % 300 === 0 && isRunning) {
      triggerAICoach();
    }
  }, [timeLeft]);

  const handleTimerComplete = () => {
    if (timerType === 'focus') {
      setTimerType('break');
      setTimeLeft(BREAK_TIME);
      addLog("Focus session finished! Take a 5-minute break. Rest your mind.", 'success');
      playNotificationBeep();
    } else {
      setTimerType('focus');
      setTimeLeft(FOCUS_TIME);
      addLog("Break over. Back to focus! You are in the flow now.", 'info');
      playNotificationBeep();
    }
  };

  const playNotificationBeep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  };

  const addLog = (text, type = 'info') => {
    setCoachingLogs((prev) => [{ text, type }, ...prev]);
  };

  const triggerAICoach = async () => {
    if (!apiKey) return;
    setLoadingCoach(true);
    try {
      const motivationalText = await getCoachingMoment(apiKey, task.title, timeLeft);
      addLog(`Coach: "${motivationalText}"`, 'info');
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingCoach(false);
    }
  };

  const handleToggleTimer = () => {
    setIsRunning(!isRunning);
    if (!isRunning) {
      addLog("Timer started. Distractions blocked. Lock in.", 'info');
    } else {
      addLog("Timer paused. Take a breath and resume immediately.", 'info');
    }
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setTimeLeft(timerType === 'focus' ? FOCUS_TIME : BREAK_TIME);
    addLog("Timer reset.", 'info');
  };

  const handleCompleted = () => {
    addLog("Incredible! Task rescued and completed!", 'success');
    setIsRunning(false);
    setTimeout(() => {
      onCompleteTask(task.id);
    }, 1000);
  };

  const totalDuration = timerType === 'focus' ? FOCUS_TIME : BREAK_TIME;
  const progressPercent = ((totalDuration - timeLeft) / totalDuration) * 100;
  
  // Circumference of circular timer progress ring
  // radius r = 120, circumference = 2 * pi * r = 753.98
  const strokeCircumference = 2 * Math.PI * 120;
  const strokeOffset = strokeCircumference - (progressPercent / 100) * strokeCircumference;

  // Format time display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="glass-panel" style={{ height: 'calc(100vh - 48px)', padding: '24px', overflowY: 'auto' }}>
      <div className="rescue-layout">
        {/* Left Timer Panel */}
        <div className="rescue-timer-section">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-danger)', fontWeight: '800', marginBottom: '8px' }}>
            <AlertOctagon className="pulse-urgency" size={24} style={{ borderRadius: '50%' }} />
            <span>RESCUE MISSION IN PROGRESS</span>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '24px' }}>
            {task.title}
          </h2>

          <div className="timer-ring-container">
            <svg className="timer-circle-svg">
              <defs>
                <linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--color-danger)" />
                  <stop offset="100%" stopColor="var(--color-secondary)" />
                </linearGradient>
              </defs>
              <circle className="timer-circle-bg" cx="140" cy="140" r="120" />
              <circle 
                className="timer-circle-progress" 
                cx="140" 
                cy="140" 
                r="120" 
                strokeDasharray={strokeCircumference}
                strokeDashoffset={strokeOffset}
              />
            </svg>
            <div className="timer-digital-display">
              <span>{formatTime(timeLeft)}</span>
              <span className="timer-label">{timerType === 'focus' ? 'Lock In Focus' : 'Mind Rest'}</span>
            </div>
          </div>

          <div className="timer-controls" style={{ marginBottom: '24px' }}>
            <button className="btn-glass" onClick={handleResetTimer} title="Reset Timer">
              <RotateCcw size={16} />
            </button>
            <button className="btn-glass btn-primary" onClick={handleToggleTimer} style={{ width: '130px', justifyContent: 'center' }}>
              {isRunning ? <Pause size={16} /> : <Play size={16} />}
              {isRunning ? 'Pause' : 'Start Focus'}
            </button>
            {apiKey && (
              <button 
                className="btn-glass" 
                onClick={triggerAICoach} 
                disabled={loadingCoach}
                title="Request dynamic AI Coach advice"
              >
                <Sparkles size={16} style={{ color: 'var(--color-primary)' }} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px', width: '100%', justifyContent: 'center' }}>
            <button className="btn-glass btn-danger" onClick={onCloseRescue} style={{ flex: 1 }}>
              Abort Mission
            </button>
            <button className="btn-glass" onClick={handleCompleted} style={{ flex: 1, backgroundColor: 'rgba(0, 245, 160, 0.15)', borderColor: 'var(--color-success)', color: 'var(--color-success)' }}>
              <CheckCircle size={16} />
              Rescued!
            </button>
          </div>

          {timerType === 'focus' && isRunning && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '20px', color: 'var(--text-muted)', fontSize: '11px' }}>
              <Volume2 size={12} className="text-primary" />
              <span>Ambient focus hum playing to block distraction...</span>
            </div>
          )}
        </div>

        {/* Right Coach/Progress Panel */}
        <div className="rescue-motivational-feed glass-panel" style={{ background: 'rgba(0,0,0,0.15)' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '800', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} className="text-primary" style={{ color: 'var(--color-primary)' }} />
            AI Coach Log
          </h3>

          <div className="motivational-log">
            {coachingLogs.map((log, index) => (
              <div key={index} className={`coach-log-bubble ${log.type}`}>
                {log.text}
              </div>
            ))}
          </div>

          {/* Subtask view if any */}
          {task.aiAnalyzed && task.subtasks && task.subtasks.length > 0 && (
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px', marginTop: 'auto' }}>
              <h4 style={{ fontSize: '12px', fontWeight: '800', marginBottom: '8px', color: 'var(--text-secondary)' }}>
                MISSION CHECKLIST
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {task.subtasks.map((sub, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-primary)' }} />
                    <span style={{ color: 'var(--text-primary)' }}>{sub.title}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>({sub.duration}m)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
