/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  MessageCircle, 
  LayoutDashboard, 
  Users, 
  Music, 
  Settings, 
  Bell, 
  Activity,
  Smile,
  Mic,
  Brain,
  Zap,
  Moon,
  Calendar,
  CloudRain,
  LogIn,
  LogOut,
  User
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, signInWithGoogle } from './lib/firebase';

// Modules
import Dashboard from './components/Dashboard';
import AIAssessment from './components/AIAssessment';
import Chatbot from './components/Chatbot';
import Community from './components/Community';
import TherapyHub from './components/TherapyHub';
import Profile from './components/Profile';
import Auth from './components/Auth';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAlertActive, setIsAlertActive] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  // Background Atmosphere effect based on mood (simulated)
  const getAtmosphereClass = () => {
    switch(activeTab) {
      case 'chat': return 'bg-indigo-900/20';
      case 'therapy': return 'bg-emerald-900/20';
      case 'dashboard': return 'bg-slate-900/20';
      default: return 'bg-slate-900/20';
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-slate-100 font-sans selection:bg-indigo-500/30 overflow-hidden">
      {/* Dynamic Background Atmosphere */}
      <div className={`fixed inset-0 transition-colors duration-1000 -z-10 ${getAtmosphereClass()}`}>
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-600/10 blur-[120px]" />
      </div>

      {/* Main Layout Container */}
      <div className="flex h-screen max-w-[1600px] mx-auto p-4 gap-4 overflow-hidden">
        
        {/* Navigation Sidebar */}
        <nav className="w-20 md:w-64 flex flex-col items-center md:items-start p-4 bg-slate-900/40 backdrop-blur-xl border border-slate-800/50 rounded-3xl shrink-0">
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="p-2 bg-indigo-500 rounded-xl">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <span className="hidden md:block font-bold text-xl tracking-tight text-white">MindMate</span>
          </div>

          <div className="flex flex-col gap-2 w-full flex-1">
            <NavItem 
              active={activeTab === 'dashboard'} 
              icon={<LayoutDashboard />} 
              label="Overview" 
              onClick={() => setActiveTab('dashboard')} 
            />
            <NavItem 
              active={activeTab === 'chat'} 
              icon={<MessageCircle />} 
              label="AI Companion" 
              onClick={() => setActiveTab('chat')} 
            />
            <NavItem 
              active={activeTab === 'assessment'} 
              icon={<Brain />} 
              label="Digital Twin" 
              onClick={() => setActiveTab('assessment')} 
            />
            <NavItem 
              active={activeTab === 'therapy'} 
              icon={<Music />} 
              label="Therapy Hub" 
              onClick={() => setActiveTab('therapy')} 
            />
            <NavItem 
              active={activeTab === 'community'} 
              icon={<Users />} 
              label="Peer Support" 
              onClick={() => setActiveTab('community')} 
            />
          </div>

          <div className="w-full pt-4 border-t border-slate-800/50 space-y-2">
            <NavItem 
              active={activeTab === 'profile'} 
              icon={<User />} 
              label="Profile" 
              onClick={() => setActiveTab('profile')} 
            />
            <NavItem 
              active={activeTab === 'settings'} 
              icon={<Settings />} 
              label="Settings" 
              onClick={() => setActiveTab('settings')} 
            />
            <button 
              onClick={() => signOut(auth)}
              className="flex items-center gap-4 px-4 py-3 w-full rounded-2xl transition-all text-slate-500 hover:text-rose-400 hover:bg-rose-500/5"
            >
              <LogOut size={22} />
              <span className="hidden md:block font-medium text-sm">Sign Out</span>
            </button>
          </div>
        </nav>

        {/* Content Area */}
        <main className="flex-1 relative overflow-hidden bg-slate-900/20 backdrop-blur-md border border-slate-800/30 rounded-3xl flex flex-col">
          <header className="p-6 flex items-center justify-between shrink-0 border-b border-slate-800/30">
            <div>
              <h1 className="text-2xl font-semibold text-white capitalize">{activeTab}</h1>
              <p className="text-slate-400 text-sm">Hi {user.displayName?.split(' ')[0]}, how are you feeling?</p>
            </div>
            
            <div className="flex items-center gap-4">
              <button className="p-2 rounded-full hover:bg-slate-800 transition-colors relative">
                <Bell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full" />
              </button>
              <button 
                onClick={() => setActiveTab('profile')}
                className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-emerald-400 border border-white/20 p-px hover:scale-105 transition-transform"
              >
                <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center overflow-hidden">
                   {user.photoURL ? (
                     <img src={user.photoURL} alt={user.displayName} referrerPolicy="no-referrer" />
                   ) : (
                     <User className="w-6 h-6 text-slate-300" />
                   )}
                </div>
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
            <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && <Dashboard onTabChange={setActiveTab} />}
              {activeTab === 'chat' && <Chatbot />}
              {activeTab === 'assessment' && <AIAssessment />}
              {activeTab === 'community' && <Community />}
              {activeTab === 'therapy' && <TherapyHub />}
              {activeTab === 'profile' && <Profile />}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Emergency Risk Alert Overlay (Global) */}
      <AnimatePresence>
        {isAlertActive && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          >
            <div className="bg-rose-950 border border-rose-500/50 p-8 rounded-3xl max-w-md w-full text-center space-y-6 shadow-2xl shadow-rose-500/20">
               <div className="w-20 h-20 bg-rose-500 rounded-full mx-auto flex items-center justify-center animate-pulse">
                  <Bell className="w-10 h-10 text-white" />
               </div>
               <h2 className="text-2xl font-bold text-white">Emergency Support Needed</h2>
               <p className="text-rose-200">Our AI has detected markers of high stress and potential risk. We are here for you. Would you like us to contact your trusted support or dial a helpline?</p>
               <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setIsAlertActive(false)} className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors font-medium">I'm okay</button>
                  <button className="px-6 py-3 bg-rose-500 hover:bg-rose-400 rounded-xl transition-colors font-bold shadow-lg shadow-rose-500/40">Get Help Now</button>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ active, icon, label, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={`relative group flex items-center gap-4 px-4 py-3 w-full rounded-2xl transition-all duration-300 ${
        active 
          ? 'bg-indigo-500/10 text-indigo-400 ring-1 ring-inset ring-indigo-500/20' 
          : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/40'
      }`}
    >
      <div className={`transition-transform duration-300 ${active ? 'scale-110' : 'group-hover:scale-110'}`}>
        {React.cloneElement(icon, { size: 22 })}
      </div>
      <span className="hidden md:block font-medium text-sm">{label}</span>
      {active && (
        <motion.div 
          layoutId="nav-active"
          className="absolute inset-x-0 inset-y-0 bg-indigo-500/10 border-r-2 border-indigo-500 rounded-2xl md:rounded-none md:border-r-0 md:bg-transparent" 
        />
      )}
    </button>
  );
}
