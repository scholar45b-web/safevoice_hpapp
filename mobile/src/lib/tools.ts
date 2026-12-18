import type { Tool } from '@/db/types';

export interface ToolConfig {
  key: Tool;
  title: string;
  /** Who it is for, shown on the tool card. */
  prompt: string;
  /** Questions read aloud, one speech bubble each. */
  questions: string[];
  /** Show the mood check-in bar (Task 3 request). */
  mood?: boolean;
  /** Start with a full-screen emoji mood check before the first question (interview request). */
  moodFirst?: boolean;
}

/** Home Visit tools from wireframes p5/p6/p11-p15, p12 (Three Houses), p21 (Elderly), p22-p23 (Special needs). */
export const TOOLS: ToolConfig[] = [
  {
    key: 'STANDARD',
    title: 'Standard Interview',
    prompt: 'For adults. Starts with a mood check, then household, income and support.',
    moodFirst: true,
    questions: [
      'How have things been at home since the last visit?',
      'Who lives in the house with you now?',
      'Is anyone in the house working? How is money for food and bills?',
      'Is there anything you are worried about this week?',
      'What help would make the biggest difference right now?',
    ],
  },
  {
    key: 'CHILDREN',
    title: 'Three Houses',
    prompt: 'For children. Draw or talk through three houses.',
    questions: [
      'House of Worries: what makes you sad, scared or worried?',
      'House of Good Things: what makes you happy? Who helps you?',
      'House of Dreams: if everything was better, what would it look like?',
    ],
    mood: true,
  },
  {
    key: 'ELDERLY',
    title: 'Elderly Check-in',
    prompt: 'For older clients. Health, mobility and company.',
    questions: [
      'How are you feeling in your body today?',
      'Can you move around the house and go out on your own?',
      'Are you taking your medicine? Do you have enough?',
      'Who visits you or talks to you during the week?',
    ],
    mood: true,
  },
  {
    key: 'SPECIAL',
    title: 'Special Needs',
    prompt: 'Short questions. Use the mood faces if words are hard.',
    questions: ['How are you today?', 'What did you do today?', 'Is anything hurting or bothering you?', 'What do you like doing most?'],
    mood: true,
  },
];

export const toolByKey = (k: string | undefined): ToolConfig | undefined => TOOLS.find((t) => t.key === k);

/** The tools offered on a visit. Three Houses and Elderly stay defined so notes saved with them still open. */
export const VISIT_TOOLS = TOOLS.filter((t) => t.key === 'STANDARD' || t.key === 'SPECIAL');
