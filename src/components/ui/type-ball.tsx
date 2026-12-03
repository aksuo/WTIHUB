'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface TypeBallProps {
  type: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showTooltip?: boolean;
}

const TYPE_CONFIG: Record<
  string,
  { bg: string; border: string; glow: string; label: string }
> = {
  normal: { bg: '#9FA19F', border: '#6A6C6A', glow: '#D4D4D4', label: 'Normal' },
  fire: { bg: '#E62829', border: '#991819', glow: '#FF7B54', label: 'Fogo' },
  water: { bg: '#2980EF', border: '#1A529B', glow: '#60A5FA', label: 'Água' },
  grass: { bg: '#3FA129', border: '#256617', glow: '#6EE76B', label: 'Planta' },
  electric: { bg: '#FAC000', border: '#A37C00', glow: '#FDE047', label: 'Elétrico' },
  ice: { bg: '#3DCEF3', border: '#1B829E', glow: '#7DD3FC', label: 'Gelo' },
  fighting: { bg: '#FF8000', border: '#9F4E00', glow: '#FDBA74', label: 'Luta' },
  poison: { bg: '#9141CB', border: '#5A2284', glow: '#C084FC', label: 'Venenoso' },
  ground: { bg: '#915121', border: '#5C3110', glow: '#D97706', label: 'Terrestre' },
  flying: { bg: '#81B9EF', border: '#4674A3', glow: '#BAE6FD', label: 'Voador' },
  psychic: { bg: '#EF4179', border: '#9B1E47', glow: '#F472B6', label: 'Psíquico' },
  bug: { bg: '#91A119', border: '#5A640B', glow: '#BEF264', label: 'Inseto' },
  rock: { bg: '#AFA981', border: '#6D684A', glow: '#E7E5D0', label: 'Pedra' },
  ghost: { bg: '#704170', border: '#432443', glow: '#A855F7', label: 'Fantasma' },
  dragon: { bg: '#5060E1', border: '#2B3693', glow: '#818CF8', label: 'Dragão' },
  steel: { bg: '#60A1B8', border: '#386475', glow: '#93C5FD', label: 'Aço' },
  dark: { bg: '#624D4E', border: '#3B2D2E', glow: '#A8A29E', label: 'Sombrio' },
  fairy: { bg: '#EF70EF', border: '#9A389A', glow: '#F5D0FE', label: 'Fada' },
};

