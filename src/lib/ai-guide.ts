/**
 * How to use Seznik with your own AI: the steps for each AI app and requests to copy. One list for the app, the
 * website's Connect page and the Plans page. Every request here is run with a real AI against the server by
 * backend/scripts/ai-questions.mts, so add one only if it passes there.
 * Steps checked against the apps' own help pages in December 2026 (links in src/app/ai.tsx).
 */
export const SEZNIK_AI_ADDRESS = 'https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp';

export type AiGuideApp = { id: 'claude' | 'chatgpt' | 'gemini'; name: string; where: string; steps: readonly string[]; shows: readonly AiShow[] };

/** What the moving picture shows for each step: a plain window with the button to press, not a copy of the app's own screen. */
export type AiShow =
  | { kind: 'open'; bar: string; title: string; button: string }
  | { kind: 'paste'; title: string; button: string }
  | { kind: 'term'; line: string }
  | { kind: 'allow' }
  | { kind: 'ask'; say: string; makes: string };
/** How long one step is shown. */
export const AI_SHOW_MS = 4400;

export const AI_GUIDE_APPS: readonly AiGuideApp[] = [
  {
    id: 'claude',
    name: 'Claude',
    where: 'Works on the free Claude plan too. Set it up once in a browser, then it also works in the Claude phone app.',
    steps: [
      'Open claude.ai/customize/connectors and sign in to Claude.',
      'Press Add, then Add custom connector. Paste the Seznik address, press Continue, then Add.',
      'Press Connect. Sign in to Seznik on the page that opens and press Allow.',
      'In a chat press +, then Connectors, and check that Seznik is on. Now ask.',
    ],
    shows: [
      { kind: 'open', bar: 'claude.ai/customize/connectors', title: 'Connectors', button: 'Add' },
      { kind: 'paste', title: 'Add custom connector', button: 'Add' },
      { kind: 'allow' },
      { kind: 'ask', say: 'Make an office notice in Seznik', makes: 'NOTICE' },
    ],
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    where: 'OpenAI lists this for Business, Enterprise and Edu plans, on chatgpt.com in a computer browser.',
    steps: [
      'Open chatgpt.com/plugins, press +, then Add custom MCP server.',
      'Name it Seznik, paste the Seznik address and choose OAuth. Accept the warning, create it and install it.',
      'Sign in to Seznik on the page that opens and press Allow.',
      'In a chat type @ and pick Seznik. Now ask.',
    ],
    shows: [
      { kind: 'open', bar: 'chatgpt.com/plugins', title: 'Plugins', button: '+' },
      { kind: 'paste', title: 'Add custom MCP server', button: 'Create' },
      { kind: 'allow' },
      { kind: 'ask', say: 'Make an office notice in Seznik', makes: 'NOTICE' },
    ],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    where: 'Through Gemini CLI on a computer. The Gemini phone app cannot add Seznik in India yet.',
    steps: [
      `In a terminal run: gemini mcp add --transport http --scope user seznik ${SEZNIK_AI_ADDRESS}`,
      'Start Gemini CLI again and type /mcp auth seznik.',
      'Sign in to Seznik on the page that opens and press Allow. Now ask.',
    ],
    shows: [
      { kind: 'term', line: 'gemini mcp add … seznik' },
      { kind: 'term', line: '/mcp auth seznik' },
      { kind: 'allow' },
    ],
  },
];

export type AiPrompt = { ask: string; get: string };
export type AiPromptGroup = { id: string; title: string; prompts: readonly AiPrompt[] };

export const AI_PROMPTS: readonly AiPromptGroup[] = [
  {
    id: 'office',
    title: 'Office',
    prompts: [
      { ask: 'Make an office notice in Seznik: water supply closed this Sunday, 10 am to 4 pm, signed Executive Engineer.', get: 'A one-page notice with heading, date and place to sign' },
      { ask: 'Make a circular in Seznik for all staff: office closed on 26 January for Republic Day.', get: 'A circular ready for the notice board' },
      { ask: 'Write a letter in Hindi to the bank manager to update my mobile number, and save it in Seznik. Leave blanks for my details.', get: 'A Hindi letter with blanks to fill by hand' },
    ],
  },
  {
    id: 'school',
    title: 'School',
    prompts: [
      { ask: 'Make a maths worksheet in Seznik for class 3 with 20 questions on addition and subtraction, with space to write the answers.', get: 'A worksheet with name, class and date at the top' },
      { ask: 'Write a leave application to the principal for 2 days because of fever, and save it in Seznik.', get: 'An application with blanks for name and class' },
      { ask: 'Find a certificate template in Seznik and fill it for Aarav Mehta, first prize in the science exhibition.', get: 'A ready Seznik certificate with the name on it' },
    ],
  },
  {
    id: 'legal',
    title: 'Legal',
    prompts: [
      { ask: 'Make a draft affidavit in Seznik for change of address. Leave blanks for the names and addresses.', get: 'A draft to have checked and notarised' },
      { ask: 'Make a rent agreement draft in Seznik for a shop, 11 months, rent ₹12,000 a month. Leave blanks for the names.', get: 'A draft agreement with numbered points' },
    ],
  },
  {
    id: 'shop',
    title: 'Shop',
    prompts: [
      { ask: 'Make a GST bill in Seznik for Sharma Traders, Maharashtra: 4 A4 paper reams at ₹300 with 18% GST.', get: 'A numbered bill. Seznik works out the GST and the total' },
      { ask: 'Make an estimate in Seznik for Patel Stores: 10 thermal paper rolls at ₹90 each.', get: 'An estimate you can turn into a bill later' },
      { ask: 'Show me all my Seznik bills for Sharma Traders.', get: 'A list with number, date and amount' },
    ],
  },
  {
    id: 'change',
    title: 'Change and print',
    prompts: [
      { ask: 'In my Seznik water supply notice, change the day to next Monday.', get: 'The same page with the new date, not a second copy' },
      { ask: 'Find the Seznik page that has the words Republic Day.', get: 'The page, found by the words on it' },
      { ask: 'Is my Seznik printer ready?', get: 'Which phone or computer is online and has the printer' },
      { ask: 'Print 2 copies of my water supply notice on my Seznik printer.', get: 'Sent to the phone or computer that has the printer' },
      { ask: 'Cancel my last Seznik print.', get: 'The job is stopped if it has not started' },
    ],
  },
];

/** Good habits, in plain words. */
export const AI_TIPS: readonly string[] = [
  'Say “in Seznik” or “save it in Seznik”. Then your AI knows where the page must go.',
  'Give names, dates and amounts. If you do not have them, say “leave blanks”.',
  'Ask for changes in the same chat. The same page is corrected.',
  'Read the page before you print it. An AI can make mistakes.',
];
