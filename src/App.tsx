import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality, Type, FunctionDeclaration } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Video, VideoOff, Settings, Globe, PhoneOff } from 'lucide-react';
import { SessionStatus, LiveConfig, UserProfile, AISetting, TranscriptionEntry } from './types';
import { createAudioBase64, decode, decodeAudioData } from './utils/audio-utils';
import Visualizer from './components/Visualizer';
import SettingsModal from './components/SettingsModal';
import AuthModal from './components/AuthModal';

const MODEL_NAME = 'gemini-3.1-flash-live-preview';
const FRAME_RATE = 2; 

// --- Digital Mouse Tool Declarations ---
const automationTools: FunctionDeclaration[] = [
  {
    name: 'move_mouse',
    parameters: {
      type: Type.OBJECT,
      description: 'Moves the system mouse cursor to specific coordinates.',
      properties: {
        x: { type: Type.NUMBER, description: 'Horizontal pixel coordinate.' },
        y: { type: Type.NUMBER, description: 'Vertical pixel coordinate.' },
      },
      required: ['x', 'y'],
    },
  },
  {
    name: 'click_mouse',
    parameters: {
      type: Type.OBJECT,
      description: 'Performs a mouse click.',
      properties: {
        button: { type: Type.STRING, description: 'left or right', enum: ['left', 'right'] },
        double: { type: Type.BOOLEAN, description: 'Whether to double click.' },
      },
      required: ['button'],
    },
  },
  {
    name: 'type_text',
    parameters: {
      type: Type.OBJECT,
      description: 'Types a string of text into the currently focused field.',
      properties: {
        text: { type: Type.STRING, description: 'The text to type.' },
      },
      required: ['text'],
    },
  },
  {
    name: 'scroll_screen',
    parameters: {
      type: Type.OBJECT,
      description: 'Scrolls the screen up or down.',
      properties: {
        direction: { type: Type.STRING, enum: ['up', 'down'] },
        amount: { type: Type.NUMBER, description: 'Pixels to scroll.' },
      },
      required: ['direction', 'amount'],
    },
  },
  {
    name: 'open_url',
    parameters: {
      type: Type.OBJECT,
      description: 'Opens a specific URL in the default web browser.',
      properties: {
        url: { type: Type.STRING, description: 'The URL to open (e.g., https://google.com).' },
      },
      required: ['url'],
    },
  },
  {
    name: 'system_power',
    parameters: {
      type: Type.OBJECT,
      description: 'Controls the system power state (shutdown or restart).',
      properties: {
        action: { type: Type.STRING, enum: ['shutdown', 'restart'], description: 'The power action to perform.' },
      },
      required: ['action'],
    },
  }
];

