import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Heart, 
  MessageCircle, 
  ShieldCheck, 
  Plus, 
  Search, 
  Lock,
  Flag
} from 'lucide-react';
import { db, auth, handleFirestoreError } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, getDocs, limit } from 'firebase/firestore';

interface Post {
  id: string;
  authorName: string;
  content: string;
  tags: string[];
  supportCount: number;
  comments: number;
  createdAt: any;
  userId: string;
}

export default function Community() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [posts, setPosts] = useState<Post[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');

  useEffect(() => {
    const postsRef = collection(db, 'communityPosts');
    const q = query(postsRef, orderBy('createdAt', 'desc'), limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const p = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Post[];
      setPosts(p);
    });

    return () => unsubscribe();
  }, []);

  const handleCreatePost = async () => {
    if (!newPostContent.trim() || !auth.currentUser) return;
    setIsPosting(true);
    try {
      const postsRef = collection(db, 'communityPosts');
      await addDoc(postsRef, {
        userId: auth.currentUser.uid,
        authorName: 'Anon User',
        content: newPostContent,
        tags: [activeFilter !== 'All' ? activeFilter : 'Support'],
        supportCount: 0,
        comments: 0,
        createdAt: serverTimestamp()
      });
      setNewPostContent('');
    } catch (error) {
      handleFirestoreError(error, 'create', 'communityPosts');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between bg-emerald-500/10 p-6 rounded-3xl border border-emerald-500/20">
         <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-500 rounded-2xl">
              <Users className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Peer Support Circle</h2>
              <p className="text-emerald-400/60 text-sm flex items-center gap-1.5">
                <Lock size={12} /> 100% Anonymous & Secure Community
              </p>
            </div>
         </div>
         <button className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl transition-all flex items-center gap-2">
            <Plus size={20} /> New Post
         </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-3 overflow-x-auto pb-2 custom-scrollbar">
         {['All', 'Trending', 'Anxiety', 'Sleep', 'Academic', 'Grief'].map(filter => (
           <button 
             key={filter}
             onClick={() => setActiveFilter(filter)}
             className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
               activeFilter === filter ? 'bg-white text-slate-900' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
             }`}
           >
             {filter}
           </button>
         ))}
      </div>

      {/* Thread List */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
         {/* Simple Post Creation Inline if needed, or by button */}
         <div className="glass-card p-4 space-y-3">
            <textarea 
               value={newPostContent}
               onChange={(e) => setNewPostContent(e.target.value)}
               placeholder="Share what's on your mind anonymously..."
               className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl p-4 text-sm focus:border-emerald-500/50 focus:ring-0 transition-all resize-none h-20"
            />
            <div className="flex justify-end">
               <button 
                 onClick={handleCreatePost}
                 disabled={isPosting || !newPostContent.trim()}
                 className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-bold disabled:opacity-50"
               >
                 {isPosting ? 'Posting...' : 'Share Anonymously'}
               </button>
            </div>
         </div>

         {posts.map(thread => (
            <motion.div 
              key={thread.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-6 space-y-4 hover:border-slate-700 transition-all group"
            >
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center text-[10px] font-bold">
                        {thread.authorName?.[0] || 'A'}
                     </div>
                     <span className="text-sm font-semibold text-slate-300">{thread.authorName}</span>
                  </div>
                  <button className="text-slate-600 hover:text-rose-400 transition-colors">
                     <Flag size={14} />
                  </button>
               </div>
               
               <p className="text-slate-300 leading-relaxed">{thread.content}</p>

               <div className="flex items-center justify-between pt-2">
                  <div className="flex gap-2">
                    {thread.tags?.map(tag => (
                      <span key={tag} className="px-2 py-1 bg-white/5 rounded text-[10px] text-slate-400 uppercase font-bold tracking-wider">{tag}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-4">
                     <button className="flex items-center gap-1.5 text-slate-500 hover:text-rose-400 transition-colors">
                        <Heart size={16} /> <span className="text-xs">{thread.supportCount || 0}</span>
                     </button>
                     <button className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-400 transition-colors">
                        <MessageCircle size={16} /> <span className="text-xs">{thread.comments || 0}</span>
                     </button>
                  </div>
               </div>
            </motion.div>
         ))}
      </div>
    </div>
  );
}
