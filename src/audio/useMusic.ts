import { useEffect } from 'react';
import { playMusic, type Track } from './engine';

/** Memutar lagu selama komponen terpasang. */
export function useMusic(track: Track) {
  useEffect(() => {
    playMusic(track);
    return () => playMusic(null);
  }, [track]);
}
