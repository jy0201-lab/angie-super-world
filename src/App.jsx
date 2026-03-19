import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy,
  Star,
  BarChart3,
  Gift,
  CheckCircle2,
  ChevronLeft,
  Calendar,
  Trash2,
  Settings,
  History,
  Sparkles,
  Heart,
  Rocket,
  Clock3,
  XCircle,
  Pause,
  Play
} from 'lucide-react';

// Default tasks if none are saved
const DEFAULT_TASKS = [
  { id: 'teeth', label: 'Brush Teeth', icon: '🪥' },
  { id: 'toilet', label: 'Go to Toilet', icon: '🚽' },
  { id: 'clothes', label: 'Get Dressed', icon: '👕' },
  { id: 'water', label: 'Drink Water', icon: '💧' },
  { id: 'hair', label: 'Brush Hair', icon: '💇‍♀️' },
  { id: 'apron', label: 'Wear School Apron', icon: '🎽' },
  { id: 'backpack', label: 'Check Backpack', icon: '🎒' },
  { id: 'shoes', label: 'Pick Shoes', icon: '👟' },
  { id: 'mask', label: 'Put on Mask', icon: '😷' }
];

// Default rewards if none are saved
const DEFAULT_REWARDS = [
  { id: 'small', title: 'Small Prize', cost: 5, icon: '🍬' },
  { id: 'medium', title: 'Medium Prize', cost: 15, icon: '🧸' },
  { id: 'big', title: 'Big Prize', cost: 30, icon: '🎡' }
];

// Icon options for tasks and rewards
const ICON_OPTIONS = [
  "✨", "🪥", "🚽", "👕", "💧", "💇‍♀️", "🎽", "🎒", "👟", "😷",
  "🍬", "🧸", "🎡", "🍦", "🍭", "🍫", "🍩", "🎬", "🎮", "🛹",
  "🛌", "⏰", "🚿", "🧼", "🧴", "👗", "👒", "🧦", "🍱", "🍎",
  "🥛", "📚", "✏️", "🎨", "🐶", "🪴", "🧘", "🎵", "☀️", "🌈"
];

const ADMIN_PASSWORD = "2026";
const DEFAULT_TIMER_MINUTES = 25;

