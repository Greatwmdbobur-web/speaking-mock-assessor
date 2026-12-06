// Exam formats and question banks.
//
// Each "step" is one recorded answer. A step can hold one question
// (IELTS Part 1) or several questions answered in one turn (CEFR Part 2).

export type ExamId = "ielts" | "cefr";

export interface Picture {
  label: string;
  emoji: string;
  description: string;
}

export interface Step {
  id: string;
  partId: string;
  prompt: string;
  /** Extra questions or cue-card points shown under the prompt. */
  bullets?: string[];
  pictures?: Picture[];
  /** CEFR Part 3: the two lists of arguments. */
  forList?: string[];
  againstList?: string[];
  prepSeconds: number;
  speakSeconds: number;
}

export interface PartInfo {
  id: string;
  title: string;
  instructions: string;
  /** What this part is designed to measure, passed to the assessor. */
  focus: string;
}

export interface ExamInfo {
  id: ExamId;
  name: string;
  shortName: string;
  description: string;
  parts: PartInfo[];
}

export const EXAMS: Record<ExamId, ExamInfo> = {
  ielts: {
    id: "ielts",
    name: "IELTS Speaking",
    shortName: "IELTS",
    description:
      "Three parts, about 11 to 14 minutes. Scored in bands 0 to 9 on fluency and coherence, lexical resource, grammatical range and accuracy, and pronunciation.",
    parts: [
      {
        id: "ielts-1",
        title: "Part 1: Introduction and interview",
        instructions:
          "The examiner asks you questions about yourself and familiar topics. Answer each question in a few sentences. You have up to 30 seconds per question.",
        focus: "Everyday topics, answering naturally and extending answers with reasons and examples.",
      },
      {
        id: "ielts-2",
        title: "Part 2: Long turn",
        instructions:
          "You get a task card. You have 1 minute to prepare (you can make notes), then speak for 1 to 2 minutes. Try to keep talking for the full 2 minutes.",
        focus: "Sustained speech on a topic, organising ideas, using a range of language without help.",
      },
      {
        id: "ielts-3",
        title: "Part 3: Discussion",
        instructions:
          "The examiner asks more abstract questions linked to the Part 2 topic. Give developed answers with opinions, reasons and examples. You have up to 60 seconds per question.",
        focus: "Discussing abstract issues, justifying opinions, speculating, comparing.",
      },
    ],
  },
  cefr: {
    id: "cefr",
    name: "CEFR Multilevel Speaking (Uzbekistan)",
    shortName: "CEFR",
    description:
      "Four sections, from A2 questions up to a C1 argument. Scored on a 0 to 75 scale and mapped to a CEFR level (B1, B2 or C1).",
    parts: [
      {
        id: "cefr-1.1",
        title: "Part 1.1: Personal questions",
        instructions:
          "Answer three short questions about yourself. There is no preparation time. You have 30 seconds for each answer.",
        focus: "A1 to A2: sharing personal information on familiar topics.",
      },
      {
        id: "cefr-1.2",
        title: "Part 1.2: Compare two pictures",
        instructions:
          "Look at the two pictures on one topic. Answer three questions. You have 45 seconds for the first question and 30 seconds for each of the other two. There is no preparation time.",
        focus: "B1: describing, comparing, giving and justifying a personal opinion.",
      },
      {
        id: "cefr-2",
        title: "Part 2: Long turn",
        instructions:
          "Read the three questions. You have 1 minute to prepare and then 2 minutes to answer all three questions together.",
        focus: "B2: reasoning about an abstract topic, analysing advantages and disadvantages.",
      },
      {
        id: "cefr-3",
        title: "Part 3: Argument",
        instructions:
          "Read the statement and the two lists of points. Choose two points from each side and build a balanced argument. You have 1 minute to prepare and 2 minutes to speak.",
        focus: "C1: analysing both sides of an argument and reaching a reasoned conclusion.",
      },
    ],
  },
};

export function isExamId(value: string): value is ExamId {
  return value === "ielts" || value === "cefr";
}

// ---------------------------------------------------------------------------
// IELTS question bank
// ---------------------------------------------------------------------------

const IELTS_PART1_TOPICS: { topic: string; questions: string[] }[] = [
  {
    topic: "Work or studies",
    questions: [
      "Do you work or are you a student?",
      "What do you like most about your studies or your job?",
      "Is there anything you would like to change about it?",
    ],
  },
  {
    topic: "Hometown",
    questions: [
      "Where is your hometown?",
      "What do you like about living there?",
      "Has your hometown changed much in recent years?",
    ],
  },
  {
    topic: "Music",
    questions: [
      "What kind of music do you enjoy?",
      "Did you learn to play a musical instrument as a child?",
      "Do you prefer listening to music alone or with other people?",
    ],
  },
  {
    topic: "Food",
    questions: [
      "What is your favourite food?",
      "Do you often cook at home?",
      "Is there any food you disliked as a child but enjoy now?",
    ],
  },
  {
    topic: "Weekends",
    questions: [
      "What do you usually do at the weekend?",
      "Do you prefer busy or relaxing weekends?",
      "What did you do last weekend?",
    ],
  },
  {
    topic: "Mobile phones",
    questions: [
      "How often do you use your mobile phone?",
      "What do you mostly use it for?",
      "Could you live without a mobile phone for a week?",
    ],
  },
];

