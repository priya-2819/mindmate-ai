import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Mic, 
  Paperclip, 
  Sparkles, 
  Bot, 
  User, 
  AlertCircle,
  Brain,
  Coffee,
  Heart
} from 'lucide-react';
import { chatWithSupport, analyzeEmotion } from '../lib/ai';
import { db, auth, handleFirestoreError } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, where, limit, doc, getDocs } from 'firebase/firestore';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: any;
  meta?: any;
}

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [sessionId] = useState(() => `session_${Date.now()}`);

  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setInput(prev => {
            const spacing = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
            return prev + spacing + finalTranscript;
          });
        }
      };

      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };
    } else {
      setIsSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch (e) {
          console.error("Speech recognition start failed", e);
        }
      }
    }
  };

  useEffect(() => {
    if (!auth.currentUser) return;

    const messagesRef = collection(db, 'users', auth.currentUser.uid, 'chats', sessionId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'), limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Message[];

      if (snapshot.empty) {
        // Instead of writing to DB here (which could loop), we'll add a local initial message if needed
        // but it's cleaner to just show it in UI if empty. 
        // Actually, let's just initialize the DB with a greeting if empty.
        const addGreeting = async () => {
          if (!auth.currentUser) return;
          const greetingRef = collection(db, 'users', auth.currentUser.uid, 'chats', sessionId, 'messages');
          await addDoc(greetingRef, {
            userId: auth.currentUser.uid,
            sessionId,
            role: 'model',
            text: "Hello! I'm your MindMate companion. I'm here to listen, support, and help you navigate your feelings. How are you doing today?",
            timestamp: serverTimestamp()
          });
        };
        addGreeting();
      }

      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [sessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || !auth.currentUser) return;

    const text = input;
    setInput('');
    setIsTyping(true);

    try {
      // 1. Save User Message to Firestore
      const messagesRef = collection(db, 'users', auth.currentUser.uid, 'chats', sessionId, 'messages');
      await addDoc(messagesRef, {
        userId: auth.currentUser.uid,
        sessionId,
        role: 'user',
        text,
        timestamp: serverTimestamp()
      });

      // 2. Get AI Response
      const history = messages.map(m => ({ 
        role: m.role, 
        parts: [{ text: m.text }] 
      }));
      
      const aiResponse = await chatWithSupport(text, history);

      // 3. Save AI Message to Firestore
      await addDoc(messagesRef, {
        userId: auth.currentUser.uid,
        sessionId,
        role: 'model',
        text: aiResponse,
        timestamp: serverTimestamp()
      });

      // Parallel emotion analysis (optional/passive)
      analyzeEmotion(text).then(data => {
        console.log("Internal Emotion Scan:", data);
      });

    } catch (error) {
      console.error(error);
      handleFirestoreError(error, 'create', `users/${auth.currentUser.uid}/chats/${sessionId}/messages`);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Suggestions Header */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 shrink-0 custom-scrollbar">
        <SuggestionChip 
          icon={<Brain className="w-3 h-3" />} 
          label="Check my twin status" 
          onClick={() => setInput("What have you learned about my digital twin personality recently?")}
        />
        <SuggestionChip 
          icon={<Heart className="w-3 h-3" />} 
          label="I'm feeling anxious" 
          onClick={() => setInput("I'm feeling really anxious about my exams today.")}
        />
        <SuggestionChip 
          icon={<Brain className="w-3 h-3" />} 
          label="Help me reframe a thought" 
          onClick={() => setInput("I feel like I'm not doing enough.")}
        />
        <SuggestionChip 
          icon={<Coffee className="w-3 h-3" />} 
          label="Morning check-in" 
          onClick={() => setInput("How should I start my routine today to feel better?")}
        />
      </div>

      {/* Messages View */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-4 pr-2 custom-scrollbar" ref={scrollRef}>
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
               <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${
                 msg.role === 'user' ? 'bg-indigo-500' : 'bg-slate-800 border border-slate-700'
               }`}>
                  {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
               </div>
               <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                 msg.role === 'user' 
                   ? 'bg-indigo-500 text-white rounded-tr-none' 
                   : 'glass-card text-slate-100 rounded-tl-none'
               }`}>
                  {msg.text}
                  <div className={`text-[10px] mt-1 opacity-50 ${msg.role === 'user' ? 'text-right' : ''}`}>
                    {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                  </div>
               </div>
            </div>
          </motion.div>
        ))}
        {isTyping && (
          <div className="flex gap-3">
             <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center">
                <Bot size={16} />
             </div>
             <div className="glass-card px-4 py-3 rounded-2xl flex gap-1 items-center h-10">
                <div className="w-1 h-1 bg-slate-500 rounded-full animate-bounce" />
                <div className="w-1 h-1 bg-slate-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-1 h-1 bg-slate-500 rounded-full animate-bounce [animation-delay:0.4s]" />
             </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 glass-card border border-white/5 relative">
        <div className="flex items-end gap-2">
          <button 
            onClick={toggleListening}
            disabled={!isSupported}
            title={isSupported ? "Voice to Text" : "Voice transcription not supported in this browser"}
            className={`p-2.5 transition-all rounded-xl relative ${
              !isSupported ? 'opacity-30 cursor-not-allowed' :
              isListening 
                ? 'text-rose-500 bg-rose-500/10 ring-2 ring-rose-500/20' 
                : 'text-slate-400 hover:text-white bg-white/5'
            }`}
          >
             {isListening && (
               <motion.span 
                 initial={{ scale: 0.8, opacity: 0.5 }}
                 animate={{ scale: 1.5, opacity: 0 }}
                 transition={{ repeat: Infinity, duration: 1.5 }}
                 className="absolute inset-0 bg-rose-500 rounded-xl"
               />
             )}
             <Mic size={20} className={isListening ? 'relative z-10' : ''} />
          </button>
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Tell me what's on your mind..."
              className="w-full bg-transparent border-none focus:ring-0 text-sm py-2 px-1 max-h-32 resize-none custom-scrollbar"
              rows={1}
            />
          </div>
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className={`p-2.5 rounded-xl transition-all ${
              !input.trim() || isTyping ? 'text-slate-600 bg-slate-800' : 'text-white bg-indigo-500 hover:bg-indigo-400 scale-105 shadow-lg shadow-indigo-500/20'
            }`}
          >
             <Send size={20} />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-[10px] text-slate-500">
             <Sparkles size={10} className="text-indigo-400" />
             <span>MindMate AI is analyzing context for empathetic support</span>
          </div>
          {isListening && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 text-[10px] text-rose-500 font-bold"
            >
              <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse" />
              LISTENING...
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

function SuggestionChip({ icon, label, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 rounded-full border border-slate-800 hover:bg-white/5 hover:border-slate-700 transition-all text-sm text-slate-300 shrink-0"
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