const App: React.FC = () => {
  // --- MAIN ASSISTANT LOGIC ---
  const [status, setStatus] = useState<SessionStatus>(SessionStatus.IDLE);
  const [user, setUser] = useState<UserProfile>({
    email: '',
    name: '',
    isLoggedIn: false
  });

  const initialAISettings: AISetting[] = [
    { 
      id: 'gemini', 
      name: 'Gemini AI', 
      description: 'Google\'s most capable models for voice and vision.', 
      enabled: true, 
      icon: 'sparkles',
      versions: [
        { id: MODEL_NAME, name: 'Gemini 3.1 Flash' },
        { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro' }
      ],
      selectedVersion: MODEL_NAME
    },
    { 
      id: 'chatgpt', 
      name: 'ChatGPT', 
      description: 'OpenAI\'s conversational models.', 
      enabled: false, 
      icon: 'message',
      versions: [
        { id: 'gpt-4o', name: 'GPT-4o' },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' }
      ],
      selectedVersion: 'gpt-4o'
    },
    { 
      id: 'claude', 
      name: 'Claude AI', 
      description: 'Anthropic\'s intelligent and safe models.', 
      enabled: false, 
      icon: 'cloud',
      versions: [
        { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet' },
        { id: 'claude-3-opus', name: 'Claude 3 Opus' }
      ],
      selectedVersion: 'claude-3-5-sonnet'
    },
    { 
      id: 'deepseek', 
      name: 'DeepSeek', 
      description: 'High-performance reasoning and coding models.', 
      enabled: false, 
      icon: 'zap',
      versions: [
        { id: 'deepseek-v3', name: 'DeepSeek V3' },
        { id: 'deepseek-r1', name: 'DeepSeek R1' }
      ],
      selectedVersion: 'deepseek-v3'
    },
    { id: 'thinking', name: 'Thinking System', description: 'Chain-of-thought processing for deeper analysis.', enabled: true, icon: 'brain' },
    { id: 'ui-design', name: 'UI Design Assistant', description: 'Expert in Tailwind CSS and React component design.', enabled: true, icon: 'palette' },
    { id: 'code-assist', name: 'Code Assistant', description: 'Full-stack development and debugging expert.', enabled: true, icon: 'code' },
    { id: 'imagen', name: 'Image Generation', description: 'High-quality image generation via Imagen 4.0.', enabled: false, icon: 'image' },
  ];

  const [config, setConfig] = useState<LiveConfig>({
    model: MODEL_NAME,
    voiceName: 'Zephyr',
    isCameraEnabled: false,
    isScreenEnabled: false,
    isMuted: false,
    isMouseMode: true,
    aiSettings: initialAISettings,
    recordingQuality: 'HD',
    instantShareLink: false,
    highlightMouseCursor: true,
    minimalDock: false,
    useProxyServer: false,
    autoStart: false,
    hardwareAcceleration: true,
    frameRate: 60,
    audioBitrate: 256,
    showWatermark: false,
    countdownTimer: 3,
    showWebcamOverlay: true,
    language: 'EN',
    isDeveloperMode: false
  });
  
  const [isCameraPreviewOpen, setIsCameraPreviewOpen] = useState(false);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);

  const toggleCameraPreview = async () => {
    if (isCameraPreviewOpen) {
      const stream = cameraVideoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(t => t.stop());
      setIsCameraPreviewOpen(false);
      setConfig(p => ({...p, isCameraEnabled: false}));
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
        }
        setIsCameraPreviewOpen(true);
        setConfig(p => ({...p, isCameraEnabled: true}));
      } catch (err) {
        console.error("Camera access error:", err);
        setIsCameraHardwareMissing(true);
      }
    }
  };
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const [isUserTalking, setIsUserTalking] = useState(false);
  const [isModelTalking, setIsModelTalking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isCameraHardwareMissing, setIsCameraHardwareMissing] = useState(false);
  const [transcriptions, setTranscriptions] = useState<TranscriptionEntry[]>([]);
  
  const isMutedRef = useRef(config.isMuted);
  const isCameraEnabledRef = useRef(config.isCameraEnabled);
  const isScreenEnabledRef = useRef(config.isScreenEnabled);
  const sessionRef = useRef<any>(null);
  const isStoppingRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(document.createElement('video'));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameIntervalRef = useRef<number | null>(null);

  useEffect(() => { isMutedRef.current = config.isMuted; }, [config.isMuted]);
  useEffect(() => { isCameraEnabledRef.current = config.isCameraEnabled; }, [config.isCameraEnabled]);
  useEffect(() => { isScreenEnabledRef.current = config.isScreenEnabled; }, [config.isScreenEnabled]);

  const audioContextRef = useRef<{ input: AudioContext; output: AudioContext } | null>(null);
  const audioNodesRef = useRef<{ source?: MediaStreamAudioSourceNode; processor?: ScriptProcessorNode } | null>(null);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);

  const stopSession = useCallback(() => {
    isStoppingRef.current = true;
    if (frameIntervalRef.current) window.clearInterval(frameIntervalRef.current);
    if (sessionRef.current) {
      try {
        sessionRef.current.close?.();
      } catch (e) {}
    }
    sessionRef.current = null;
    if (audioNodesRef.current?.processor) audioNodesRef.current.processor.disconnect();
    if (audioNodesRef.current?.source) audioNodesRef.current.source.disconnect();
    audioSourcesRef.current.forEach(s => { try { s.stop(); } catch(e) {} });
    audioSourcesRef.current.clear();
    const camStream = videoRef.current?.srcObject as MediaStream;
    camStream?.getTracks().forEach(t => t.stop());
    const screenStream = screenVideoRef.current?.srcObject as MediaStream;
    screenStream?.getTracks().forEach(t => t.stop());
    setStatus(SessionStatus.IDLE);
    setIsUserTalking(false);
    setIsModelTalking(false);
    setConfig(c => ({...c, isCameraEnabled: false, isScreenEnabled: false}));
    setTimeout(() => { isStoppingRef.current = false; }, 500);
  }, []);

  const startVisionLoop = useCallback((sessionPromise: Promise<any>) => {
    if (frameIntervalRef.current) window.clearInterval(frameIntervalRef.current);
    frameIntervalRef.current = window.setInterval(async () => {
      const activeVideo = isScreenEnabledRef.current ? screenVideoRef.current : (isCameraEnabledRef.current ? videoRef.current : null);
      if (!activeVideo || !canvasRef.current) return;
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;
      canvasRef.current.width = 640; canvasRef.current.height = 480;
      ctx.drawImage(activeVideo, 0, 0, 640, 480);
      const base64Data = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
      sessionPromise.then(s => {
        if (sessionRef.current === s && !isStoppingRef.current) {
          s.sendRealtimeInput({ video: { data: base64Data, mimeType: 'image/jpeg' } });
        }
      }).catch(() => {});
    }, 1000 / FRAME_RATE);
  }, []);

  const startSession = async () => {
    if (status !== SessionStatus.IDLE) return;
    try {
      setStatus(SessionStatus.CONNECTING);
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        setStatusMessage("API Key missing");
        setStatus(SessionStatus.IDLE);
        return;
      }

      const ai = new GoogleGenAI({ apiKey });
      if (!audioContextRef.current) {
        audioContextRef.current = {
          input: new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 }),
          output: new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 }),
        };
      }
      const { input: inputCtx, output: outputCtx } = audioContextRef.current;
      await inputCtx.resume(); await outputCtx.resume();

      let screenStream: MediaStream | null = null;
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
          screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" } as any, audio: false });
          if (screenVideoRef.current) {
            screenVideoRef.current.srcObject = screenStream;
            screenVideoRef.current.onloadedmetadata = () => screenVideoRef.current.play();
          }
          screenStream.getTracks()[0].onended = () => setConfig(p => ({...p, isScreenEnabled: false}));
          setConfig(p => ({...p, isScreenEnabled: true}));
        }
      } catch (e) {
        console.warn("Screen share denied or unavailable", e);
      }

      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Ensure we use a Gemini Live compatible model
      let liveModel = config.model;
      if (!liveModel.startsWith('gemini-')) {
        liveModel = MODEL_NAME;
      }

      const sessionPromise = ai.live.connect({
        model: liveModel,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName } } },
          tools: [{ functionDeclarations: automationTools }],
          systemInstruction: "You are 'Alexa', a highly efficient Digital Mouse Agent on a Dell PC. You can see the screen and control the mouse/keyboard. You can open websites, type messages, and perform system actions. Please interact in Hindi as requested by the user. Be helpful, efficient, and always confirm high-stakes actions like system power changes.",
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            sessionPromise.then(s => { sessionRef.current = s; });
            setStatus(SessionStatus.CONNECTED);
            const source = inputCtx.createMediaStreamSource(audioStream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              if (isMutedRef.current || isStoppingRef.current) return;
              const inputData = e.inputBuffer.getChannelData(0);
              const sum = inputData.reduce((a, b) => a + Math.abs(b), 0);
              setIsUserTalking(sum / inputData.length > 0.01);
              sessionPromise.then(s => {
                if (sessionRef.current === s && !isStoppingRef.current) {
                  s.sendRealtimeInput({ 
                    audio: { 
                      data: createAudioBase64(inputData), 
                      mimeType: 'audio/pcm;rate=16000' 
                    } 
                  });
                }
              }).catch(() => {});
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
            audioNodesRef.current = { source, processor: scriptProcessor };
            startVisionLoop(sessionPromise);
          },
          onmessage: async (message: any) => {
            // 1. Handle Interruption
            if (message.serverContent?.interrupted) {
              audioSourcesRef.current.forEach(s => { try { s.stop(); } catch(e) {} });
              audioSourcesRef.current.clear();
              setIsModelTalking(false);
              return;
            }

            // 2. Handle Tool Calls
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                let result = "ok";
                console.log("AI requested tool call:", fc.name, fc.args);
                setStatusMessage(`AI Action: ${fc.name.replace('_', ' ')}`);
                setTimeout(() => setStatusMessage(null), 2000);

                // Execute tool logic
                if (fc.name === 'open_url' && fc.args.url) {
                  try {
                    window.open(fc.args.url, '_blank');
                    result = `Opened ${fc.args.url}`;
                  } catch (e) {
                    result = `Failed to open ${fc.args.url}: ${e}`;
                  }
                }
                
                sessionPromise.then(s => s.sendToolResponse({
                  functionResponses: { id: fc.id, name: fc.name, response: { result: result } }
                })).catch(err => console.error("Tool response error:", err));
              }
            }

            // 3. Handle Audio Output & Transcriptions
            const modelTurn = message.serverContent?.modelTurn;
            if (modelTurn?.parts) {
              const audioPart = modelTurn.parts.find(p => p.inlineData?.data);
              if (audioPart?.inlineData?.data) {
                setIsModelTalking(true);
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                const audioBuffer = await decodeAudioData(decode(audioPart.inlineData.data), outputCtx, 24000, 1);
                const source = outputCtx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputCtx.destination);
                source.addEventListener('ended', () => {
                  audioSourcesRef.current.delete(source);
                  if (audioSourcesRef.current.size === 0) setIsModelTalking(false);
                });
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                audioSourcesRef.current.add(source);
              }

              const text = modelTurn.parts.map(p => p.text).filter(Boolean).join('');
              if (text) {
                setTranscriptions(prev => [...prev.slice(-10), { role: 'model', text }]);
              }
            }

            const userTurn = message.serverContent?.userTurn;
            if (userTurn?.parts) {
              const text = userTurn.parts.map(p => p.text).filter(Boolean).join('');
              if (text) {
                setTranscriptions(prev => [...prev.slice(-10), { role: 'user', text }]);
              }
            }
          },
          onerror: (err: any) => {
            if (isStoppingRef.current || err?.message?.includes('aborted')) {
              console.log("Live API connection closed (expected or aborted)");
            } else {
              console.error("Live API Error:", err);
            }
            stopSession();
          },
          onclose: () => stopSession(),
        },
      });
      sessionRef.current = await sessionPromise;
    } catch (err: any) { 
      console.error("Session start error:", err);
      setStatus(SessionStatus.IDLE);
      setStatusMessage("Connection failed");
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  const isConnected = status === SessionStatus.CONNECTED;
  const isInteracting = isUserTalking || isModelTalking;

  return (
    <div className="min-h-screen flex items-center justify-center">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`lumina-capsule ${isConnected ? 'connected' : ''} ${isInteracting ? 'vibrating' : ''}`} 
      >
        <video ref={videoRef} autoPlay playsInline muted className="hidden" />
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Transcriptions Display */}
        <AnimatePresence>
          {isConnected && transcriptions.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute bottom-full mb-4 left-0 right-0 flex flex-col items-center gap-2 pointer-events-none"
            >
              {transcriptions.slice(-2).map((t, i) => (
                <div 
                  key={i} 
                  className={`px-3 py-1 rounded-lg text-xs max-w-[80%] text-center ${
                    t.role === 'user' ? 'bg-cyan-500/20 text-cyan-200' : 'bg-white/10 text-white/80'
                  }`}
                >
                  {t.text}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center w-full h-full px-2">
          {/* Left: Globe */}
          <div 
            className="section-vortex group" 
            onClick={isConnected ? stopSession : startSession} 
          >
            <div className="vortex-glow"></div>
            <Globe 
              className="globe-overlay text-white" 
              size={18} 
            />
          </div>

          {/* Middle Left: Ellipsis */}
          <div className="flex items-center px-6">
            <span className="text-zinc-800 text-lg tracking-widest font-bold">...</span>
          </div>

          <div className="flex-grow" />

          {/* Middle Right: Main Controls */}
          <div className="flex items-center gap-3 mr-3">
            <motion.button 
              whileTap={{ scale: 0.9 }}
              animate={isConnected ? { 
                scale: [1, 1.05, 1],
                transition: { repeat: Infinity, duration: 2 }
              } : {}}
              className={`control-icon ${isConnected ? 'bg-red-500/20 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'icon-inactive slashed'}`} 
              onClick={isConnected ? stopSession : startSession}
              title={isConnected ? "End Session" : "Start Session"}
            >
              <PhoneOff size={16} />
            </motion.button>
            
            <motion.button 
              whileTap={{ scale: 0.9 }}
              className={`control-icon ${config.isMuted ? 'icon-inactive' : 'icon-active-cyan'}`} 
              onClick={() => setConfig(p => ({...p, isMuted: !p.isMuted}))}
              title={config.isMuted ? "Unmute" : "Mute"}
            >
              <div className="relative">
                {config.isMuted ? <MicOff size={16} /> : <Mic size={16} />}
                {config.isMuted && (
                  <>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-[1.5px] bg-zinc-600 rotate-45" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-[1.5px] bg-zinc-600 -rotate-45" />
                  </>
                )}
              </div>
            </motion.button>
            
            <motion.button 
              whileTap={{ scale: 0.9 }}
              className="control-icon icon-inactive slashed" 
              onClick={toggleCameraPreview}
              title={config.isCameraEnabled ? "Close Camera" : "Open Camera"}
            >
              <VideoOff size={16} />
            </motion.button>
          </div>

          {/* Right: Settings */}
          <motion.button 
            whileHover={{ rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            className="control-icon bg-cyan-500/10 text-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.25)] border border-cyan-500/20"
            onClick={() => setIsSettingsOpen(true)}
            title="Settings"
          >
            <Settings size={18} />
          </motion.button>
        </div>

        <SettingsModal 
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          config={config}
          setConfig={setConfig}
          onLoginClick={() => {
            setIsSettingsOpen(false);
            setIsAuthOpen(true);
          }}
        />

        <AuthModal 
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onLogin={(u) => setUser(u)}
        />

        <AnimatePresence>
          {isCameraPreviewOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.5, y: 20 }}
              className="circular-video-container"
            >
              <video 
                ref={cameraVideoRef} 
                autoPlay 
                playsInline 
                muted 
                className="circular-video" 
              />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {statusMessage && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute -top-10 left-1/2 -translate-x-1/2 bg-zinc-800 text-cyan-400 text-[9px] font-bold px-3 py-1 rounded-full border border-cyan-400/30 whitespace-nowrap"
            >
              {statusMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default App;
