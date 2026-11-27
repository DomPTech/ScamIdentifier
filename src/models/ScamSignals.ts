export interface HardPositiveResult {
  score: number;
  matches: string[];
}

interface HardPositiveRule {
  label: string;
  pattern: RegExp;
  weight: number;
}

const MAX_BOOST = 6;

const HARD_POSITIVE_RULES: HardPositiveRule[] = [
  {
    label: 'sensitive-info request',
    pattern:
      /\b(?:ask(?:ed|ing)?|request(?:ed|ing)?|want(?:ed|ing)?|need(?:ed)?|send|give|provide|share|confirm|verify|tell)\b[^.!?\n]{0,50}\b(?:social security|ssn|sin|credit card|debit card|bank account|routing number|account number|password|passcode|pin|one[- ]time code|otp|verification code|security code|date of birth|mother'?s maiden name|driver'?s? licen[cs]e|passport)\b/i,
    weight: 5,
  },
  {
    label: 'social security number',
    pattern: /\b(?:social security(?: number)?|ssn|social insurance number)\b/i,
    weight: 4,
  },
  {
    label: 'credit card details',
    pattern: /\b(?:credit|debit)\s+card\s+(?:number|info|information|details|data)\b/i,
    weight: 4,
  },
  {
    label: 'bank account details',
    pattern:
      /\b(?:bank|checking|savings)\s+account\s+(?:number|info|information|details|data)\b|\brouting\s+number\b|\baccount\s+number\b/i,
    weight: 4,
  },
  {
    label: 'credentials requested',
    pattern: /\b(?:password|passcode|pin|one[- ]time code|otp|verification code|security code)\b/i,
    weight: 3,
  },
  {
    label: 'identity information',
    pattern:
      /\b(?:date of birth|mother'?s maiden name|driver'?s? licen[cs]e|passport number|national id)\b/i,
    weight: 3,
  },
  {
    label: 'payment method requested',
    pattern:
      /\b(?:gift card|wire transfer|money|crypto(?:currency)?|bitcoin|ethereum|usdt)\b/i,
    weight: 2.5,
  },
  {
    label: 'contact information requested',
    pattern:
      /\b(?:phone number|home address|mailing address|personal information|personal details)\b/i,
    weight: 2,
  },
  {
    label: 'urgency or account pressure',
    pattern:
      /\b(?:urgent|immediately|act now|right away|within \d+ (?:hours?|minutes?|days?)|account (?:is |has been )?(?:locked|suspended|closed|compromised)|verify your account|final warning|last chance)\b/i,
    weight: 2,
  },
  {
    label: 'classic scam lure',
    pattern:
      /\b(?:you(?:'ve| have) won|winner|prize|lottery|jackpot|free gift|unclaimed (?:money|funds)|inheritance|tax refund)\b/i,
    weight: 1.5,
  },
];

export function scoreHardPositives(input: string): HardPositiveResult {
  const text = input.toLowerCase();
  let score = 0;
  const matches: string[] = [];

  for (const rule of HARD_POSITIVE_RULES) {
    if (rule.pattern.test(text)) {
      score += rule.weight;
      matches.push(rule.label);
    }
  }

  return { score: Math.min(score, MAX_BOOST), matches };
}
