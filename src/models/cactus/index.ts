import { callCactus } from "./cactus";
export { CactusHost } from "./cactus";

export async function analyzeImage(imageUri: string): Promise<string> {
    return callCactus('describe', imageUri);
}

// TODO: add the function for needle 3 tool calling