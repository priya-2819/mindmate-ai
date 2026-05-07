import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Mail, 
  Camera, 
  Save, 
  Shield, 
  Bell, 
  Settings,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { updateProfile } from 'firebase/auth';

const profileVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.6, staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 }
};

export default function Profile() {
  const [displayName, setDisplayName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  // Camera state
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (auth.currentUser) {
      setDisplayName(auth.currentUser.displayName || '');
      setPhotoURL(auth.currentUser.photoURL || '');
    }
  }, []);

  useEffect(() => {
    if (showCamera && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [showCamera, cameraStream]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      // Diagnostic check for permission state if supported
      if (navigator.permissions && (navigator.permissions as any).query) {
        try {
          const result = await navigator.permissions.query({ name: 'camera' as any });
          if (result.state === 'denied') {
             setCameraError("Camera access is permanently blocked. To fix: Click the Lock icon in your address bar, set Camera to 'Allow', then REFRESH this page.");
             setShowCamera(true); // Still show the modal to display the error
             return;
          }
        } catch (e) {
          // Fallback to direct request
        }
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 720 }
        } 
      });
      setCameraStream(stream);
      setShowCamera(true);
    } catch (err: any) {
      console.error("Camera access error:", err);
      const errorName = err.name || "";
      const errorMessage = (err.message || "").toLowerCase();
      
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError' || errorMessage.includes('denied')) {
        setCameraError("Camera access is blocked. Please: 1. Click the lock icon (🔒) in the address bar. 2. Change Camera to 'Allow'. 3. Refresh this page.");
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setCameraError("No camera found. Please connect a webcam or check your device settings.");
      } else {
        setCameraError("Failed to access camera: " + (err.message || "Unknown error"));
      }
      setShowCamera(true);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraError(null);
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setPhotoURL(dataUrl);
        stopCamera();
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setIsSaving(true);
    setMessage(null);

    try {
      await updateProfile(auth.currentUser, {
        displayName,
        photoURL
      });
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      // Reset message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error updating profile:", error);
      setMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div 
      variants={profileVariants}
      initial="hidden"
      animate="visible"
      className="max-w-4xl mx-auto space-y-8 pb-12"
    >
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Your Profile</h1>
          <p className="text-slate-400 mt-1">Manage your digital identity and account settings.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <AnimatePresence>
          {showCamera && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-md"
            >
              <div className="glass-card max-w-lg w-full p-8 space-y-6 relative border-indigo-500/30 shadow-2xl shadow-indigo-500/10">
                <button 
                  onClick={stopCamera}
                  className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
                >
                  <X size={24} />
                </button>
                
                <div className="text-center">
                  <h3 className="text-xl font-bold text-white flex items-center justify-center gap-2">
                    <Sparkles className="text-indigo-400" size={20} />
                    Face Capture
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">Position your face in the center of the frame.</p>
                </div>

                <div className="relative aspect-square rounded-2xl overflow-hidden border-2 border-white/10 bg-black shadow-inner">
                  {cameraError ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-slate-900">
                      <AlertTriangle size={48} className="text-rose-500 mb-4" />
                      <p className="text-sm text-rose-400 font-medium leading-relaxed">{cameraError}</p>
                      <div className="flex flex-col gap-2 mt-6 w-full max-w-[240px]">
                        <button 
                          onClick={() => window.location.reload()}
                          className="w-full py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 rounded-lg text-xs font-bold uppercase transition-colors"
                        >
                          Refresh Page
                        </button>
                        <button 
                           onClick={() => window.open(window.location.href, '_blank')}
                           className="w-full py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs font-bold uppercase transition-colors border border-white/10"
                        >
                           Open in New Tab
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted 
                        className="w-full h-full object-cover -scale-x-100"
                      />
                      <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none rounded-full ring-[2px] ring-indigo-500/50" />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                         <div className="w-48 h-48 border-2 border-dashed border-white/20 rounded-full" />
                      </div>
                    </>
                  )}
                </div>

                <canvas ref={canvasRef} className="hidden" />

                <div className="flex gap-4">
                  <button 
                    onClick={stopCamera}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-semibold transition-all border border-white/10"
                  >
                    {cameraError ? 'Close' : 'Cancel'}
                  </button>
                  {!cameraError && (
                    <button 
                      onClick={capturePhoto}
                      className="flex-1 py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
                    >
                      <RefreshCw size={18} /> Capture
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Left Column: Avatar & Quick Info */}
        <motion.div variants={itemVariants} className="space-y-6">
          <div className="glass-card p-8 text-center flex flex-col items-center gap-6">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-indigo-500/30 ring-8 ring-indigo-500/5 group-hover:border-indigo-500/50 transition-all duration-300">
                {photoURL ? (
                  <img src={photoURL} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center text-slate-500">
                    <User size={48} />
                  </div>
                )}
              </div>
              <button 
                onClick={startCamera}
                className="absolute bottom-1 right-1 w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center cursor-pointer hover:bg-indigo-400 transition-colors shadow-lg border-2 border-slate-900 group-hover:scale-110 transition-transform"
              >
                <Camera size={18} className="text-white" />
              </button>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white">{displayName || 'Soul Guide User'}</h2>
              <p className="text-sm text-slate-500 flex items-center justify-center gap-1.5">
                <Mail size={12} /> {auth.currentUser?.email}
              </p>
            </div>

            <div className="w-full pt-6 border-t border-white/5 grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Joined</p>
                <p className="text-sm text-white font-medium">Apr 2024</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</p>
                <p className="text-sm text-emerald-400 font-medium">Verified</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 space-y-4">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Shield size={18} className="text-indigo-400" />
              Security
            </h3>
            <div className="space-y-3">
              <button className="w-full px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 text-sm rounded-lg border border-white/5 transition-all text-left flex items-center justify-between">
                Change Password <Settings size={14} />
              </button>
              <button className="w-full px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 text-sm rounded-lg border border-white/5 transition-all text-left flex items-center justify-between">
                Two-Factor Auth <span className="text-[10px] bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded uppercase font-bold">Recommended</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Edit Profile */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSave} className="glass-card p-8 space-y-8">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-lg font-semibold text-white">Account Details</h3>
              <button 
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-semibold transition-all disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : <><Save size={18} /> Save Changes</>}
              </button>
            </div>

            {message && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl flex items-center gap-3 ${
                  message.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                }`}
              >
                {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                <p className="text-sm font-medium">{message.text}</p>
              </motion.div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Display Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input 
                    type="text" 
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="Enter your name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input 
                    type="email" 
                    value={auth.currentUser?.email || ''}
                    disabled
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-slate-400 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Avatar URL</label>
                <div className="relative">
                  <Camera className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input 
                    type="url" 
                    value={photoURL}
                    onChange={(e) => setPhotoURL(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono text-sm"
                    placeholder="https://images.unsplash.com/photo-..."
                  />
                </div>
                <p className="text-[10px] text-slate-500 italic pl-1 mt-1">Paste a URL image from Unsplash or another direct link provider.</p>
              </div>
            </div>

            <div className="pt-6 border-t border-white/5">
              <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <Bell size={18} className="text-indigo-400" />
                Notification Preferences
              </h3>
              <div className="space-y-4">
                <PreferenceToggle label="Daily Routine Reminders" description="Get notified about your AI-powered routine." enabled />
                <PreferenceToggle label="Emotion Alerts" description="Receive insights when significant stress patterns are detected." enabled />
                <PreferenceToggle label="Community Updates" description="Notifications for replies and reactions on your posts." />
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </motion.div>
  );
}

function PreferenceToggle({ label, description, enabled = false }: { label: string, description: string, enabled?: boolean }) {
  const [isActive, setIsActive] = useState(enabled);
  return (
    <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
      <div className="space-y-0.5">
        <h4 className="text-sm font-semibold text-white">{label}</h4>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <button 
        onClick={(e) => { e.preventDefault(); setIsActive(!isActive); }}
        className={`w-12 h-6 rounded-full transition-all relative ${isActive ? 'bg-indigo-500' : 'bg-slate-700'}`}
      >
        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isActive ? 'right-1' : 'left-1'}`} />
      </button>
    </div>
  );
}
