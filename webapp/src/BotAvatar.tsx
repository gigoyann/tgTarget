import React from 'react';

interface BotAvatarProps {
  size?: number;
  className?: string;
}

/** Анимированная аватарка бота: звезда с пульсирующим кольцом */
export default function BotAvatar({ size = 64, className = '' }: BotAvatarProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      className={className}
      style={{ display: 'block' }}
    >
      <defs>
        <linearGradient id="bot-avatar-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a1a2e" />
          <stop offset="100%" stopColor="#16213e" />
        </linearGradient>
        <linearGradient id="bot-avatar-star" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e8c547" />
          <stop offset="100%" stopColor="#d4a012" />
        </linearGradient>
        <filter id="bot-avatar-glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="128" height="128" rx="28" fill="url(#bot-avatar-bg)" />
      <circle
        cx="64"
        cy="64"
        r="38"
        fill="none"
        stroke="url(#bot-avatar-star)"
        strokeWidth="2"
        style={{
          opacity: 0.5,
          animation: 'bot-avatar-ring 2.5s ease-in-out infinite',
        }}
      />
      <g filter="url(#bot-avatar-glow)">
        <path
          fill="url(#bot-avatar-star)"
          d="M64 28 L72 52 L98 52 L78 68 L86 92 L64 76 L42 92 L50 68 L30 52 L56 52 Z"
          style={{
            animation: 'bot-avatar-star-pulse 1.8s ease-in-out infinite',
          }}
        />
      </g>
      <style>{`
        @keyframes bot-avatar-ring {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.7; }
        }
        @keyframes bot-avatar-star-pulse {
          0%, 100% { opacity: 0.92; }
          50% { opacity: 1; }
        }
      `}</style>
    </svg>
  );
}
