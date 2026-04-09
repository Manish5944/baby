import React from 'react';
import { motion } from 'motion/react';

interface VisualizerProps {
  isActive: boolean;
  isUserTalking: boolean;
  isModelTalking: boolean;
  isMuted: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ isActive, isUserTalking, isModelTalking, isMuted }) => {
  return (
    <div className="relative w-full h-32 flex items-center justify-center gap-1">
      {!isActive ? (
        <div className="text-zinc-500 text-xs font-mono uppercase tracking-widest">System Idle</div>
      ) : (
        <>
          {[...Array(24)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                height: isMuted ? 4 : (isUserTalking ? [8, 48, 12, 32, 8] : (isModelTalking ? [4, 64, 8, 40, 4] : 4)),
                opacity: isMuted ? 0.2 : (isInteracting(isUserTalking, isModelTalking) ? 1 : 0.3),
                backgroundColor: isUserTalking ? '#22d3ee' : (isModelTalking ? '#ffffff' : '#52525b')
              }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                delay: i * 0.05,
                ease: "easeInOut"
              }}
              className="w-1 rounded-full"
            />
          ))}
        </>
      )}
    </div>
  );
};

function isInteracting(user: boolean, model: boolean) {
  return user || model;
}

export default Visualizer;
