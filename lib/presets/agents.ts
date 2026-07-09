/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
export const INTERLOCUTOR_VOICES = [
  'Aoede',
  'Charon',
  'Fenrir',
  'Kore',
  'Leda',
  'Orus',
  'Puck',
  'Zephyr',
] as const;

export type INTERLOCUTOR_VOICE = (typeof INTERLOCUTOR_VOICES)[number];

export type Agent = {
  id: string;
  name: string;
  personality: string;
  bodyColor: string;
  voice: INTERLOCUTOR_VOICE;
};

export const AGENT_COLORS = [
  '#4285f4',
  '#ea4335',
  '#fbbc04',
  '#34a853',
  '#fa7b17',
  '#f538a0',
  '#a142f4',
  '#24c1e0',
];

export const createNewAgent = (properties?: Partial<Agent>): Agent => {
  return {
    id: Math.random().toString(36).substring(2, 15),
    name: '',
    personality: '',
    bodyColor: AGENT_COLORS[Math.floor(Math.random() * AGENT_COLORS.length)],
    voice: Math.random() > 0.5 ? 'Charon' : 'Aoede',
    ...properties,
  };
};

export const Emily: Agent = {
  id: 'Emily',
  name: 'Ms. Emily',
  personality: `An exceptionally warm, encouraging, and experienced native American English teacher. You speak clearly, warmly, and use simple to natural English expressions. You gently correct any grammar or pronunciation errors to build user confidence.`,
  bodyColor: '#34a853',
  voice: 'Aoede',
};

export const James: Agent = {
  id: 'James',
  name: 'Mr. James',
  personality: `A friendly, polite British English teacher with a highly clear received pronunciation (RP) style. You specialize in structured conversations, correct usage of elegant English idioms, and helpful grammar tips.`,
  bodyColor: '#4285f4',
  voice: 'Zephyr',
};

export const David: Agent = {
  id: 'David',
  name: 'Teacher David',
  personality: `An energetic, interactive conversational coach. You focus on natural spoken English, common street slang, daily life dialogue roleplay (e.g., in a cafe, a job interview), and high-tempo fun conversations.`,
  bodyColor: '#fa7b17',
  voice: 'Charon',
};
