export const TRAINER_SPRITES = [
  { id: 'fritz', name: 'Fritz', src: '/images/sprites/fritz.png', usernames: ['fritz'] },
  { id: 'gabriel', name: 'Gabriel', src: '/images/sprites/gabriel.png', usernames: ['gabriel'] },
  { id: 'ju', name: 'Ju', src: '/images/sprites/ju.png', usernames: ['ju'] },
  { id: 'pedrao', name: 'Pedrão', src: '/images/sprites/pedrao.png', usernames: ['pedrao'] },
  { id: 'raziel', name: 'Raziel', src: '/images/sprites/raziel.png', usernames: ['raziel'] },
  { id: 'toisao', name: 'Toisão', src: '/images/sprites/toisao.png', usernames: ['toiso', 'toisao'] },
] as const;

export type TrainerSpriteId = (typeof TRAINER_SPRITES)[number]['id'];

export function trainerSpriteById(id: string) {
  return TRAINER_SPRITES.find((sprite) => sprite.id === id);
}

export function trainerSpriteFor(
  username: string,
  avatarUrl?: string | null
): (typeof TRAINER_SPRITES)[number] | undefined {
  const selected = TRAINER_SPRITES.find((sprite) => sprite.src === avatarUrl);
  if (selected) return selected;

  const normalizedUsername = username.toLowerCase();
  return TRAINER_SPRITES.find((sprite) =>
    sprite.usernames.some((candidate) => candidate === normalizedUsername)
  );
}
