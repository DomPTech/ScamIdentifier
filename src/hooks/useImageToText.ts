import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { analyzeImage } from '../models/mirage';

export type ImageStatus = 'idle' | 'scanning';

// Picks an image, reads the text out of it, and passes it to onText like speech and paste do
export function useImageToText(onText: (text: string) => void) {
  const [status, setStatus] = useState<ImageStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const pick = useCallback(async () => {
    setError(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo access is needed to read a screenshot. Please allow it in Settings, then try again.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (picked.canceled) return;

    // The first scan is slow-ish because the model has to load
    setStatus('scanning');
    try {
      const text = await analyzeImage(picked.assets[0].uri);
      if (text) onText(text);
      else setError('I could not find any text in that image. You can paste or type the message instead.');
    } catch {
      setError('I could not read that image. You can paste or type the message instead.');
    } finally {
      setStatus('idle');
    }
  }, [onText]);

  return { status, error, pick };
}
