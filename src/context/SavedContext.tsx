import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import type { EventItem } from '@/types';

const KEY = 'eventradar_saved';

type SavedContextValue = {
  saved: EventItem[];
  isSaved: (id: string) => boolean;
  toggleSaved: (event: EventItem) => void;
};

const SavedContext = createContext<SavedContextValue | null>(null);

export function SavedProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<EventItem[]>([]);

  // Load from the phone's storage once, when the app starts
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((text) => {
      if (text) setSaved(JSON.parse(text));
    });
  }, []);

  function toggleSaved(event: EventItem) {
    const next = saved.some((e) => e.id === event.id)
      ? saved.filter((e) => e.id !== event.id)
      : [event, ...saved];
    setSaved(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)); // keep a copy on the phone
  }

  const value = { saved, isSaved: (id: string) => saved.some((e) => e.id === id), toggleSaved };
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error('useSaved must be used inside <SavedProvider>');
  return ctx;
}
