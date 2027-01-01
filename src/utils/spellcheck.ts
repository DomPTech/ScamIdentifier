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

// Splits a sentence into tokens
// I think this still has some issues with things like "U.S."
function tokenize(sentence: string): string[] {
  const trailingPunctuation = new RegExp("[.,!?;:]+$");

  return sentence
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => token.replace(trailingPunctuation, ""));
}

// Returns the number of misspelled words in a passage
export default async function spellcheckPassage(passage: string): Promise<number> {
  const spell = await getSpell();
  let errors = 0;
  
  const tokens = tokenize(passage);

  for (const token of tokens) {
    const cleaned = token.trim();
    if (!cleaned) continue;
    if (!spell.correct(cleaned)) {
      errors++;
    }
  }
  return errors;
}