const IELTS_PART2_3: { card: string; points: string[]; discussion: string[] }[] = [
  {
    card: "Describe a person who has influenced you.",
    points: ["who this person is", "how you know them", "what they have done", "and explain why they have influenced you"],
    discussion: [
      "What qualities make someone a good role model for young people?",
      "Do you think celebrities have too much influence on young people today?",
      "How has the role of parents in shaping children changed over the last few decades?",
      "Is it better to learn from your own mistakes or from other people's advice?",
    ],
  },
  {
    card: "Describe a place you visited that you would like to visit again.",
    points: ["where it is", "when you went there", "what you did there", "and explain why you would like to go back"],
    discussion: [
      "Why do people enjoy travelling to new places?",
      "What are the effects of tourism on local communities?",
      "Do you think people will travel more or less in the future? Why?",
      "Should governments limit the number of tourists in popular places?",
    ],
  },
  {
    card: "Describe a skill you learned that took a long time to master.",
    points: ["what the skill is", "when and how you learned it", "what difficulties you had", "and explain how you feel about it now"],
    discussion: [
      "Which skills do you think are most important for young people to learn today?",
      "Is it better to learn skills from a teacher or by yourself online?",
      "Why do some people give up learning new things as they get older?",
      "How might technology change the skills that people need for work?",
    ],
  },
  {
    card: "Describe a time when you had to make an important decision.",
    points: ["what the decision was", "when you made it", "how you made it", "and explain how you felt about the result"],
    discussion: [
      "What kinds of decisions do young people find most difficult?",
      "Should parents make important decisions for their teenage children?",
      "Do people today have too many choices in their daily lives?",
      "Is it better to make decisions quickly or to take a long time?",
    ],
  },
];

// ---------------------------------------------------------------------------
// CEFR Multilevel question bank
// ---------------------------------------------------------------------------

const CEFR_P11_SETS: string[][] = [
  [
    "What do you usually do in your free time?",
    "Tell me about your best friend.",
    "What is your favourite season of the year and why?",
  ],
  [
    "Describe the place where you live.",
    "What did you do on your last holiday?",
    "What kind of food do you like to eat?",
  ],
  [
    "Who do you live with?",
    "How do you usually travel to school or work?",
    "What sports or games do you enjoy?",
  ],
];

const CEFR_P12_SETS: { pictures: Picture[]; questions: string[] }[] = [
  {
    pictures: [
      { label: "Picture A", emoji: "🍲", description: "A family cooking a meal together in a home kitchen." },
      { label: "Picture B", emoji: "🍔", description: "Young people eating fast food at a busy restaurant." },
    ],
    questions: [
      "Describe and compare the two pictures. What is similar and what is different?",
      "Which way of eating do you prefer, and why?",
      "Why do you think fast food is becoming popular with young people?",
    ],
  },
  {
    pictures: [
      { label: "Picture A", emoji: "📚", description: "A student studying alone in a quiet library with books." },
      { label: "Picture B", emoji: "💻", description: "A group of students studying together online on laptops at a café." },
    ],
    questions: [
      "Describe and compare the two pictures. What is similar and what is different?",
      "Which way of studying works better for you, and why?",
      "Do you think online learning will replace classrooms in the future?",
    ],
  },
  {
    pictures: [
      { label: "Picture A", emoji: "🏙️", description: "A crowded city street with traffic and tall buildings." },
      { label: "Picture B", emoji: "🌄", description: "A quiet village in the mountains with small houses and gardens." },
    ],
    questions: [
      "Describe and compare the two pictures. What is similar and what is different?",
      "Where would you prefer to live, and why?",
      "Why do many young people move from villages to cities?",
    ],
  },
];

const CEFR_P2_SETS: { topic: string; questions: string[] }[] = [
  {
    topic: "Working from home",
    questions: [
      "What are the advantages of working from home?",
      "What are the disadvantages of working from home?",
      "Do you think more companies should let employees work from home? Why or why not?",
    ],
  },
  {
    topic: "Social media",
    questions: [
      "How has social media changed the way people communicate?",
      "What are the dangers of spending too much time on social media?",
      "Should there be age limits for using social media? Why or why not?",
    ],
  },
  {
    topic: "Studying abroad",
    questions: [
      "Why do many students want to study abroad?",
      "What difficulties might students face when they study in another country?",
      "Is studying abroad worth the cost? Explain your view.",
    ],
  },
];

