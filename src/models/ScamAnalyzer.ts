export enum ScamSource {
    URL = 'url',
    SPELLCHECK = 'spellcheck',
    SIGNAL = 'signal'
}

export interface Token {
    token: string;
    start?: number;
    end?: number;
}

export interface ScamFinding {
    source: ScamSource;
    tokens: Token[];
    confidence: number;
    label?: string;
}

export interface ScamAnalysisResult {
    isScam: boolean;
    scamType: string;
    confidence: number;
    findings: ScamFinding[];
}

export class ScamAnalyzer {
    // TODO: load stuff here like the ScamClassifier
    constructor() {
    }

    async analyze(text: string): Promise<ScamAnalysisResult> {
        return { isScam: false, scamType: "", confidence: 0, findings: [] };
    }
}

const scamAnalyzer = new ScamAnalyzer();
export default scamAnalyzer;