const App = () => {
  const [view, setView] = useState('home');
  const [stars, setStars] = useState(0);
  const [history, setHistory] = useState({});
  const [redemptions, setRedemptions] = useState([]);
  const [tasks, setTasks] = useState(DEFAULT_TASKS);
  const [rewards, setRewards] = useState(DEFAULT_REWARDS);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentTasks, setCurrentTasks] = useState({});
  const [message, setMessage] = useState(null);
  const [incompleteStreak, setIncompleteStreak] = useState(0);
  const [timerMinutes, setTimerMinutes] = useState(DEFAULT_TIMER_MINUTES);
  const [draftTimerMinutes, setDraftTimerMinutes] = useState(DEFAULT_TIMER_MINUTES);

  const [remainingSeconds, setRemainingSeconds] = useState(DEFAULT_TIMER_MINUTES * 60);
  const [isPaused, setIsPaused] = useState(false);

  // Admin State
  const [passwordInput, setPasswordInput] = useState("");
  const [newTaskLabel, setNewTaskLabel] = useState("");
  const [newTaskIcon, setNewTaskIcon] = useState(ICON_OPTIONS[0]);
  const [newRewardLabel, setNewRewardLabel] = useState("");
  const [newRewardIcon, setNewRewardIcon] = useState(ICON_OPTIONS[10]);
  const [newRewardCost, setNewRewardCost] = useState(5);

  const timerIntervalRef = useRef(null);
  const timeoutHandledRef = useRef(false);

  const today = new Date().toISOString().split('T')[0];

  const getDerivedIncompleteStreak = (savedHistory, currentTasksList) => {
    const dates = Object.keys(savedHistory).sort().reverse();
    let count = 0;

    for (const date of dates) {
      const dayTasks = savedHistory[date] || {};
      const dayComplete = currentTasksList.every(t => dayTasks[t.id]);
      if (dayComplete) break;
      count += 1;
    }

    return count % 3;
  };

  useEffect(() => {
    const savedStars = localStorage.getItem('angie_stars');
    const savedHistory = localStorage.getItem('angie_history');
    const savedRedemptions = localStorage.getItem('angie_redemptions');
    const savedTasks = localStorage.getItem('angie_tasks');
    const savedRewards = localStorage.getItem('angie_rewards');
    const savedStartDate = localStorage.getItem('angie_start_date');
    const savedIncompleteStreak = localStorage.getItem('angie_incomplete_streak');
    const savedTimerMinutes = localStorage.getItem('angie_timer_minutes');
    const savedActiveChallenge = localStorage.getItem('angie_active_challenge');

    const parsedTasks = savedTasks ? JSON.parse(savedTasks) : DEFAULT_TASKS;
    const parsedHistory = savedHistory ? JSON.parse(savedHistory) : {};

    if (savedStars) setStars(parseInt(savedStars, 10));
    setHistory(parsedHistory);

    if (savedRedemptions) setRedemptions(JSON.parse(savedRedemptions));
    if (savedTasks) setTasks(parsedTasks);
    if (savedRewards) setRewards(JSON.parse(savedRewards));

    if (savedStartDate) {
      setStartDate(savedStartDate);
    } else {
      localStorage.setItem('angie_start_date', today);
      setStartDate(today);
    }

    if (savedIncompleteStreak !== null) {
      setIncompleteStreak(Math.max(0, Math.min(3, parseInt(savedIncompleteStreak, 10) || 0)));
    } else {
      const derived = getDerivedIncompleteStreak(parsedHistory, parsedTasks);
      setIncompleteStreak(derived);
      localStorage.setItem('angie_incomplete_streak', derived.toString());
    }

    if (savedTimerMinutes) {
       const parsedMinutes = Math.max(1, parseInt(savedTimerMinutes, 10) || DEFAULT_TIMER_MINUTES);
      setTimerMinutes(parsedMinutes);
      setDraftTimerMinutes(parsedMinutes);
      setRemainingSeconds(parsedMinutes * 60);
    } else {
      setDraftTimerMinutes(DEFAULT_TIMER_MINUTES);
    }

    if (savedActiveChallenge) {
      try {
        const parsed = JSON.parse(savedActiveChallenge);
        if (parsed?.date === today && !parsed?.completed) {
          setCurrentTasks(parsed.tasks || {});
          setRemainingSeconds(Math.max(0, parsed.remainingSeconds ?? DEFAULT_TIMER_MINUTES * 60));
          setIsPaused(!!parsed.isPaused);
        } else {
          localStorage.removeItem('angie_active_challenge');
        }
      } catch {
        localStorage.removeItem('angie_active_challenge');
      }
    }
  }, [today]);

  useEffect(() => {
    localStorage.setItem('angie_stars', stars.toString());
    localStorage.setItem('angie_history', JSON.stringify(history));
    localStorage.setItem('angie_redemptions', JSON.stringify(redemptions));
    localStorage.setItem('angie_tasks', JSON.stringify(tasks));
    localStorage.setItem('angie_rewards', JSON.stringify(rewards));
    localStorage.setItem('angie_incomplete_streak', incompleteStreak.toString());
    localStorage.setItem('angie_timer_minutes', timerMinutes.toString());
  }, [stars, history, redemptions, tasks, rewards, incompleteStreak, timerMinutes]);

  useEffect(() => {
    if (view !== 'challenge' || isPaused) return;

    clearTimerInterval();

    timerIntervalRef.current = setInterval(() => {
      setRemainingSeconds(prev => {
        if (prev <= 1) {
          clearTimerInterval();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearTimerInterval();
  }, [view, isPaused]);

  useEffect(() => {
    if (view === 'challenge') {
      saveActiveChallenge(currentTasks, remainingSeconds, isPaused);
    }
  }, [currentTasks, remainingSeconds, isPaused, view]);

  useEffect(() => {
    if (view === 'challenge' && !isPaused && remainingSeconds === 0 && !timeoutHandledRef.current) {
      timeoutHandledRef.current = true;
      handleTimeUp();
    }
  }, [remainingSeconds, isPaused, view]);

  useEffect(() => {
    if (view !== 'failed') return;
    const timeout = setTimeout(() => {
      setView('home');
    }, 1800);

    return () => clearTimeout(timeout);
  }, [view]);

  const clearTimerInterval = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  const showToast = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 2500);
  };

  const saveActiveChallenge = (tasksState, seconds, paused) => {
    localStorage.setItem('angie_active_challenge', JSON.stringify({
      date: today,
      tasks: tasksState,
      remainingSeconds: seconds,
      isPaused: paused,
      completed: false
    }));
  };

  const clearActiveChallenge = () => {
    localStorage.removeItem('angie_active_challenge');
    clearTimerInterval();
  };

  const startOrResumeChallenge = () => {
    const savedActiveChallenge = localStorage.getItem('angie_active_challenge');

    timeoutHandledRef.current = false;

    if (savedActiveChallenge) {
      try {
        const parsed = JSON.parse(savedActiveChallenge);
        if (parsed?.date === today && !parsed?.completed) {
          setCurrentTasks(parsed.tasks || {});
          setRemainingSeconds(Math.max(0, parsed.remainingSeconds ?? timerMinutes * 60));
          setIsPaused(!!parsed.isPaused);
          setView('challenge');
          return;
        }
      } catch {
        localStorage.removeItem('angie_active_challenge');
      }
    }

    const freshSeconds = timerMinutes * 60;
    setCurrentTasks({});
    setRemainingSeconds(freshSeconds);
    setIsPaused(false);
    saveActiveChallenge({}, freshSeconds, false);
    setView('challenge');
  };

  const applyIncompleteRule = () => {
    const nextCount = incompleteStreak + 1;

    if (nextCount >= 3) {
      setStars(prev => Math.max(0, prev - 1));
      setIncompleteStreak(0);
      showToast("3 misses. -1 star");
    } else {
      setIncompleteStreak(nextCount);
      showToast("Time's up");
    }
  };

  const handleSuccess = () => {
    const completedTasks = {};
    tasks.forEach(task => {
      completedTasks[task.id] = true;
    });

    const newHistory = { ...history, [today]: completedTasks };
    setHistory(newHistory);

    const alreadyEarned = history[today] && tasks.every(t => history[today][t.id]);
    if (!alreadyEarned) {
      setStars(prev => prev + 1);
    }

    setIncompleteStreak(0);
    setCurrentTasks(completedTasks);
    setIsPaused(false);
    clearActiveChallenge();
    localStorage.removeItem('angie_active_challenge');
    setView('congrats');
  };

  const handleTimeUp = () => {
    const savedResult = { ...currentTasks };
    const newHistory = { ...history, [today]: savedResult };

    setHistory(newHistory);
    setIsPaused(false);
    clearActiveChallenge();
    applyIncompleteRule();
    setView('failed');
  };

  const handleTaskToggle = (taskId) => {
    const updatedTasks = { ...currentTasks, [taskId]: !currentTasks[taskId] };
    setCurrentTasks(updatedTasks);

    const allDone = tasks.every(task => updatedTasks[task.id]);
    if (allDone) {
      handleSuccess();
    }
  };

  const handlePauseResume = () => {
    if (isPaused) {
      timeoutHandledRef.current = false;
      setIsPaused(false);
    } else {
      clearTimerInterval();
      setIsPaused(true);
    }
  };
  const handleApplyTimerMinutes = () => {
    const safeMinutes = Math.max(1, parseInt(draftTimerMinutes, 10) || 1);

    setTimerMinutes(safeMinutes);
    setRemainingSeconds(safeMinutes * 60);
    setIsPaused(false);

    localStorage.removeItem('angie_active_challenge');

    showToast(`Timer set to ${safeMinutes} min`);
  };

  const handleRedeem = (reward) => {
    if (stars >= reward.cost) {
      setStars(prev => prev - reward.cost);
      const newRedemption = {
        id: Date.now(),
        date: today,
        title: reward.title,
        cost: reward.cost,
        icon: reward.icon
      };
      setRedemptions([newRedemption, ...redemptions]);
      showToast(`Redeemed ${reward.title}`);
    } else {
      showToast("Not enough stars");
    }
  };

  const getStats = () => {
    const taskMissCounts = {};
    tasks.forEach(t => {
      taskMissCounts[t.id] = 0;
    });

    Object.values(history).forEach(dayTasks => {
      tasks.forEach(t => {
        if (!dayTasks[t.id]) taskMissCounts[t.id] += 1;
      });
    });

    return taskMissCounts;
  };

  const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, seconds);
    const mm = Math.floor(safeSeconds / 60).toString().padStart(2, '0');
    const ss = (safeSeconds % 60).toString().padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const timerTextClass = remainingSeconds <= 60
    ? 'text-red-500'
    : remainingSeconds <= 300
      ? 'text-rose-500'
      : 'text-purple-600';

  // --- VIEW RENDERS ---

  const renderHome = () => (
    <div className="flex flex-col items-center justify-center p-6 min-h-screen bg-[#FDF8FF] overflow-hidden relative">
      <div className="absolute top-10 left-10 text-4xl opacity-20 animate-bounce">🎈</div>
      <div className="absolute top-40 right-10 text-4xl opacity-20 animate-pulse">☁️</div>
      <div className="absolute bottom-20 left-20 text-4xl opacity-20 animate-spin-slow">🌈</div>

      <div className="relative text-center mb-10 animate-in fade-in slide-in-from-top-10 duration-700">
        <div className="bg-white/80 backdrop-blur-sm border-2 border-purple-200 px-6 py-2 rounded-full inline-flex items-center space-x-2 mb-4 shadow-sm">
          <Heart className="text-pink-400 fill-pink-400" size={16} />
          <span className="text-purple-600 font-black text-xs uppercase tracking-[0.2em]">HERO COMMAND CENTER</span>
        </div>

        <div className="relative inline-block">
          <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-b from-purple-600 to-indigo-700 leading-none pb-2">
            ANGIE'S
          </h1>
          <h2 className="text-5xl font-black text-purple-400 tracking-tighter -mt-2">
            SUPER WORLD
          </h2>
          <div className="absolute -right-8 top-0 text-3xl rotate-12">🎖️</div>
        </div>

        <p className="text-purple-300 font-bold mt-4 italic text-sm">
          "Ready?"
        </p>
      </div>

      <div className="mb-6 group cursor-default">
        <div className="bg-white px-10 py-5 rounded-[4rem] shadow-[0_15px_30px_rgba(139,92,246,0.15)] border-b-8 border-yellow-200 flex items-center space-x-4 transition-all group-hover:scale-105 group-hover:-rotate-2">
          <div className="bg-gradient-to-br from-yellow-300 to-orange-400 p-3 rounded-full shadow-lg">
            <Star className="text-white fill-white" size={40} />
          </div>
          <div className="flex flex-col items-start leading-none">
            <span className="text-6xl font-black text-yellow-600">{stars}</span>
            <span className="text-xs font-black text-yellow-400 uppercase tracking-widest mt-1">STAR POWER</span>
          </div>
        </div>
      </div>

      <div className="mb-10 bg-white/85 border border-rose-100 rounded-3xl px-6 py-4 shadow-sm text-center">
        <div className="text-[10px] font-black text-rose-300 uppercase tracking-[0.2em] mb-1">
          Incomplete Count
        </div>
        <div className="text-3xl font-black text-rose-500">{incompleteStreak} / 3</div>
        <div className="text-xs text-rose-300 font-bold mt-1">3 times = lose 1 star</div>
      </div>

      <div className="w-full max-w-sm space-y-5 z-10 px-4">
        <button
          onClick={startOrResumeChallenge}
          className="w-full group relative bg-gradient-to-br from-purple-500 to-indigo-600 p-8 rounded-[3rem] shadow-[0_15px_40px_rgba(79,70,229,0.3)] border-b-8 border-indigo-800 transition-all hover:-translate-y-2 active:translate-y-1 active:border-b-0"
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex flex-col items-start">
              <span className="text-white font-black text-3xl leading-none">START</span>
              <span className="text-purple-200 font-black text-lg leading-none mt-2">
                {timerMinutes} min
              </span>
            </div>
            <div className="bg-white/20 p-4 rounded-3xl group-hover:scale-110 transition-transform">
              <Rocket className="text-white" size={40} />
            </div>
          </div>
        </button>

        <button
          onClick={() => setView('rewards')}
          className="w-full group bg-gradient-to-br from-pink-400 to-rose-500 p-6 rounded-[2.5rem] shadow-[0_10px_30px_rgba(244,63,94,0.2)] border-b-8 border-rose-700 transition-all hover:-translate-y-1 active:translate-y-1 active:border-b-0"
        >
          <div className="flex items-center justify-between">
            <div className="flex flex-col items-start text-left">
              <span className="text-white font-black text-2xl">TREASURES</span>
              <p className="text-rose-100 font-bold uppercase text-[10px] tracking-widest">Get your prizes</p>
            </div>
            <Gift className="text-white/80 group-hover:rotate-12 transition-transform" size={32} />
          </div>
        </button>
      </div>

      <div className="mt-16 w-full max-w-xs flex items-center justify-center space-x-6 text-gray-300">
        <button
          onClick={() => setView('stats')}
          className="flex items-center space-x-1 hover:text-cyan-400 transition-colors font-black text-[10px] uppercase tracking-wider"
        >
          <BarChart3 size={14} /> <span>Stats</span>
        </button>
        <span className="w-1 h-1 bg-gray-200 rounded-full"></span>
        <button
          onClick={() => setView('adminAuth')}
          className="flex items-center space-x-1 hover:text-purple-400 transition-colors font-black text-[10px] uppercase tracking-wider"
        >
          <Settings size={14} /> <span>Parent Mode</span>
        </button>
      </div>
    </div>
  );

  const renderAdminAuth = () => (
    <div className="flex flex-col items-center justify-center p-6 min-h-screen bg-white">
      <div className="bg-purple-50 p-10 rounded-[3rem] shadow-xl w-full max-w-sm border-2 border-purple-100">
        <h2 className="text-2xl font-black text-center text-purple-700 mb-8 uppercase tracking-tighter">Enter Command Code</h2>
        <input
          type="password"
          placeholder="Password"
          className="w-full p-5 bg-white border-2 border-purple-100 rounded-2xl mb-6 text-center text-2xl font-black outline-none focus:border-purple-500"
          value={passwordInput}
          onChange={(e) => setPasswordInput(e.target.value)}
        />
        <div className="grid grid-cols-1 gap-3">
          <button
            onClick={() => {
              if (passwordInput === ADMIN_PASSWORD) setView('admin');
              else showToast("Wrong Code");
            }}
            className="bg-purple-600 text-white font-black p-5 rounded-2xl shadow-lg active:scale-95 transition-transform"
          >
            ENTER SYSTEM
          </button>
          <button onClick={() => { setView('home'); setPasswordInput(""); }} className="text-purple-400 font-bold p-3">Cancel</button>
        </div>
      </div>
    </div>
  );

  const renderAdmin = () => (
    <div className="p-6 max-w-lg mx-auto pb-24 min-h-screen bg-gray-50">
      <div className="flex items-center justify-between mb-8">
        <button onClick={() => setView('home')} className="p-2 bg-white rounded-full shadow-sm"><ChevronLeft /></button>
        <h2 className="text-xl font-black text-gray-800 uppercase italic">Admin Settings</h2>
        <div className="w-8"></div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm mb-6 border border-gray-100">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Manual Star Count</h3>
        <div className="flex items-center justify-between bg-yellow-50 p-5 rounded-2xl border-2 border-yellow-100">
          <button onClick={() => setStars(prev => Math.max(0, prev - 1))} className="w-12 h-12 bg-white rounded-full shadow-md text-2xl font-black">-</button>
          <span className="text-4xl font-black text-yellow-600">{stars} ⭐</span>
          <button onClick={() => setStars(prev => prev + 1)} className="w-12 h-12 bg-white rounded-full shadow-md text-2xl font-black">+</button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm mb-6 border border-gray-100">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Incomplete Count</h3>
        <div className="bg-rose-50 p-5 rounded-2xl border border-rose-100">
          <div className="flex items-center justify-between">
            <span className="font-black text-rose-500">Daily Incomplete Count</span>
            <input
              type="number"
              min="0"
              max="3"
              className="w-24 text-center font-black text-rose-500 outline-none bg-white rounded-xl py-3"
              value={incompleteStreak}
              onChange={(e) => {
                const value = Math.max(0, Math.min(3, parseInt(e.target.value, 10) || 0));
                setIncompleteStreak(value);
              }}
            />
          </div>
          <p className="text-xs text-rose-300 font-bold mt-3">Set between 0 and 3</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm mb-6 border border-gray-100">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Timer</h3>
        <div className="bg-indigo-50 p-5 rounded-2xl border border-indigo-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center text-indigo-500 font-black">
              <Clock3 className="mr-2" size={18} />
              <span>Countdown Minutes</span>
            </div>
            <input
               type="number"
                min="1"
               className="w-24 text-center font-black text-indigo-600 outline-none bg-white rounded-xl py-3"
                value={draftTimerMinutes}
                onChange={(e) => setDraftTimerMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
            />
          </div>
              <button
                onClick={handleApplyTimerMinutes}
                className="w-full mt-4 bg-indigo-600 text-white font-black p-3 rounded-xl text-sm"
              >
                Confirm Timer Change
              </button>

        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm mb-6 border border-gray-100">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Daily Missions List</h3>
        <div className="space-y-2 mb-6">
          {tasks.map(task => (
            <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex items-center">
                <span className="mr-3 text-xl">{task.icon}</span>
                <span className="font-bold text-gray-700">{task.label}</span>
              </div>
              <button onClick={() => setTasks(tasks.filter(t => t.id !== task.id))} className="text-red-300 p-2"><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
        <div className="bg-purple-50 p-4 rounded-2xl space-y-3">
          <div className="flex space-x-2">
            <input className="flex-1 bg-white p-3 rounded-xl outline-none text-sm" placeholder="New Mission Name" value={newTaskLabel} onChange={(e) => setNewTaskLabel(e.target.value)} />
            <select className="w-16 bg-white p-3 rounded-xl appearance-none text-center" value={newTaskIcon} onChange={(e) => setNewTaskIcon(e.target.value)}>
              {ICON_OPTIONS.map(icon => <option key={icon} value={icon}>{icon}</option>)}
            </select>
          </div>
          <button
            onClick={() => {
              if (!newTaskLabel) return;
              setTasks([...tasks, { id: Date.now().toString(), label: newTaskLabel, icon: newTaskIcon }]);
              setNewTaskLabel("");
            }}
            className="w-full bg-purple-600 text-white font-black p-3 rounded-xl text-sm"
          >
            + Add Mission
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Rewards Management</h3>
        <div className="space-y-2 mb-6">
          {rewards.map(reward => (
            <div key={reward.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex items-center">
                <span className="mr-3 text-xl">{reward.icon}</span>
                <div>
                  <p className="font-bold text-gray-700 leading-tight">{reward.title}</p>
                  <p className="text-[10px] font-black text-pink-500 uppercase">{reward.cost} Stars</p>
                </div>
              </div>
              <button onClick={() => setRewards(rewards.filter(r => r.id !== reward.id))} className="text-red-300 p-2"><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
        <div className="bg-pink-50 p-4 rounded-2xl space-y-3">
          <div className="flex space-x-2">
            <input className="flex-1 bg-white p-3 rounded-xl outline-none text-sm" placeholder="Reward Name" value={newRewardLabel} onChange={(e) => setNewRewardLabel(e.target.value)} />
            <select className="w-16 bg-white p-3 rounded-xl appearance-none text-center" value={newRewardIcon} onChange={(e) => setNewRewardIcon(e.target.value)}>
              {ICON_OPTIONS.map(icon => <option key={icon} value={icon}>{icon}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-3 bg-white p-3 rounded-xl">
            <span className="text-[10px] font-black text-gray-400 uppercase flex-1">Cost (Stars):</span>
            <input type="number" className="w-16 text-center font-black text-pink-500 outline-none" value={newRewardCost} onChange={(e) => setNewRewardCost(parseInt(e.target.value, 10) || 0)} />
          </div>
          <button
            onClick={() => {
              if (!newRewardLabel) return;
              setRewards([...rewards, { id: Date.now().toString(), title: newRewardLabel, icon: newRewardIcon, cost: newRewardCost }]);
              setNewRewardLabel("");
            }}
            className="w-full bg-pink-500 text-white font-black p-3 rounded-xl text-sm"
          >
            + Add Reward
          </button>
        </div>
      </div>
    </div>
  );

  const renderChallenge = () => (
    <div className="p-6 max-w-lg mx-auto bg-white min-h-screen">
      <div className="flex items-center mb-8">
        <button onClick={() => setView('home')} className="p-2 bg-gray-50 rounded-full mr-4"><ChevronLeft /></button>
        <h2 className="text-2xl font-black text-purple-700 uppercase tracking-tighter">Checklist</h2>
      </div>

      <div className="bg-purple-50 rounded-[2.5rem] p-6 shadow-inner mb-8 border-2 border-purple-100">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center text-purple-400 font-bold text-xs tracking-widest uppercase">
            <Calendar className="mr-2" size={14} /> {today}
          </div>

          <div className={`bg-white px-4 py-2 rounded-full flex items-center shadow-sm transition-all ${remainingSeconds <= 60 ? 'scale-110 ring-4 ring-red-100' : ''}`}>
            <Clock3 className={`mr-2 ${timerTextClass}`} size={18} />
            <span className={`font-black text-2xl tabular-nums tracking-wider ${timerTextClass}`}>
              {formatTime(remainingSeconds)}
            </span>
          </div>
        </div>

        <div className="mb-6 flex justify-center">
          <button
            onClick={handlePauseResume}
            className={`inline-flex items-center px-5 py-3 rounded-2xl font-black shadow-sm transition-all ${
              isPaused
                ? 'bg-green-500 text-white'
                : 'bg-amber-400 text-white'
            }`}
          >
            {isPaused ? <Play size={18} className="mr-2" /> : <Pause size={18} className="mr-2" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>
        </div>

        {isPaused && (
          <div className="mb-5 text-center text-sm font-black text-amber-500">
            Timer paused
          </div>
        )}

        <div className="space-y-3">
          {tasks.map(task => (
            <div
              key={task.id}
              onClick={() => handleTaskToggle(task.id)}
              className={`flex items-center p-5 rounded-2xl cursor-pointer border-2 transition-all ${
                currentTasks[task.id] ? 'bg-white border-green-400 shadow-md scale-[0.98]' : 'bg-white/50 border-transparent'
              }`}
            >
              <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center mr-4 transition-colors ${
                currentTasks[task.id] ? 'bg-green-500 border-green-500' : 'bg-white border-gray-200'
              }`}>
                {currentTasks[task.id] && <CheckCircle2 className="text-white" size={28} />}
              </div>
              <span className="text-3xl mr-4">{task.icon}</span>
              <span className={`text-xl font-black ${currentTasks[task.id] ? 'text-green-700/40 line-through' : 'text-gray-700'}`}>
                {task.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderRewards = () => (
    <div className="p-6 max-w-lg mx-auto pb-20 bg-rose-50 min-h-screen">
      <div className="flex items-center mb-8">
        <button onClick={() => setView('home')} className="p-2 bg-white rounded-full shadow-sm mr-4"><ChevronLeft /></button>
        <h2 className="text-2xl font-black text-rose-600 uppercase tracking-tighter">Treasures</h2>
      </div>

      <div className="bg-white p-8 rounded-[2.5rem] flex items-center justify-center mb-10 shadow-lg border-b-8 border-rose-100">
        <div className="text-center">
          <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest mb-2">Available Power</p>
          <div className="flex items-center space-x-2">
            <Star className="text-yellow-400 fill-yellow-400" size={32} />
            <span className="text-5xl font-black text-rose-500">{stars}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 mb-12">
        {rewards.map(reward => (
          <div key={reward.id} className="bg-white p-6 rounded-[2rem] shadow-md flex items-center justify-between border-2 border-rose-50">
            <div className="flex items-center">
              <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center text-4xl mr-4">{reward.icon}</div>
              <div>
                <h3 className="text-xl font-black text-gray-800 leading-tight">{reward.title}</h3>
                <p className="text-rose-500 font-black text-sm">{reward.cost} STARS</p>
              </div>
            </div>
            <button
              onClick={() => handleRedeem(reward)}
              disabled={stars < reward.cost}
              className={`px-8 py-4 rounded-2xl font-black transition-all ${
                stars >= reward.cost ? 'bg-rose-500 text-white shadow-lg active:scale-95' : 'bg-gray-100 text-gray-300'
              }`}
            >
              CLAIM
            </button>
          </div>
        ))}
      </div>

      {redemptions.length > 0 && (
        <div className="animate-in fade-in duration-700">
          <div className="flex items-center space-x-2 mb-6 text-rose-300">
            <History size={18} />
            <h3 className="text-sm font-black uppercase tracking-widest">Treasure History</h3>
          </div>
          <div className="space-y-3">
            {redemptions.map((item) => (
              <div key={item.id} className="bg-white/60 backdrop-blur-sm p-5 rounded-3xl border border-rose-50 flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-2xl mr-4">{item.icon}</span>
                  <div>
                    <p className="font-bold text-gray-700">{item.title}</p>
                    <p className="text-[9px] text-gray-400 font-black uppercase">{item.date}</p>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  <span className="text-rose-400 font-black">-{item.cost}</span>
                  <div className="flex space-x-0.5 mt-0.5">
                    {[...Array(Math.min(item.cost, 5))].map((_, i) => <Star key={i} size={8} className="fill-rose-100 text-rose-100" />)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderStats = () => {
    const missCounts = getStats();
    return (
      <div className="p-6 max-w-lg mx-auto bg-cyan-50 min-h-screen">
        <div className="flex items-center mb-8">
          <button onClick={() => setView('home')} className="p-2 bg-white rounded-full shadow-sm mr-4"><ChevronLeft /></button>
          <h2 className="text-2xl font-black text-cyan-700 uppercase tracking-tighter">Hero Progress</h2>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border-2 border-cyan-100">
          <div className="text-center mb-10">
            <p className="text-gray-300 font-black uppercase tracking-widest text-[10px] mb-2">Total Power Earned</p>
            <p className="text-7xl font-black text-cyan-600 leading-none">{stars} ⭐</p>
          </div>

          <div className="bg-cyan-50 p-5 rounded-3xl flex items-center justify-between text-[10px] mb-10 border border-cyan-100">
            <div className="text-center flex-1">
              <p className="text-cyan-400 font-black uppercase mb-1">Activated On</p>
              <p className="font-black text-cyan-700 text-sm">{startDate}</p>
            </div>
            <div className="h-10 w-px bg-cyan-200"></div>
            <div className="text-center flex-1">
              <p className="text-cyan-400 font-black uppercase mb-1">Today</p>
              <p className="font-black text-cyan-700 text-sm">{today}</p>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="font-black text-cyan-800 text-xs uppercase tracking-widest mb-6 border-b-2 border-cyan-50 pb-3 flex items-center">
              <Sparkles size={16} className="mr-2" /> Mission Performance
            </h3>
            {tasks.map(task => (
              <div key={task.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                <div className="flex items-center">
                  <span className="text-xl mr-4">{task.icon}</span>
                  <span className="font-black text-gray-500 text-sm">{task.label}</span>
                </div>
                <div className="flex items-center space-x-2 bg-gray-50 px-3 py-1 rounded-full">
                  <span className={`font-black text-sm ${missCounts[task.id] > 0 ? 'text-rose-400' : 'text-cyan-500'}`}>{missCounts[task.id]}</span>
                  <span className="text-[8px] font-black text-gray-300 uppercase">Misses</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderCongrats = () => (
    <div className="flex flex-col items-center justify-center p-6 text-center min-h-screen bg-indigo-600 overflow-hidden relative">
      <div className="absolute top-16 left-10 text-yellow-300 animate-bounce"><Star className="fill-yellow-300" size={28} /></div>
      <div className="absolute top-28 right-12 text-yellow-200 animate-pulse"><Star className="fill-yellow-200" size={20} /></div>
      <div className="absolute bottom-24 left-16 text-yellow-300 animate-ping"><Star className="fill-yellow-300" size={22} /></div>
      <div className="absolute bottom-28 right-10 text-yellow-200 animate-bounce"><Star className="fill-yellow-200" size={26} /></div>

      <div className="bg-white p-12 rounded-[4rem] shadow-2xl relative max-w-sm w-full animate-in zoom-in duration-500 border-b-[16px] border-indigo-200">
        <div className="bg-yellow-400 text-white p-6 rounded-full w-28 h-28 flex items-center justify-center mx-auto mb-8 shadow-2xl animate-bounce">
          <Trophy size={60} />
        </div>
        <h2 className="text-5xl font-black text-indigo-700 mb-3 tracking-tighter leading-tight">DONE!</h2>
        <p className="text-2xl text-indigo-300 font-black mb-10">+1 STAR</p>
        <button onClick={() => setView('home')} className="w-full bg-indigo-600 text-white py-6 rounded-3xl font-black text-2xl shadow-xl hover:scale-105 transition-transform uppercase tracking-tighter">
          HOME
        </button>
      </div>
    </div>
  );

  const renderFailed = () => (
    <div className="flex flex-col items-center justify-center p-6 text-center min-h-screen bg-rose-500">
      <div className="bg-white p-10 rounded-[3rem] shadow-2xl max-w-sm w-full animate-in zoom-in duration-300 border-b-[14px] border-rose-200">
        <div className="bg-rose-100 text-rose-500 p-5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <XCircle size={52} />
        </div>
        <h2 className="text-4xl font-black text-rose-500 mb-2">TIME UP</h2>
        <p className="text-rose-300 font-black text-lg">Try again tomorrow</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen font-sans selection:bg-purple-100 antialiased bg-[#FDFDFF]">
      {message && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-50 bg-gray-900/90 text-white px-8 py-4 rounded-full font-black text-xs uppercase tracking-widest shadow-2xl animate-in slide-in-from-top-4">
          {message}
        </div>
      )}

      {view === 'home' && renderHome()}
      {view === 'adminAuth' && renderAdminAuth()}
      {view === 'admin' && renderAdmin()}
      {view === 'challenge' && renderChallenge()}
      {view === 'rewards' && renderRewards()}
      {view === 'stats' && renderStats()}
      {view === 'congrats' && renderCongrats()}
      {view === 'failed' && renderFailed()}
    </div>
  );
};

export default App;