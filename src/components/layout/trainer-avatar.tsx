import Image from 'next/image';
import { trainerSpriteFor } from '@/lib/trainer-sprites';

export function TrainerAvatar({
  username,
  displayName,
  avatarUrl,
  size = 36,
}: {
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  size?: number;
}) {
  const sprite = trainerSpriteFor(username, avatarUrl);
  const initials = displayName.trim().slice(0, 1).toUpperCase() || '?';

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-[#111827]"
      style={{ width: size, height: size }}
    >
      {sprite ? (
        <Image
          src={sprite.src}
          alt={`Sprite de ${displayName}`}
          width={size}
          height={size}
          className="h-full w-full object-contain [image-rendering:pixelated]"
        />
      ) : (
        <span className="font-pixel text-xs text-slate-300">{initials}</span>
      )}
    </span>
  );
}
