import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import nspell from 'nspell';
import { Platform } from 'react-native';

let promise: Promise<ReturnType<typeof nspell>> | null = null;

async function readAsset(module: number) {
  const asset = await Asset.fromModule(module).downloadAsync();

  if (Platform.OS === 'web') {
    const res = await fetch(asset.uri);
    return res.text();
  }

  return FileSystem.readAsStringAsync(asset.localUri!);
}

// Loads and caches the dictionary
function getSpell() {
  promise ??= Promise.all([
    readAsset(require('@/assets/dictionaries/en.aff')),
    readAsset(require('@/assets/dictionaries/en.dic')),
  ]).then(([aff, dic]) => nspell(aff, dic));
  return promise;
}

// Splits a sentence and returns the number of mispelled words
// TODO: handle punctuation
export default async function spellcheckSentence(sentence: string): Promise<number> {
  const spell = await getSpell();
  let errors = 0;

  for (const word of sentence.split(" ")) {
    const cleaned = word.trim();
    if (!cleaned) continue;
    if (!spell.correct(cleaned)) {
      errors++;
    }
  }
  return errors;
}