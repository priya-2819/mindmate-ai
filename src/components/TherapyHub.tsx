import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Music, 
  Wind, 
  Brain, 
  CloudRain, 
  Zap, 
  Play, 
  Pause, 
  RefreshCw, 
  ArrowRight,
  Sparkles,
  Search,
  SkipBack,
  SkipForward,
  Volume2
} from 'lucide-react';
import { reframeThought } from '../lib/ai';

const MEDITATION_TRACKS = [
  {
    id: 1,
    title: "Deep Calm",
    type: "Binaural Beats",
    duration: "10:00",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", // Representative placeholders
    color: "from-indigo-500/20 to-emerald-500/20",
    icon: <Wind size={24} className="text-emerald-400" />
  },
  {
    id: 2,
    title: "Focus Alpha",
    type: "Beta Waves",
    duration: "15:00",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    color: "from-amber-500/20 to-orange-500/20",
    icon: <Zap size={24} className="text-amber-400" />
  },
  {
    id: 3,
    title: "Zen Garden",
    type: "Ambient Nature",
    duration: "12:00",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    color: "from-sky-500/20 to-indigo-500/20",
    icon: <CloudRain size={24} className="text-sky-400" />
  }
];

export default function TherapyHub() {
  const [thought, setThought] = useState('');
  const [reframed, setReframed] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Audio Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = MEDITATION_TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Audio play blocked", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % MEDITATION_TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + MEDITATION_TRACKS.length) % MEDITATION_TRACKS.length);
    setIsPlaying(true);
  };

  const handleReframe = async () => {
    if (!thought.trim()) return;
    setIsLoading(true);
    try {
      const result = await reframeThought(thought);
      setReframed(result);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 h-full overflow-y-auto pb-10 custom-scrollbar pr-2">
      <audio 
        ref={audioRef}
        src={currentTrack.url}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onEnded={nextTrack}
      />

      {/* Dynamic Music Therapy Section */}
      <section className={`glass-card p-4 sm:p-8 bg-gradient-to-br ${currentTrack.color} border-white/10 relative overflow-hidden transition-all duration-700`}>
         <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-6">
               <div className="flex items-center gap-2 text-indigo-400">
                  <Sparkles size={16} />
                  <span className="text-xs font-bold uppercase tracking-widest leading-none">AI Adaptive Meditation</span>
               </div>
               
               <div className="space-y-1">
                  <h2 className="text-3xl font-bold text-white tracking-tight">{currentTrack.title}</h2>
                  <p className="text-slate-400 text-sm">{currentTrack.type}</p>
               </div>

               <div className="space-y-4">
                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <input 
                      type="range"
                      min="0"
                      max={duration || 100}
                      value={currentTime}
                      onChange={handleSeek}
                      className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                    />
                    <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      <span>{formatTime(currentTime)}</span>
                      <span>-{formatTime(Math.max(0, duration - currentTime))}</span>
                    </div>
                  </div>

                  {/* Controls & Volume */}
                  <div className="flex flex-wrap items-center gap-8">
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col items-center gap-1">
                        <motion.button 
                          whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
                          whileTap={{ scale: 0.9 }}
                          onClick={prevTrack} 
                          className="w-10 h-10 flex items-center justify-center bg-white/5 text-white/70 hover:text-white rounded-full transition-colors border border-white/10"
                          title="Previous Track"
                        >
                          <SkipBack size={20} />
                        </motion.button>
                        <span className="text-[9px] text-slate-500 uppercase font-bold tracking-tighter">Prev</span>
                      </div>

                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="w-16 h-16 bg-white text-slate-900 rounded-full flex items-center justify-center shadow-xl shadow-white/10 relative group"
                      >
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={isPlaying ? 'pause' : 'play'}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ duration: 0.15 }}
                          >
                            {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
                          </motion.div>
                        </AnimatePresence>
                      </motion.button>

                      <div className="flex flex-col items-center gap-1">
                        <motion.button 
                          whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
                          whileTap={{ scale: 0.9 }}
                          onClick={nextTrack} 
                          className="w-10 h-10 flex items-center justify-center bg-white/5 text-white/70 hover:text-white rounded-full transition-colors border border-white/10"
                          title="Next Track"
                        >
                          <SkipForward size={20} />
                        </motion.button>
                        <span className="text-[9px] text-slate-500 uppercase font-bold tracking-tighter">Next</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-full border border-white/5">
                        <Volume2 size={16} className="text-white/40" />
                        <input 
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={volume}
                          onChange={(e) => setVolume(parseFloat(e.target.value))}
                          className="w-20 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white"
                        />
                      </div>
                      <div className="text-[9px] text-center font-bold text-slate-500 uppercase tracking-widest bg-white/5 py-1 rounded-md border border-white/5">
                        Track {currentTrackIndex + 1} of {MEDITATION_TRACKS.length}
                      </div>
                    </div>
                  </div>

                  {/* Quick Playlist Select */}
                  <div className="flex gap-2 pt-2">
                    {MEDITATION_TRACKS.map((track, idx) => (
                      <button
                        key={track.id}
                        onClick={() => {
                          setCurrentTrackIndex(idx);
                          setIsPlaying(true);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all border ${
                          currentTrackIndex === idx 
                          ? 'bg-white/20 border-white/30 text-white shadow-lg' 
                          : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {track.title}
                      </button>
                    ))}
                  </div>
                </div>
             </div>

            <div className="relative flex items-center justify-center py-6">
               {/* Animated Visualizer */}
               <div className="absolute flex items-center gap-2 h-20 opacity-40">
                  {[...Array(20)].map((_, i) => (
                    <motion.div 
                      key={i}
                      animate={isPlaying ? {
                        height: [
                          '20%', 
                          `${20 + Math.random() * 80}%`, 
                          '20%'
                        ]
                      } : { height: '10%' }}
                      transition={{ 
                        repeat: Infinity, 
                        duration: 0.5 + Math.random() * 0.5,
                        delay: i * 0.05 
                      }}
                      className="w-1 bg-white rounded-full"
                    />
                  ))}
               </div>

               <motion.div 
                 animate={{ rotate: isPlaying ? 360 : 0 }}
                 transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                 className="relative w-48 h-48 border border-white/10 rounded-full flex items-center justify-center"
               >
                 <div className="w-40 h-40 border border-white/20 rounded-full flex items-center justify-center">
                    <motion.div 
                      animate={isPlaying ? { scale: [1, 1.05, 1] } : {}}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-32 h-32 bg-white/5 backdrop-blur-sm border border-white/30 rounded-full flex items-center justify-center shadow-inner"
                    >
                      {currentTrack.icon}
                    </motion.div>
                 </div>
               </motion.div>
            </div>
         </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
         {/* Thought Cleaner (CBT) */}
         <section className="glass-card p-6 space-y-6">
            <div className="flex items-center gap-3">
               <Brain className="text-sky-400" />
               <h3 className="text-lg font-semibold text-white">CBT Thought Cleaner</h3>
            </div>
            <div className="space-y-4">
               <p className="text-sm text-slate-400 leading-relaxed">Turn negative, self-defeating thoughts into constructive perspectives using AI-powered Cognitive Behavioral Therapy.</p>
               <div className="space-y-2">
                  <textarea 
                    value={thought}
                    onChange={(e) => setThought(e.target.value)}
                    placeholder="Example: 'I'll never be able to finish this project on time...'"
                    className="w-full bg-slate-900/50 border border-slate-700/50 rounded-2xl p-4 text-sm focus:border-indigo-500/50 focus:ring-0 transition-all resize-none h-24"
                  />
                  <button 
                    onClick={handleReframe}
                    disabled={isLoading || !thought.trim()}
                    className="w-full py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                  >
                    {isLoading ? <RefreshCw className="animate-spin" size={18} /> : <>Cleanse Thought <Sparkles size={16} /></>}
                  </button>
               </div>
            </div>

            <AnimatePresence>
               {reframed && (
                 <motion.div 
                   initial={{ opacity: 0, scale: 0.95 }}
                   animate={{ opacity: 1, scale: 1 }}
                   className="p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl space-y-3"
                 >
                    <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Constructive Reframe</h4>
                    <p className="text-slate-200 text-sm leading-relaxed">{reframed.reframed}</p>
                 </motion.div>
               )}
            </AnimatePresence>
         </section>

         {/* Mini-Games Therapy */}
         <section className="glass-card p-6 flex flex-col justify-between">
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <Zap className="text-amber-400" />
                  <h3 className="text-lg font-semibold text-white">Gamified Therapy</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                   <GameCard icon={<Wind className="text-sky-400" />} label="Breathing" desc="Rhythmic flow" />
                   <GameCard icon={<CloudRain className="text-indigo-400" />} label="Ambient" desc="Sound creator" />
                   <GameCard icon={<ArrowRight className="text-emerald-400" />} label="Reflex" desc="Stress tapper" />
                   <GameCard icon={<Search className="text-amber-400" />} label="Zen" desc="Pattern match" />
                </div>
            </div>
            <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-between">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-500 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/20">
                     <Sparkles className="text-white w-5 h-5" />
                  </div>
                  <div>
                     <p className="text-xs font-bold text-white">Daily Streak: 12 days</p>
                     <p className="text-[10px] text-slate-500">300 XP to next level</p>
                  </div>
               </div>
               <button className="text-xs font-bold text-amber-500 hover:underline">Claim Rewards</button>
            </div>
         </section>
      </div>
    </div>
  );
}

function GameCard({ icon, label, desc }: any) {
  return (
    <button className="p-4 bg-white/5 border border-white/5 rounded-2xl flex flex-col items-center text-center gap-2 hover:bg-white/10 transition-all">
       <div className="p-2 bg-slate-800 rounded-lg">{icon}</div>
       <div>
         <p className="text-sm font-bold text-white">{label}</p>
         <p className="text-[10px] text-slate-500">{desc}</p>
       </div>
    </button>
  );
}
