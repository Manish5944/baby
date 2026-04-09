import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Shield, Cpu, Globe, Bell, Zap, Palette, Code, MessageSquare, Sparkles, Brain, Image as ImageIcon } from 'lucide-react';
import { LiveConfig, AISetting } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: LiveConfig;
  setConfig: React.Dispatch<React.SetStateAction<LiveConfig>>;
  onLoginClick: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, config, setConfig, onLoginClick }) => {
  if (!isOpen) return null;

  const toggleSetting = (id: string) => {
    setConfig(prev => ({
      ...prev,
      aiSettings: prev.aiSettings.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s)
    }));
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'sparkles': return <Sparkles size={18} />;
      case 'message': return <MessageSquare size={18} />;
      case 'cloud': return <Globe size={18} />;
      case 'zap': return <Zap size={18} />;
      case 'brain': return <Brain size={18} />;
      case 'palette': return <Palette size={18} />;
      case 'code': return <Code size={18} />;
      case 'image': return <ImageIcon size={18} />;
      default: return <Cpu size={18} />;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 10 }}
          className="bg-zinc-950/90 border border-white/10 w-full max-w-lg max-h-[70vh] overflow-hidden rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col backdrop-blur-2xl"
          onClick={e => e.stopPropagation()}
        >
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/20">
                <Shield size={16} />
              </div>
              <div>
                <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider">System Config</h2>
                <p className="text-[8px] text-zinc-500 font-mono uppercase">Lumina Protocol v4.2</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-500 transition-colors">
              <X size={16} />
            </button>
          </div>

          <div className="flex-grow overflow-y-auto p-4 space-y-6 custom-scrollbar">
            <section>
              <h3 className="text-[9px] font-mono font-bold text-zinc-600 uppercase tracking-[0.3em] mb-3">Intelligence Modules</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {config.aiSettings.map((setting) => (
                  <div 
                    key={setting.id}
                    className={`p-3 rounded-xl border transition-all cursor-pointer group ${
                      setting.enabled 
                        ? 'bg-cyan-500/5 border-cyan-500/30 text-white' 
                        : 'bg-white/5 border-white/5 text-zinc-600'
                    }`}
                    onClick={() => toggleSetting(setting.id)}
                  >
                    <div className="flex items-start justify-between mb-1.5">
                      <div className={`p-1.5 rounded-lg ${setting.enabled ? 'bg-cyan-500/20 text-cyan-400' : 'bg-zinc-800 text-zinc-500'}`}>
                        {getIcon(setting.icon)}
                      </div>
                      <div className={`w-8 h-4 rounded-full relative transition-colors ${setting.enabled ? 'bg-cyan-500/50' : 'bg-zinc-800'}`}>
                        <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${setting.enabled ? 'left-4.5' : 'left-0.5'}`} />
                      </div>
                    </div>
                    <h4 className="text-[11px] font-mono font-bold uppercase tracking-tight">{setting.name}</h4>
                    <p className="text-[9px] leading-tight opacity-50 font-sans">{setting.description}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-[9px] font-mono font-bold text-zinc-600 uppercase tracking-[0.3em] mb-3">Hardware & Performance</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 bg-zinc-800 rounded-lg text-zinc-400"><Cpu size={16} /></div>
                    <div>
                      <div className="text-[11px] font-mono font-bold text-white uppercase">Hardware Accel</div>
                      <div className="text-[9px] text-zinc-500">GPU-accelerated processing</div>
                    </div>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={config.hardwareAcceleration} 
                    onChange={e => setConfig(p => ({...p, hardwareAcceleration: e.target.checked}))}
                    className="w-4 h-4 accent-cyan-500"
                  />
                </div>
                
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 bg-zinc-800 rounded-lg text-zinc-400"><Globe size={16} /></div>
                    <div>
                      <div className="text-[11px] font-mono font-bold text-white uppercase">Language Interface</div>
                      <div className="text-[9px] text-zinc-500">Primary neural translation</div>
                    </div>
                  </div>
                  <select 
                    value={config.language}
                    onChange={e => setConfig(p => ({...p, language: e.target.value}))}
                    className="bg-zinc-950 border border-white/10 rounded-lg text-[10px] px-2 py-1 text-white outline-none font-mono"
                  >
                    <option value="EN">EN-US</option>
                    <option value="HI">HI-IN</option>
                    <option value="ES">ES-ES</option>
                    <option value="FR">FR-FR</option>
                  </select>
                </div>
              </div>
            </section>
          </div>

          <div className="p-4 bg-zinc-950 border-t border-white/5 flex items-center justify-between">
            <button 
              onClick={onLoginClick}
              className="text-[10px] text-cyan-400 font-mono font-bold hover:underline uppercase tracking-wider"
            >
              Cloud Sync
            </button>
            <button 
              onClick={onClose}
              className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold rounded-lg text-[10px] transition-all uppercase tracking-widest"
            >
              Commit
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SettingsModal;
