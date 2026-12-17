/**
 * Demo mode: rule-written answers in the same shape as Claude's, so the app
 * can be tried end to end before an API key is bought. Clearly marked "demo"
 * in the app.
 */
import type { CoachStyle } from './prompts.js';

type Topic = 'food' | 'pain' | 'plateau' | 'rest' | 'week' | 'general';

const TOPICS: [RegExp, Topic][] = [
  [/hurt|pain|injur|knee|back|shoulder|sore/i, 'pain'],
  [/eat|food|protein|meal|diet|calori|hungry/i, 'food'],
  [/plateau|stuck|stall|bench|squat|deadlift|stronger/i, 'plateau'],
  [/rest|sleep|recover|tired|day off/i, 'rest'],
  [/week|review|progress/i, 'week'],
];

const ANSWERS: Record<Topic, string> = {
  food: 'Aim for your protein target first: about 30-40 g in each meal. After training, a plate with protein and carbs (chicken and rice, eggs and toast, Greek yogurt with fruit) within a couple of hours is plenty.',
  pain: 'Sharp pain means stop that exercise today. Lower the weight, shorten the range, or swap it (for knees: hip thrusts or leg curls instead of deep squats). If it hurts for more than a week, see a physio.',
  plateau: 'Stuck lifts usually need one of three things: more sleep, more food, or a lighter week. Try this: two weeks at the same weight adding one rep per set, then go up 2.5 kg.',
  rest: 'Rest is when you grow. Sleep 7-9 hours, walk 20-30 minutes on rest days, and keep protein up. One full rest day after two hard days is a good rhythm.',
  week: 'This week: show up for every planned workout, hit your protein most days, and beat last week’s kilograms by a little. Small wins every week add up fast.',
  general: 'Good question. Keep it simple: train your plan, eat your protein, sleep well, and add a little weight or one rep when the last session felt good.',
};

const SUGGESTIONS: Record<Topic, string[]> = {
  food: ['What should I eat before training?', 'Give me a high-protein snack', 'How much water do I need?'],
  pain: ['What can I do instead of squats?', 'How do I warm up my knees?', 'Should I train today?'],
  plateau: ['Plan a lighter week', 'How do I add reps safely?', 'Why is my bench stuck?'],
  rest: ['What should I do on a rest day?', 'How much sleep do I need?', 'Plan my week'],
  week: ['What should I improve next week?', 'Am I eating enough?', 'Give me a challenge'],
  general: ['Plan my week', 'What should I eat after training?', 'How do I break a plateau?'],
};

function voice(style: CoachStyle, name: string, text: string): string {
  switch (style) {
    case 'calm':
      return text;
    case 'friend':
      return `Hey ${name}! ${text}`;
    case 'hype':
      return `LET'S GO, ${name}! ${text} You've got this!`;
    case 'sergeant':
      return `LISTEN UP, ${name.toUpperCase()}! ${text.toUpperCase()}`;
    case 'savage':
      return `Alright ${name}, no bullshit: ${text} Now get your ass moving.`;
  }
}

export function mockChat(style: CoachStyle, name: string, message: string) {
  const topic = TOPICS.find(([re]) => re.test(message))?.[1] ?? 'general';
  const remember = /\b(i am|i'm|my |i have|i can't|i cannot)\b/i.test(message) ? [message.slice(0, 120)] : [];
  return { reply: `${voice(style, name, ANSWERS[topic])} (Demo answer: connect Claude for real coaching.)`, suggestions: SUGGESTIONS[topic], remember };
}

/** per typical portion: name, grams, kcal, protein, carbs, fat */
const FOODS: [RegExp, string, number, number, number, number, number][] = [
  [/eggs?/i, 'Egg', 50, 72, 6.3, 0.4, 4.8],
  [/toast|bread/i, 'Bread slice', 35, 86, 4.5, 14, 1.2],
  [/rice/i, 'Rice, cooked', 200, 260, 5.4, 56, 0.6],
  [/chicken/i, 'Chicken breast', 150, 248, 46, 0, 5.4],
  [/banana/i, 'Banana', 120, 107, 1.3, 27, 0.4],
  [/oat/i, 'Oats', 50, 195, 8.5, 33, 3.5],
  [/milk/i, 'Milk, glass', 250, 118, 8.5, 12, 3.8],
  [/pasta|spaghetti/i, 'Pasta, cooked', 200, 316, 11.6, 62, 1.8],
  [/salad/i, 'Mixed salad', 100, 17, 1.2, 3.3, 0.2],
  [/apple/i, 'Apple', 180, 94, 0.5, 25, 0.3],
  [/yog(h)?urt/i, 'Greek yogurt', 170, 124, 17, 7, 3.4],
  [/pizza/i, 'Pizza slice', 110, 293, 12, 36, 11],
  [/burger/i, 'Burger', 220, 550, 29, 53, 24],
  [/potato/i, 'Potatoes', 200, 174, 3.8, 40, 0.2],
  [/beef|steak/i, 'Beef steak', 180, 371, 54, 0, 16],
  [/fish|salmon/i, 'Salmon fillet', 150, 309, 33, 0, 18],
  [/coffee|latte/i, 'Latte', 350, 196, 11.5, 16, 9.5],
];

export function mockMeal(text: string) {
  const items = [];
  for (const [re, name, grams, kcal, protein, carbs, fat] of FOODS) {
    const m = text.match(new RegExp(`(\\d+)\\s*(?:x\\s*)?${re.source}`, 'i'));
    if (!re.test(text)) continue;
    const n = m ? Math.min(10, Number(m[1])) : 1;
    items.push({ name: n > 1 ? `${name} × ${n}` : name, grams: grams * n, kcal: kcal * n, protein: protein * n, carbs: carbs * n, fat: fat * n });
  }
  if (items.length === 0) {
    return {
      items: [
        { name: 'Chicken breast', grams: 150, kcal: 248, protein: 46, carbs: 0, fat: 5.4 },
        { name: 'Rice, cooked', grams: 200, kcal: 260, protein: 5.4, carbs: 56, fat: 0.6 },
        { name: 'Broccoli', grams: 100, kcal: 35, protein: 2.4, carbs: 7, fat: 0.4 },
      ],
      confidence: 'low' as const,
      note: 'Demo mode: this is a sample plate. Connect Claude to analyse your real photo.',
    };
  }
  return { items, confidence: 'medium' as const, note: 'Demo mode: estimated from typical portions. Connect Claude for photo analysis.' };
}
