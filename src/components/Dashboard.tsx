import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  Activity, 
  Moon, 
  Zap, 
  Sparkles, 
  Smile,
  Shield,
  ArrowRight,
  Plus,
  Heart,
  Brain,
  Calendar,
  CloudRain,
  Mic,
  CheckCircle
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area 
} from 'recharts';
import { db, auth, handleFirestoreError } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, limit } from 'firebase/firestore';

const MOOD_OPTIONS = [
  { emoji: '😔', label: 'Sad', score: 20 },
  { emoji: '😐', label: 'Neutral', score: 50 },
  { emoji: '🙂', label: 'Good', score: 75 },
  { emoji: '😄', label: 'Great', score: 90 },
  { emoji: '🔥', label: 'Empowered', score: 100 },
];

const dashboardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export default function Dashboard({ onTabChange }: { onTabChange: (tab: string) => void }) {
  const [moodLogs, setMoodLogs] = useState<any[]>([]);
  const [isLogging, setIsLogging] = useState(false);
  const [prediction, setPrediction] = useState<string>("Analyzing your mental patterns...");
  const [selectedMood, setSelectedMood] = useState<any>(null);
  const [quickInsight, setQuickInsight] = useState<string | null>(null);
  const [logStatus, setLogStatus] = useState<'idle' | 'logging' | 'done'>('idle');
  const [routine, setRoutine] = useState<any[]>([]);
  const [isGeneratingRoutine, setIsGeneratingRoutine] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);

  const fetchRoutine = async (moodLabel: string) => {
    if (isGeneratingRoutine) return;
    setIsGeneratingRoutine(true);
    setUsingFallback(false);
    try {
      const { generateRoutine } = await import('../lib/ai');
      const data = await generateRoutine(moodLabel || 'Neutral', ['Reduce stress', 'Improve focus', 'Better sleep']);
      if (data && data.routine) {
        setRoutine(data.routine.map((item: any, index: number) => ({
          ...item,
          status: index === 0 ? 'next' : 'upcoming'
        })));
        if (data.isFallback) setUsingFallback(true);
      }
    } catch (error) {
      console.error("Routine generation error:", error);
    } finally {
      setIsGeneratingRoutine(false);
    }
  };

  useEffect(() => {
    if (!auth.currentUser) return;
    const logsRef = collection(db, 'users', auth.currentUser.uid, 'moodLogs');
    const q = query(logsRef, orderBy('timestamp', 'desc'), limit(7));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          time: data.timestamp?.toDate() ? new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(data.timestamp.toDate()) : '...',
          score: data.moodScore,
          stress: data.stressScore,
          label: data.moodLabel,
          raw: data
        };
      });
      setMoodLogs(logs.reverse());
      
      if (logs.length > 0) {
        const latestMood = logs[logs.length - 1];
        
        // Generate insights
        import('../lib/ai').then(({ generateEmotionalInsights }) => {
          generateEmotionalInsights(logs).then(setPrediction).catch(() => {
            setPrediction("You may experience moderate stress tomorrow based on your schedule. Try a 5-min meditation tonight.");
          });
        });

        // Generate routine if not exists
        if (routine.length === 0 && !isGeneratingRoutine) {
          fetchRoutine(latestMood.label);
        }
      }
    });

    return () => unsubscribe();
  }, [routine.length, isGeneratingRoutine]);

  const handleQuickLog = async () => {
    if (!auth.currentUser) return;
    setIsLogging(true);
    try {
      const logsRef = collection(db, 'users', auth.currentUser.uid, 'moodLogs');
      await addDoc(logsRef, {
        userId: auth.currentUser.uid,
        moodScore: Math.floor(Math.random() * 40) + 60,
        stressScore: Math.floor(Math.random() * 50),
        timestamp: serverTimestamp(),
        note: 'Quick check-in'
      });
    } catch (error) {
      handleFirestoreError(error, 'create', `users/${auth.currentUser.uid}/moodLogs`);
    } finally {
      setIsLogging(false);
    }
  };

  const handleMoodSelect = async (moodObj: any) => {
    if (!auth.currentUser || logStatus === 'logging') return;
    
    setSelectedMood(moodObj);
    setLogStatus('logging');
    setQuickInsight(null);

    try {
      // 1. Log to Firestore
      const logsRef = collection(db, 'users', auth.currentUser.uid, 'moodLogs');
      await addDoc(logsRef, {
        userId: auth.currentUser.uid,
        moodScore: moodObj.score,
        stressScore: 100 - moodObj.score, // Simple inverse for placeholder
        emoji: moodObj.emoji,
        moodLabel: moodObj.label,
        timestamp: serverTimestamp(),
        note: `Daily check-in: ${moodObj.label}`
      });

      // 2. Get AI Insight
      const { generateQuickMoodInsight } = await import('../lib/ai');
      const insight = await generateQuickMoodInsight(moodObj.label, moodObj.emoji);
      setQuickInsight(insight);
      setLogStatus('done');
      
      // 3. Refresh Routine
      fetchRoutine(moodObj.label);
      
      // Reset after 10 seconds or on next interaction
    } catch (error) {
      console.error("Mood logging error:", error);
      setLogStatus('idle');
    }
  };

  return (
    <motion.div 
      variants={dashboardVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Daily Mood Check-in */}
      <motion.section variants={itemVariants} className="glass-card p-8 border-indigo-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Smile size={100} className="text-indigo-400" />
        </div>
        
        <div className="relative z-10 text-center max-w-2xl mx-auto space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">How are you feeling today?</h2>
            <p className="text-slate-400">Your daily check-in helps your digital twin understand you better.</p>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {MOOD_OPTIONS.map((mood) => (
              <button
                key={mood.label}
                onClick={() => handleMoodSelect(mood)}
                disabled={logStatus === 'logging'}
                className={`
                  group flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all duration-300
                  ${selectedMood?.label === mood.label 
                    ? 'bg-indigo-500/20 border-indigo-500/50 scale-110 shadow-lg shadow-indigo-500/20' 
                    : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'}
                `}
              >
                <span className="text-4xl group-hover:scale-125 transition-transform">{mood.emoji}</span>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${selectedMood?.label === mood.label ? 'text-indigo-400' : 'text-slate-500'}`}>
                  {mood.label}
                </span>
              </button>
            ))}
          </div>

          {quickInsight && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-300 italic text-sm"
            >
              "{quickInsight}"
            </motion.div>
          )}

          {logStatus === 'logging' && (
            <div className="flex items-center justify-center gap-2 text-slate-400 text-xs">
              <Sparkles size={14} className="animate-pulse text-indigo-400" />
              Syncing with Digital Twin...
            </div>
          )}
        </div>
      </motion.section>

      {/* Hero Stats Section */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<Heart className="text-rose-400" />} 
          label="Mental Score" 
          value={moodLogs.length > 0 ? (moodLogs.reduce((acc, curr) => acc + curr.score, 0) / moodLogs.length).toFixed(0) : "84"} 
          trend="+12%" 
          color="rose"
        />
        <StatCard 
          icon={<Moon className="text-indigo-400" />} 
          label="Sleep Quality" 
          value="7.2h" 
          trend="+8%" 
          color="indigo"
        />
        <StatCard 
          icon={<Zap className="text-amber-400" />} 
          label="Energy Level" 
          value="High" 
          trend="Stable" 
          color="amber"
        />
        <StatCard 
          icon={<Activity className="text-emerald-400" />} 
          label="Active Streak" 
          value="12d" 
          trend="Next: 15d" 
          color="emerald"
        />
      </section>

      {/* Main Insights Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={itemVariants} className="lg:col-span-2 glass-card p-6 h-[400px] flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-white">Emotional Trends</h3>
              <p className="text-slate-400 text-sm">Monthly progression of mood & stress</p>
            </div>
            <div className="flex gap-2">
              <div className="flex items-center gap-1.5 text-xs text-indigo-400 bg-indigo-500/5 px-2 py-1 rounded-md border border-indigo-500/20">
                <div className="w-2 h-2 rounded-full bg-indigo-400" /> Mental Health
              </div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/5 px-2 py-1 rounded-md border border-emerald-500/20">
                <div className="w-2 h-2 rounded-full bg-emerald-400" /> Resilience
              </div>
            </div>
          </div>
          
          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={moodLogs.length > 0 ? moodLogs : [
                { time: 'Mon', score: 65 }, { time: 'Tue', score: 58 }, { time: 'Wed', score: 72 }
              ]}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis 
                  dataKey="time" 
                  stroke="#475569" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#f1f5f9'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#6366f1" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorScore)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Digital Twin Section */}
        <motion.div variants={itemVariants} className="glass-card p-6 overflow-hidden relative group">
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-indigo-400 mb-2">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Predictive Insight</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-4">Digital Twin Status</h3>
            
            <div className="aspect-square relative flex items-center justify-center mb-6">
               {/* Visual representation of "Digital Twin" */}
               <div className="absolute inset-0 bg-indigo-500/10 rounded-full animate-pulse" />
               <div className="relative w-40 h-40 bg-gradient-to-tr from-indigo-500/20 to-emerald-400/20 backdrop-blur-2xl rounded-full border border-white/10 flex items-center justify-center">
                  <Brain className="w-16 h-16 text-indigo-400" />
               </div>
               
               {/* Orbital Indicators */}
               <motion.div 
                 animate={{ rotate: 360 }}
                 transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                 className="absolute w-full h-full p-2"
               >
                 <div className="w-4 h-4 bg-emerald-400 rounded-full blur-[2px] shadow-lg shadow-emerald-400/50" />
               </motion.div>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-white/5 border border-white/10 rounded-2xl">
                <p className="text-sm text-slate-300">"{prediction}"</p>
              </div>
              <button 
                onClick={() => onTabChange('assessment')}
                className="w-full py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl transition-all font-semibold flex items-center justify-center gap-2"
              >
                Tune Digital Twin <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Bottom Grid: Routine & Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants} className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">AI-Powered Routine</h3>
            <div className="flex items-center gap-2">
              {usingFallback && (
                <span className="text-[10px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider animate-pulse">
                  Demo Mode
                </span>
              )}
              <button 
                onClick={() => moodLogs.length > 0 && fetchRoutine(moodLogs[moodLogs.length-1].label)}
                disabled={isGeneratingRoutine}
                className={`p-2 hover:bg-white/5 rounded-lg transition-colors text-slate-400 ${isGeneratingRoutine ? 'animate-spin' : ''}`}
                title="Refresh Routine"
              >
                 <Calendar className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="space-y-3">
             {routine.length > 0 ? (
               routine.map((item, idx) => (
                 <RoutineItem 
                   key={idx}
                   time={item.time} 
                   activity={item.activity} 
                   desc={item.benefit} 
                   status={item.status} 
                 />
               ))
             ) : (
               <>
                 {isGeneratingRoutine ? (
                   <div className="flex flex-col items-center justify-center py-8 gap-4">
                     <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
                     <p className="text-slate-400 text-sm italic">Designing your optimal day...</p>
                   </div>
                 ) : (
                   <p className="text-slate-500 text-sm italic text-center py-8">Log your mood to generate a custom routine.</p>
                 )}
               </>
             )}
          </div>
        </motion.div>

        <div className="grid grid-cols-2 gap-4">
           <QuickActionCard 
             icon={<CloudRain className="w-8 h-8 text-sky-400" />} 
             label="Thought Cleaner" 
             desc="CBT-based reframing"
           />
           <QuickActionCard 
             icon={<Activity className="w-8 h-8 text-emerald-400" />} 
             label="Mood Logs" 
             desc="Track your progress"
           />
           <QuickActionCard 
             icon={<Mic className="w-8 h-8 text-indigo-400" />} 
             label="Voice Stress" 
             desc="Analyze your tone"
           />
           <QuickActionCard 
             icon={<Plus className="w-8 h-8 text-slate-400" />} 
             label="Add Entry" 
             desc={isLogging ? "Saving..." : "Quick mood check-in"}
             onClick={handleQuickLog}
           />
        </div>
      </section>
    </motion.div>
  );
}

function StatCard({ icon, label, value, trend, color }: any) {
  return (
    <motion.div 
      variants={itemVariants}
      className="glass-card p-5 relative overflow-hidden group hover:scale-[1.02] transition-transform"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="p-2.5 rounded-xl bg-slate-800/50">
          {icon}
        </div>
        <span className={`text-xs font-bold ${trend.startsWith('+') ? 'text-emerald-400' : 'text-slate-400'}`}>
          {trend}
        </span>
      </div>
      <div>
        <p className="text-slate-400 text-sm font-medium">{label}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
      </div>
    </motion.div>
  );
}

function RoutineItem({ time, activity, desc, status }: any) {
  return (
    <div className={`p-4 rounded-2xl border transition-all ${
      status === 'next' 
        ? 'bg-indigo-500/10 border-indigo-500/20 scale-[1.02] ring-1 ring-indigo-500/20' 
        : 'bg-white/5 border-white/5'
    }`}>
      <div className="flex items-center justify-between gap-4">
         <div className="shrink-0 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase">{time}</span>
            <div className={`w-2 h-2 rounded-full mt-1 ${
              status === 'completed' ? 'bg-emerald-400' : status === 'next' ? 'bg-indigo-400 animate-pulse' : 'bg-slate-700'
            }`} />
         </div>
         <div className="flex-1">
            <h4 className="text-sm font-semibold text-white">{activity}</h4>
            <p className="text-xs text-slate-400">{desc}</p>
         </div>
         {status === 'completed' && <CheckCircle className="w-5 h-5 text-emerald-400" />}
      </div>
    </div>
  );
}

function QuickActionCard({ icon, label, desc, onClick }: any) {
  return (
    <button onClick={onClick} className="glass-card p-4 flex flex-col items-center text-center gap-3 hover:translate-y-[-4px] transition-all group">
       <div className="p-3 rounded-2xl bg-white/5 group-hover:bg-white/10 transition-colors">
         {icon}
       </div>
       <div>
         <h4 className="text-sm font-bold text-white">{label}</h4>
         <p className="text-[10px] text-slate-500 mt-1">{desc}</p>
       </div>
    </button>
  );
}