const CEFR_P3_SETS: { statement: string; forList: string[]; againstList: string[] }[] = [
  {
    statement: "University education should be free for everyone.",
    forList: [
      "Gives equal opportunities to students from poor families",
      "Creates a more educated workforce",
      "Students graduate without debt",
      "Benefits the economy in the long term",
    ],
    againstList: [
      "Very expensive for the government",
      "Students may value free education less",
      "Universities may become overcrowded",
      "Taxpayers who did not study have to pay",
    ],
  },
  {
    statement: "Children should not be allowed to own smartphones until they are 14.",
    forList: [
      "Protects children from harmful online content",
      "Encourages outdoor play and real friendships",
      "Reduces problems with sleep and concentration",
      "Lowers the risk of cyberbullying",
    ],
    againstList: [
      "Parents cannot contact children easily",
      "Phones can be useful for learning",
      "Children may feel left out by their friends",
      "Children need to learn to use technology responsibly",
    ],
  },
  {
    statement: "Public transport in cities should be free.",
    forList: [
      "Reduces traffic and air pollution",
      "Helps people with low incomes",
      "Encourages people to leave their cars at home",
      "Makes city centres more lively",
    ],
    againstList: [
      "Costs the city a lot of money",
      "Buses and trains may become overcrowded",
      "Money could be spent on schools or hospitals instead",
      "Quality of service may get worse",
    ],
  },
];

// ---------------------------------------------------------------------------
// Building a test
// ---------------------------------------------------------------------------

function pick<T>(items: T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

function pickMany<T>(items: T[], count: number, rand: () => number): T[] {
  const copy = [...items];
  const out: T[] = [];
  while (out.length < count && copy.length > 0) {
    out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  }
  return out;
}

export function buildTest(exam: ExamId, rand: () => number = Math.random): Step[] {
  return exam === "ielts" ? buildIelts(rand) : buildCefr(rand);
}

function buildIelts(rand: () => number): Step[] {
  const steps: Step[] = [];
  const topics = pickMany(IELTS_PART1_TOPICS, 2, rand);
  topics.forEach((t, ti) =>
    t.questions.forEach((q, qi) =>
      steps.push({ id: `ielts-1-${ti}-${qi}`, partId: "ielts-1", prompt: q, prepSeconds: 0, speakSeconds: 30 }),
    ),
  );
  const set = pick(IELTS_PART2_3, rand);
  steps.push({
    id: "ielts-2",
    partId: "ielts-2",
    prompt: set.card,
    bullets: ["You should say:", ...set.points],
    prepSeconds: 60,
    speakSeconds: 120,
  });
  set.discussion.forEach((q, qi) =>
    steps.push({ id: `ielts-3-${qi}`, partId: "ielts-3", prompt: q, prepSeconds: 0, speakSeconds: 60 }),
  );
  return steps;
}

function buildCefr(rand: () => number): Step[] {
  const steps: Step[] = [];
  pick(CEFR_P11_SETS, rand).forEach((q, i) =>
    steps.push({ id: `cefr-1.1-${i}`, partId: "cefr-1.1", prompt: q, prepSeconds: 0, speakSeconds: 30 }),
  );
  const p12 = pick(CEFR_P12_SETS, rand);
  p12.questions.forEach((q, i) =>
    steps.push({
      id: `cefr-1.2-${i}`,
      partId: "cefr-1.2",
      prompt: q,
      pictures: p12.pictures,
      prepSeconds: 0,
      speakSeconds: i === 0 ? 45 : 30,
    }),
  );
  const p2 = pick(CEFR_P2_SETS, rand);
  steps.push({
    id: "cefr-2",
    partId: "cefr-2",
    prompt: `Topic: ${p2.topic}. Answer all three questions.`,
    bullets: p2.questions,
    prepSeconds: 60,
    speakSeconds: 120,
  });
  const p3 = pick(CEFR_P3_SETS, rand);
  steps.push({
    id: "cefr-3",
    partId: "cefr-3",
    prompt: p3.statement,
    forList: p3.forList,
    againstList: p3.againstList,
    prepSeconds: 60,
    speakSeconds: 120,
  });
  return steps;
}

/** Full text of a step as the candidate saw it, for the assessor. */
export function stepText(step: Step): string {
  const lines = [step.prompt];
  if (step.bullets) lines.push(...step.bullets.map((b) => `- ${b}`));
  if (step.pictures) lines.push(...step.pictures.map((p) => `${p.label}: ${p.description}`));
  if (step.forList) lines.push("FOR:", ...step.forList.map((b) => `- ${b}`));
  if (step.againstList) lines.push("AGAINST:", ...step.againstList.map((b) => `- ${b}`));
  return lines.join("\n");
}