function TypeVectorIcon({ type }: { type: string }) {
  switch (type) {
    case 'fire':
      return (
        <path d="M12 2.5C12 2.5 17 6.8 17 12.2C17 15.8 14.5 18.5 11.8 18.5C9.1 18.5 7 16.2 7 13C7 10.6 8.3 8.8 8.3 8.8C8.3 8.8 8.8 11.1 10.3 11.1C11.3 11.1 10.5 7.5 12 2.5Z" />
      );
    case 'water':
      return (
        <path d="M12 3C12 3 6.5 9.6 6.5 13.7C6.5 16.9 8.9 19.5 12 19.5C15.1 19.5 17.5 16.9 17.5 13.7C17.5 9.6 12 3 12 3ZM10.3 16C9.3 15.3 8.9 14.1 9.3 12.6C9.3 12.6 9.8 14.5 11.3 15.5C12.2 16.1 11.2 16.6 10.3 16Z" />
      );
    case 'grass':
      return (
        <path d="M18.5 4.5C11 4.5 5.5 9 5.5 15C5.5 16.4 5.9 17.5 6.4 18.4L15 9.8L16.2 11L7.8 19.4C8.8 19.8 9.9 20 11 20C16 20 19.5 15.5 19.5 8.5V4.5H18.5Z" />
      );
    case 'electric':
      return (
        <path d="M13.5 2.5L6.5 12.5H11.5L9.8 21.5L17.5 11H12.3L13.5 2.5Z" />
      );
    case 'ice':
      return (
        <path d="M12 2L14 6.5L18.8 5.2L16.5 9.5L20.5 12L16.5 14.5L18.8 18.8L14 17.5L12 22L10 17.5L5.2 18.8L7.5 14.5L3.5 12L7.5 9.5L5.2 5.2L10 6.5L12 2Z" />
      );
    case 'fighting':
      return (
        <path d="M7.5 8C6.4 8 5.5 8.9 5.5 10V13.5C5.5 16.8 8.2 19.5 11.5 19.5H13.5C16.5 19.5 18.5 17.3 18.5 14.2V9.5C18.5 8.4 17.6 7.5 16.5 7.5C16 7.5 15.6 7.7 15.2 8C14.9 6.8 13.8 6 12.5 6C11.8 6 11.1 6.3 10.6 6.8C10.1 6.3 9.4 6 8.7 6C8 6 7.5 6.9 7.5 8Z" />
      );
    case 'poison':
      return (
        <path d="M12 3.5C7.8 3.5 4.8 6.4 4.8 10.2C4.8 12.5 6 14.4 7.8 15.5V18.5H10.5V16.8H13.5V18.5H16.2V15.5C18 14.4 19.2 12.5 19.2 10.2C19.2 6.4 16.2 3.5 12 3.5ZM9.2 11.5C8.3 11.5 7.6 10.8 7.6 9.9C7.6 9 8.3 8.3 9.2 8.3C10.1 8.3 10.8 9 10.8 9.9C10.8 10.8 10.1 11.5 9.2 11.5ZM14.8 11.5C13.9 11.5 13.2 10.8 13.2 9.9C13.2 9 13.9 8.3 14.8 8.3C15.7 8.3 16.4 9 16.4 9.9C16.4 10.8 15.7 11.5 14.8 11.5Z" />
      );
    case 'ground':
      return (
        <path d="M3 17.5L8.2 7.5L12.3 14L15.6 9.5L21 17.5H3Z" />
      );
    case 'flying':
      return (
        <path d="M3.5 16.5C5.2 11 9.8 6.5 19.5 5.5C17.2 8.2 16 10.2 15.8 12C17 11.6 18.2 11.4 19.5 11.4C16.8 14.8 12.6 16.8 7.5 16.8H3.5V16.5Z" />
      );
    case 'psychic':
      return (
        <path d="M12 5C7.2 5 3.2 8.1 2 12C3.2 15.9 7.2 19 12 19C16.8 19 20.8 15.9 22 12C20.8 8.1 16.8 5 12 5ZM12 15.5C10.1 15.5 8.5 13.9 8.5 12C8.5 10.1 10.1 8.5 12 8.5C13.9 8.5 15.5 10.1 15.5 12C15.5 13.9 13.9 15.5 12 15.5Z" />
      );
    case 'bug':
      return (
        <path d="M9 4.5L10.5 7C11 6.8 11.5 6.8 12 6.8C12.5 6.8 13 6.8 13.5 7L15 4.5L16.5 5.3L15.1 7.8C16.8 9 17.8 11 17.8 13.4C17.8 17 15.2 19.5 12 19.5C8.8 19.5 6.2 17 6.2 13.4C6.2 11 7.2 9 8.9 7.8L7.5 5.3L9 4.5ZM8 12.5H16V14H8V12.5Z" />
      );
    case 'rock':
      return (
        <path d="M6.5 6L14.5 4.5L19.5 10L17 18.5L7.5 19L4.5 12.5L6.5 6Z" />
      );
    case 'ghost':
      return (
        <path d="M12 3.5C7.8 3.5 5 6.7 5 11V19.5L8.2 17.5L10.8 19.5L13.2 17.5L15.8 19.5L19 17.5V11C19 6.7 16.2 3.5 12 3.5ZM9.5 11.5C8.7 11.5 8 10.8 8 10C8 9.2 8.7 8.5 9.5 8.5C10.3 8.5 11 9.2 11 10C11 10.8 10.3 11.5 9.5 11.5ZM14.5 11.5C13.7 11.5 13 10.8 13 10C13 9.2 13.7 8.5 14.5 8.5C15.3 8.5 16 9.2 16 10C16 10.8 15.3 11.5 14.5 11.5Z" />
      );
    case 'dragon':
      return (
        <path d="M5 17.5C6.5 13.5 8 8.5 12.5 5.5C14.8 4 17.8 4.2 19.5 5.8C17.5 6.4 16 7.8 15.6 9.6C17.2 9.4 18.6 10.2 19.5 11.6C16.8 12.2 15.2 14.2 14.8 16.8C13.2 18.2 10.8 19 8.2 18.8L5 17.5Z" />
      );
    case 'steel':
      return (
        <path d="M12 3.5L19.5 7.8V16.2L12 20.5L4.5 16.2V7.8L12 3.5ZM12 8.2C9.9 8.2 8.2 9.9 8.2 12C8.2 14.1 9.9 15.8 12 15.8C14.1 15.8 15.8 14.1 15.8 12C15.8 9.9 14.1 8.2 12 8.2Z" />
      );
    case 'dark':
      return (
        <path d="M14.5 4.2C10.1 4.2 6.5 7.8 6.5 12.2C6.5 16.6 10.1 20.2 14.5 20.2C16.2 20.2 17.8 19.6 19.1 18.7C16.1 18.4 13.7 15.6 13.7 12.2C13.7 8.8 16.1 6 19.1 5.7C17.8 4.8 16.2 4.2 14.5 4.2Z" />
      );
    case 'fairy':
      return (
        <path d="M12 2.5L14.4 9.2L21.5 12L14.4 14.8L12 21.5L9.6 14.8L2.5 12L9.6 9.2L12 2.5Z" />
      );
    case 'normal':
    default:
      return (
        <path d="M12 5C8.1 5 5 8.1 5 12C5 15.9 8.1 19 12 19C15.9 19 19 15.9 19 12C19 8.1 15.9 5 12 5ZM12 15.5C10.1 15.5 8.5 13.9 8.5 12C8.5 10.1 10.1 8.5 12 8.5C13.9 8.5 15.5 10.1 15.5 12C15.5 13.9 13.9 15.5 12 15.5Z" />
      );
  }
}

export function TypeBall({
  type,
  size = 'md',
  className,
  showTooltip = true,
}: TypeBallProps) {
  const clean = type.toLowerCase().trim();
  const config = TYPE_CONFIG[clean] || TYPE_CONFIG.normal;

  const sizeClasses = {
    sm: 'w-4 h-4 p-[2.5px]',
    md: 'w-5 h-5 p-[3px]',
    lg: 'w-6 h-6 p-[3.5px]',
  };

  return (
    <div
      title={showTooltip ? config.label : undefined}
      role={showTooltip ? 'img' : undefined}
      aria-label={showTooltip ? config.label : undefined}
      className={cn(
        'relative rounded-full inline-flex items-center justify-center shrink-0 border select-none transition-transform hover:scale-110',
        sizeClasses[size],
        className
      )}
      style={{
        backgroundColor: config.bg,
        borderColor: config.border,
        boxShadow: `0 0 8px ${config.glow}55`,
      }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-full w-full fill-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
      >
        <TypeVectorIcon type={clean} />
      </svg>
    </div>
  );
}
