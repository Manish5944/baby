export enum SessionStatus {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  DISCONNECTING = 'DISCONNECTING'
}

export interface AISetting {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  icon: string;
  versions?: { id: string; name: string }[];
  selectedVersion?: string;
}

export interface LiveConfig {
  model: string;
  voiceName: string;
  isCameraEnabled: boolean;
  isScreenEnabled: boolean;
  isMuted: boolean;
  isMouseMode: boolean;
  aiSettings: AISetting[];
  recordingQuality: 'SD' | 'HD' | '4K';
  instantShareLink: boolean;
  highlightMouseCursor: boolean;
  minimalDock: boolean;
  useProxyServer: boolean;
  autoStart: boolean;
  hardwareAcceleration: boolean;
  frameRate: number;
  audioBitrate: number;
  showWatermark: boolean;
  countdownTimer: number;
  showWebcamOverlay: boolean;
  language: string;
  isDeveloperMode: boolean;
}

export interface UserProfile {
  email: string;
  name: string;
  isLoggedIn: boolean;
}

export interface TranscriptionEntry {
  role: 'user' | 'model';
  text: string;
}
