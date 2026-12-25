import React from 'react';

interface PlayerAvatarProps {
  emoji: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  name?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  emoji,
  color,
  size = 'md',
  name,
}) => {
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{ backgroundColor: color }}
      aria-label={name ? `${name} avatar` : undefined}
      role={name ? 'img' : undefined}
    >
      {emoji}
    </span>
  );
};
