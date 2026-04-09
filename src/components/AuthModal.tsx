import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: UserProfile) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin({
      email,
      name: email.split('@')[0],
      isLoggedIn: true
    });
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-zinc-950/90 border border-white/10 w-full max-w-sm rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl"
          onClick={e => e.stopPropagation()}
        >
          <div className="relative h-24 bg-gradient-to-br from-cyan-900 to-zinc-950 flex items-center justify-center overflow-hidden border-b border-white/5">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-500 via-transparent to-transparent scale-150" />
            </div>
            <div className="relative z-10 text-center">
              <div className="w-10 h-10 bg-white/5 backdrop-blur-xl rounded-xl flex items-center justify-center mx-auto mb-1 border border-white/10">
                <User className="text-cyan-400" size={20} />
              </div>
              <h2 className="text-sm font-mono font-bold text-white uppercase tracking-widest">Auth Protocol</h2>
            </div>
            <button onClick={onClose} className="absolute top-3 right-3 p-1.5 hover:bg-white/10 rounded-lg text-zinc-500 transition-colors">
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[9px] font-mono font-bold text-zinc-600 uppercase tracking-[0.2em] ml-1">Identity Token</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="USER@LUMINA.SYS"
                    className="w-full bg-zinc-900/50 border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-zinc-700 outline-none focus:border-cyan-500/50 transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-mono font-bold text-zinc-600 uppercase tracking-[0.2em] ml-1">Access Key</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                  <input 
                    type="password" 
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-zinc-900/50 border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-zinc-700 outline-none focus:border-cyan-500/50 transition-colors font-mono"
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit"
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all group uppercase text-xs tracking-widest"
            >
              <span>Initialize</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AuthModal;
