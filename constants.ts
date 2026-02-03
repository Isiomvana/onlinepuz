import { ThemeOption, Difficulty } from './types';

export const THEMES: ThemeOption[] = [
  { id: 'jungle', label: 'Jungle Safari', icon: '🦁', prompt: 'A cute, friendly lion or elephant in a colorful jungle' },
  { id: 'space', label: 'Space Adventure', icon: '🚀', prompt: 'A colorful rocket ship flying past smiling planets and stars' },
  { id: 'ocean', label: 'Under the Sea', icon: '🐳', prompt: 'A happy whale or dolphin swimming near a coral reef' },
  { id: 'dino', label: 'Dino Park', icon: '🦕', prompt: 'A friendly green dinosaur playing with a ball' },
  { id: 'fantasy', label: 'Magic Castle', icon: '🏰', prompt: 'A magical castle with a dragon flying in the sky' },
  { id: 'robot', label: 'Fun Robots', icon: '🤖', prompt: 'A helpful robot building a block tower' },
];

export const DEFAULT_DIFFICULTY = Difficulty.EASY;

export const SOUNDS = {
  snap: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3', // Simple click/pop
  win: 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3', // Success chime
};
