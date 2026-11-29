import { CactusLM } from 'cactus-react-native';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';

const TRANSCRIBE_PROMPT =
  'Transcribe all text visible in this image exactly as written. Reply with only the text, or nothing if there is none.';

let lmPromise: Promise<CactusLM> | null = null;

async function loadModel(): Promise<CactusLM> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const asset = Asset.fromModule(require('../../assets/models/mirage.cact'));
  await asset.downloadAsync();

  const destDir = new Directory(Paths.document, 'cactus', 'models');
  if (!destDir.exists) destDir.create({ intermediates: true });

  const destFile = new File(destDir, 'mirage.cact');
  if (!destFile.exists) await new File(asset.localUri ?? asset.uri).copy(destFile);

  const lm = new CactusLM({ model: stripFileScheme(destFile.uri) });
  await lm.init();
  return lm;
}

function getModel(): Promise<CactusLM> {
  if (!lmPromise) {
    lmPromise = loadModel().catch((e) => {
      lmPromise = null;
      throw e;
    });
  }
  return lmPromise;
}

// The cactus native layer expects a bare filesystem path
function stripFileScheme(path: string): string {
  return path.replace(/^file:\/\//, '');
}

export async function analyzeImage(imageUri: string): Promise<string> {
  const lm = await getModel();
  const result = await lm.complete({
    messages: [{ role: 'user', content: TRANSCRIBE_PROMPT, images: [stripFileScheme(imageUri)] }],
    options: { temperature: 0.1, maxTokens: 400 },
  });
  return result.response.trim();
}
