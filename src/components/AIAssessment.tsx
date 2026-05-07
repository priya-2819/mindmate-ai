import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  Camera, 
  Scan, 
  Info, 
  Brain, 
  MousePointer2, 
  Timer,
  AlertTriangle,
  Zap,
  Eye,
  X,
  Activity,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { analyzeVoiceStress, generateEmotionalInsights } from '../lib/ai';
import { db, auth } from '../lib/firebase';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';

export default function AIAssessment() {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [report, setReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [voiceResult, setVoiceResult] = useState<any>(null);
  const [micError, setMicError] = useState<string | null>(null);
  
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const generateFullReport = async () => {
    if (!auth.currentUser) return;
    setIsGeneratingReport(true);
    try {
      const logsRef = collection(db, 'users', auth.currentUser.uid, 'moodLogs');
      const q = query(logsRef, orderBy('timestamp', 'desc'), limit(10));
      const snapshot = await getDocs(q);
      const logs = snapshot.docs.map(doc => doc.data());
      
      const insight = await generateEmotionalInsights(logs);
      setReport(insight);
    } catch (e) {
      console.error(e);
      setReport("Unable to generate AI report at this time. Please ensure you have recent mood entries.");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const [isPostureMode, setIsPostureMode] = useState(false);
  const [volume, setVolume] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);
  const startCamera = async () => {
    setCamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsPostureMode(true);
    } catch (err: any) {
      console.error("Camera access denied:", err);
      setCamError("Camera access denied. Please check your browser settings.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsPostureMode(false);
  };

  const startRecording = async () => {
    setMicError(null);
    setRecordingTime(0);
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError("Your browser does not support audio recording. Please try using a modern browser like Chrome or Firefox.");
      return;
    }

    try {
      if (navigator.permissions && (navigator.permissions as any).query) {
        try {
          const result = await navigator.permissions.query({ name: 'microphone' as any });
          if (result.state === 'denied') {
             setMicError("Microphone access is permanently blocked. To fix: Click the Lock icon in your address bar, set Microphone to 'Allow', then REFRESH this page.");
             return;
          }
        } catch (e) {}
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);
      
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((acc, val) => acc + val, 0) / dataArray.length;
        setVolume(average);
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();

      // Detect supported mime type
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorderRef.current.onstop = async () => {
        const duration = (Date.now() - startTimeRef.current) / 1000;
        if (duration < 1.5) {
          setMicError("Recording too short. Please speak for at least 2 seconds.");
          setIsAnalyzing(false);
          return;
        }

        if (audioChunksRef.current.length === 0) {
          setMicError("No audio data captured. Please check your microphone.");
          setIsAnalyzing(false);
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const result = reader.result as string;
          if (!result) return;
          const base64Audio = result.split(',')[1];
          setIsAnalyzing(true);
          try {
            const res = await analyzeVoiceStress(base64Audio, mimeType);
            setVoiceResult(res);
          } catch (error) {
            console.error("Voice analysis error:", error);
            setMicError("AI analysis failed. Please ensure you are speaking clearly.");
          } finally {
            setIsAnalyzing(false);
          }
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      startTimeRef.current = Date.now();
      
      timerIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (err: any) {
      console.error("Microphone access denied:", err);
      const errorName = err.name || "";
      const errorMessage = err.message || "";
      
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError' || errorMessage.toLowerCase().includes('denied')) {
        setMicError("Microphone access is blocked. Please: 1. Click the lock icon (🔒) in the address bar. 2. Change Microphone to 'Allow'. 3. Refresh this page. If you're on mobile, check your system settings for this browser.");
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setMicError("No microphone found. Please connect a headset or check your device settings.");
      } else if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
        setMicError("Microphone is already in use by another tab or application. Please close it and try again.");
      } else {
        setMicError(`Error accessing microphone: ${errorMessage || "Unknown error"}. Please check your device settings.`);
      }
    }
  };

  useEffect(() => {
    if (recordingTime >= 30 && isRecording) {
      stopRecording();
    }
  }, [recordingTime, isRecording]);

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
  };

  return (
    <div className="space-y-8 h-full overflow-y-auto pb-10 custom-scrollbar pr-2">
      <div className="flex items-center gap-4 p-6 glass-card bg-indigo-500/5 relative overflow-hidden">
        <div className="absolute right-[-20px] top-[-20px] w-40 h-40 bg-indigo-500/10 blur-3xl rounded-full" />
        <div className="p-4 bg-indigo-500 rounded-2xl relative z-10 shrink-0">
          <Brain className="w-8 h-8 text-white" />
        </div>
        <div className="relative z-10">
          <h2 className="text-2xl font-bold text-white">Digital Twin Core</h2>
          <p className="text-slate-400 text-sm">Your digital consciousness model and physiological analysis</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="glass-card p-6 md:col-span-2">
          <div className="flex items-center justify-between mb-6">
             <h3 className="font-semibold text-white flex items-center gap-2">
                <Sparkles size={18} className="text-indigo-400" />
                Personality Markers
             </h3>
             <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Inferred from activity</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <TraitCard label="Openness" value="84%" trend="High" />
            <TraitCard label="Resilience" value="72%" trend="+5%" />
            <TraitCard label="Focus" value="61%" trend="Stable" />
            <TraitCard label="Vulnerability" value="15%" trend="Low" />
          </div>
        </section>

        <section className="glass-card p-6 bg-indigo-500/10 border-indigo-500/20 flex flex-col justify-center text-center">
           <Zap className="w-8 h-8 text-indigo-400 mx-auto mb-3" />
           <h4 className="font-bold text-white mb-2">Twin Connectivity</h4>
           <p className="text-xs text-slate-400 mb-4">Your twin is currently synchronizing with your voice and pattern data.</p>
           <div className="flex items-center justify-center gap-1.5 h-1">
             <div className="w-12 h-1 bg-indigo-500 rounded-full animate-pulse" />
             <div className="w-4 h-1 bg-indigo-500/30 rounded-full" />
             <div className="w-2 h-1 bg-indigo-500/10 rounded-full" />
           </div>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="glass-card p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
                <Mic className="text-rose-400" size={20} />
                <h3 className="font-semibold text-white">Voice Stress Analyzer</h3>
             </div>
             <Info size={16} className="text-slate-600" />
          </div>

          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-10">
             <div className="relative flex items-center justify-center h-20 w-full">
                {isRecording ? (
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex items-end gap-1.5 h-12">
                       {[...Array(12)].map((_, i) => (
                         <motion.div 
                           key={i}
                           animate={{ 
                             height: [
                               '20%', 
                               `${Math.max(20, Math.min(100, (volume / 128) * 100 * (0.5 + Math.random() * 0.5)))}%`, 
                               '20%'
                             ] 
                           }}
                           transition={{ repeat: Infinity, duration: 0.2, delay: i * 0.05 }}
                           className="w-1.5 bg-rose-400 rounded-full"
                         />
                       ))}
                    </div>
                    <div className="flex flex-col items-center gap-2">
                       <div className="flex items-center gap-2 px-3 py-1 bg-rose-500/10 border border-rose-500/20 rounded-full">
                          <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
                          <span className="text-[10px] font-bold text-rose-400 tabular-nums">
                             {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                          </span>
                          <span className="text-[10px] text-rose-500/50 font-medium">/ 0:30</span>
                       </div>
                       <p className="text-[9px] text-rose-400/60 uppercase font-bold tracking-widest">Speak clearly...</p>
                    </div>
                  </div>
                ) : isAnalyzing ? (
                  <div className="flex flex-col items-center gap-3">
                     <RefreshCw className="w-8 h-8 text-rose-400 animate-spin" />
                     <p className="text-xs text-rose-400 font-bold animate-pulse">ANALYZING TONE...</p>
                  </div>
                ) : voiceResult ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center gap-4 w-full"
                  >
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Detected Mood</p>
                        <p className="text-lg font-bold text-white uppercase">{voiceResult.mood}</p>
                      </div>
                      <div className="w-px h-10 bg-white/10" />
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Stress Score</p>
                        <p className={`text-lg font-bold ${voiceResult.stressScore > 70 ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {voiceResult.stressScore}%
                        </p>
                      </div>
                    </div>
                    <div className="w-full max-w-[200px] bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${voiceResult.stressScore}%` }}
                        className={`h-full ${voiceResult.stressScore > 70 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      />
                    </div>
                  </motion.div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                     <Mic size={24} className="text-rose-400" />
                  </div>
                )}
             </div>
             
             <div className="text-center space-y-4">
                {micError && (
                  <div className="flex flex-col gap-3 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 max-w-[320px] mx-auto shadow-lg shadow-rose-900/10">
                    <div className="flex items-start gap-2">
                       <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                       <p className="text-left leading-relaxed font-medium">{micError}</p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={() => window.location.reload()}
                        className="w-full py-2 bg-rose-500/20 hover:bg-rose-500/30 rounded-lg text-[10px] font-bold uppercase transition-colors"
                      >
                         Refresh Page
                      </button>
                      <button 
                         onClick={() => window.open(window.location.href, '_blank')}
                         className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] font-bold uppercase transition-colors border border-white/10 text-white"
                      >
                         Open in New Tab
                      </button>
                    </div>
                  </div>
                )}
                
                <div className="flex gap-3 justify-center">
                  <button 
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isAnalyzing}
                    className={`px-8 py-2 rounded-xl font-bold transition-all shadow-lg ${
                      isRecording 
                        ? 'bg-rose-500 text-white shadow-rose-500/20 scale-105' 
                        : 'bg-white/5 border border-white/10 hover:bg-white/10 text-white'
                    }`}
                  >
                     {isRecording ? "Stop & Analyze" : voiceResult ? "Recalibrate" : "Start Voice Scan"}
                  </button>
                  
                  {voiceResult && !isRecording && (
                    <button 
                      onClick={() => setVoiceResult(null)}
                      className="p-2.5 bg-white/5 border border-white/10 rounded-xl text-slate-400 hover:text-white transition-colors"
                    >
                      <RefreshCw size={18} />
                    </button>
                  )}
                </div>
             </div>
          </div>
        </section>

        {/* Voice Result Modal (Conditional Inline) */}
        <AnimatePresence>
          {voiceResult && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
            >
              <div className="glass-card max-w-lg w-full p-8 relative overflow-hidden">
                <button onClick={() => setVoiceResult(null)} className="absolute top-4 right-4 text-slate-500 hover:text-white">
                  <X />
                </button>
                
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 bg-rose-500 rounded-2xl">
                    <Activity className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Voice Stress Report</h3>
                    <p className="text-slate-400 text-sm">Detected Mood: {voiceResult.mood}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase">Stress Score</span>
                      <span className={`text-lg font-bold ${voiceResult.stressScore > 70 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {voiceResult.stressScore}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${voiceResult.stressScore}%` }}
                        className={`h-full ${voiceResult.stressScore > 70 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-white">AI Insights</h4>
                    <p className="text-slate-300 text-sm leading-relaxed">{voiceResult.insights}</p>
                  </div>

                  {voiceResult.vocalMarkers && (
                    <div className="flex flex-wrap gap-2">
                      {voiceResult.vocalMarkers.map((marker: string) => (
                        <span key={marker} className="px-2 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold rounded border border-indigo-500/20">
                          {marker}
                        </span>
                      ))}
                    </div>
                  )}

                  <button 
                    onClick={() => setVoiceResult(null)}
                    className="w-full py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-bold transition-all"
                  >
                    Acknowledged
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <section className="glass-card p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
                <Camera className="text-emerald-400" size={20} />
                <h3 className="font-semibold text-white">Posture Recognition</h3>
             </div>
             <Scan size={16} className="text-slate-600" />
          </div>
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-6 border-2 border-dashed border-slate-800 rounded-3xl relative overflow-hidden bg-black/20">
             {isPostureMode ? (
               <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    muted 
                    playsInline 
                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    <Eye className="text-emerald-400 animate-pulse mb-2" />
                    <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest bg-black/40 px-2 py-1 rounded">Scanning Posture...</p>
                  </div>
               </div>
             ) : (
               <div className="flex flex-col items-center gap-4">
                  <Scan size={32} className="text-slate-700" />
                  {camError && (
                    <p className="text-[10px] text-rose-400 max-w-[200px] text-center">{camError}</p>
                  )}
               </div>
             )}
             <button 
               onClick={isPostureMode ? stopCamera : startCamera}
               className={`relative z-10 px-6 py-2 text-xs font-bold border rounded-lg transition-all ${
                 isPostureMode 
                   ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                   : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
               }`}
             >
               {isPostureMode ? "Disable Vision" : "Enable AI Vision"}
             </button>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         <div className="lg:col-span-2 glass-card p-6 space-y-6">
            <h3 className="text-lg font-semibold text-white">Twin Pattern Analysis</h3>
            <div className="space-y-4">
                <PatternItem icon={<MousePointer2 className="text-indigo-400" />} label="Interaction Speed" status="STABLE" color="emerald" />
                <PatternItem icon={<Timer className="text-sky-400" />} label="Sleep Patterns" status="IRREGULAR" color="amber" />
                <PatternItem icon={<Zap className="text-amber-400" />} label="Exam Stress Prediction" status="MODERATE" color="rose" />
            </div>
         </div>
         <div className="bg-gradient-to-br from-rose-500 to-amber-500 p-6 rounded-3xl flex flex-col justify-between">
            <AlertTriangle className="w-10 h-10 text-white" />
            <h3 className="text-xl font-bold text-white leading-tight">Risk Mitigation System</h3>
            <p className="text-white/80 text-sm">Automated pattern analysis for early intervention.</p>
            <button 
              onClick={generateFullReport}
              disabled={isGeneratingReport}
              className="mt-4 w-full py-3 bg-white text-rose-500 rounded-xl font-bold hover:bg-slate-100 transition-all"
            >
              {isGeneratingReport ? 'Analyzing...' : 'Generate Full Report'}
            </button>
         </div>

         <AnimatePresence>
           {report && (
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="lg:col-span-3 glass-card p-6 border-indigo-500/30 bg-indigo-500/5 relative"
             >
                <button onClick={() => setReport(null)} className="absolute top-4 right-4 text-slate-500"><X size={16} /></button>
                <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
                   <Zap size={18} className="text-indigo-400" />
                   AI Comprehensive Analysis
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">{report}</p>
             </motion.div>
           )}
         </AnimatePresence>

      </div>
    </div>
  );
}

function TraitCard({ label, value, trend }: { label: string, value: string, trend: string }) {
  return (
    <div className="flex flex-col p-3 bg-white/5 rounded-xl border border-white/5">
      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</span>
      <div className="flex items-baseline gap-2 mt-1">
        <span className="text-xl font-bold text-white">{value}</span>
        <span className="text-[10px] text-emerald-400">{trend}</span>
      </div>
    </div>
  );
}

function PatternItem({ icon, label, status, color }: any) {
  const colorMap: any = { emerald: 'text-emerald-400 bg-emerald-400/10', amber: 'text-amber-400 bg-amber-400/10', rose: 'text-rose-400 bg-rose-400/10' };
  return (
    <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
       <div className="flex items-center gap-3">
          {icon}
          <span className="text-sm font-medium text-slate-300">{label}</span>
       </div>
       <span className={`px-2 py-1 rounded text-[10px] font-bold ${colorMap[color]}`}>{status}</span>
    </div>
  );
}
