import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Lock, Mail, ArrowRight, Loader2, Chrome } from 'lucide-react';
import { loginWithEmail, registerWithEmail, signInWithGoogle, resetPassword } from '../lib/firebase';

export default function Auth() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(email, password);
      }
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('Email/Password login is not enabled in Firebase. Please enable it in the Firebase Console > Authentication > Sign-in method.');
      } else {
        setError(err.message || 'An error occurred during authentication');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setError('Please enter your email address to reset password');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setMessage('Password reset link sent to your email');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1A1A2E] flex items-center justify-center p-4 relative overflow-hidden font-sans select-none">
      {/* Background Decorative Elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute top-[20%] right-[10%] w-[150px] h-[150px] bg-pink-500/10 blur-[80px] rounded-full pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm z-10"
      >
        {/* Tabs */}
        <div className="flex gap-12 mb-16 justify-center relative">
          <button 
            onClick={() => { setMode('signin'); setError(null); setMessage(null); }}
            className={`text-xl font-semibold transition-all duration-300 relative pb-3 px-2 ${mode === 'signin' ? 'text-white' : 'text-gray-500 hover:text-gray-400'}`}
          >
            Sign In
            {mode === 'signin' && (
              <motion.div 
                layoutId="activeTabUnderline"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-pink-500 via-orange-400 to-pink-500 rounded-full" 
              />
            )}
          </button>
          <button 
            onClick={() => { setMode('signup'); setError(null); setMessage(null); }}
            className={`text-xl font-semibold transition-all duration-300 relative pb-3 px-2 ${mode === 'signup' ? 'text-white' : 'text-gray-500 hover:text-gray-400'}`}
          >
            Sign Up
            {mode === 'signup' && (
              <motion.div 
                layoutId="activeTabUnderline"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-pink-500 via-orange-400 to-pink-500 rounded-full" 
              />
            )}
          </button>
        </div>

        <div className="space-y-6">
          <button 
            onClick={() => signInWithGoogle()}
            className="w-full py-5 bg-white text-slate-900 rounded-full font-bold tracking-widest hover:bg-gray-100 active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-lg shadow-white/10"
          >
            <Chrome size={20} />
            CONTINUE WITH GOOGLE
          </button>

          <div className="flex items-center gap-4 py-2">
            <div className="h-px flex-1 bg-white/5" />
            <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest whitespace-nowrap">or use email</span>
            <div className="h-px flex-1 bg-white/5" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 text-pink-400/80">
                <Mail size={18} />
              </div>
              <input 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Username"
                className="w-full bg-[#16213E]/50 border border-white/5 rounded-2xl py-4 pl-14 pr-6 text-white placeholder:text-gray-500 outline-none focus:ring-1 focus:ring-pink-500/30 transition-all shadow-inner text-sm"
                required
              />
            </div>

            <div className="relative">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 text-pink-400/80">
                <Lock size={18} />
              </div>
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-[#16213E]/50 border border-white/5 rounded-2xl py-4 pl-14 pr-6 text-white placeholder:text-gray-500 outline-none focus:ring-1 focus:ring-pink-500/30 transition-all shadow-inner text-sm"
                required
              />
            </div>

            {error && (
              <motion.p 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-rose-400 text-[10px] text-center font-medium leading-tight"
              >
                {error}
              </motion.p>
            )}

            {message && (
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-emerald-400 text-[10px] text-center font-medium leading-tight"
              >
                {message}
              </motion.p>
            )}

            <button 
              disabled={loading}
              className="w-full py-4 bg-white/5 border border-white/10 text-white rounded-full font-bold text-sm tracking-widest hover:bg-white/10 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin mx-auto" size={18} /> : (mode === 'signin' ? 'LOGIN' : 'SIGN UP')}
            </button>
          </form>
        </div>

        <div className="mt-12 text-center">
          <button 
            type="button"
            onClick={handleResetPassword}
            className="text-gray-400 hover:text-white text-sm font-medium transition-colors"
          >
            Forgot password?
          </button>
        </div>
      </motion.div>
    </div>
  );
}
