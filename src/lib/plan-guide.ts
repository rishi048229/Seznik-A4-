import { CLOUD_MB, FAR_PRINTS_PER_MONTH, TOOL_LIMITS, type PlanFeature } from '@/lib/plan';

/** The plans page explains every part of both plans with these words. Facts only: limits come from plan.ts. */
export type GuideChapter = {
  id: string;
  /** The moving scene and its steps (src/lib/plus-scenes.ts). Without one the page shows the real app. */
  scene?: PlanFeature;
  tab: string;
  title: string;
  accent: string;
  text: string;
  example: { who: string; text: string };
  know: readonly { q: string; a: string }[];
  starter: string;
  pro: string;
};

const far = FAR_PRINTS_PER_MONTH.plus.toLocaleString('en-US');

export const PLAN_GUIDE: readonly GuideChapter[] = [
  {
    id: 'free-printing',
    tab: 'Printing',
    title: 'Print on your own printer,',
    accent: 'free for always.',
    text: 'This is the heart of Seznik A4, and it is in both plans. Connect your printer by Bluetooth, open or make a page, and print. There is no page limit and no end date.',
    example: { who: 'A stationery shop', text: 'Prints customers’ PDFs, bills and price tags all day from one phone. It never needs to pay.' },
    know: [
      { q: 'What can I make?', a: 'Bills, letters, agreements, resumes, ID photos, question papers, kids sheets, shop signs, tattoo outlines and your own designs on a blank A4 page.' },
      { q: 'Does it need internet?', a: 'Sign in once. After that, making and printing pages works without internet.' },
      { q: 'Is anything added to my page?', a: 'On Starter, pages you make here have a small “Powered by Seznik A4” at the bottom. Your own files, court papers and ID photos never have it. On Professional no page has it.' },
      { q: 'Where is my work kept?', a: 'On the phone or browser you made it on. On Starter we never see it.' },
    ],
    starter: 'No limit, with a small mark',
    pro: 'No limit, no mark',
  },
  {
    id: 'far-print',
    scene: 'print_anywhere',
    tab: 'Far print',
    title: 'You are here. The printer is there.',
    accent: 'It still prints.',
    text: 'Send a page from any phone or computer you are signed in on. It comes out of the printer that is connected to another one, in the next room or in another city.',
    example: { who: 'An advocate', text: 'Finishes a draft at home at night and sends it. The page is printed at the office, where the clerk’s phone is connected to the printer.' },
    know: [
      { q: 'What must be ready there?', a: 'The phone app or the website, open and signed in to your account, with the printer connected.' },
      { q: 'What if the printer is off?', a: 'The page waits for up to 24 hours. It prints when the phone and the printer are connected again.' },
      { q: 'How is it counted?', a: 'One file is one far print, however many pages it has. The count starts again on the 1st of each month.' },
    ],
    starter: 'Not included',
    pro: `${far} a month`,
  },
  {
    id: 'cloud',
    scene: 'cloud_sync',
    tab: 'Cloud and sync',
    title: 'Your work, on every device',
    accent: 'you sign in on.',
    text: `You get ${CLOUD_MB.plus} MB for your files, in clear folders for PDF, Word, Excel, photos and slides. Bills, designs and letters you make on the phone also show on the computer, and the other way round.`,
    example: { who: 'A shop with a counter and an office', text: 'Makes a bill on the phone at the counter. A moment later it is on the office computer, ready to print again.' },
    know: [
      { q: 'Must I sync?', a: 'No. You can turn sync off on any device in Account. That device then keeps its work to itself.' },
      { q: 'How large can one file be?', a: 'Up to 16 MB. Everything together can be 300 MB.' },
      { q: 'What if my phone is lost?', a: 'Sign in on a new one. What was synced comes back. You can also see every device on your account and sign it out.' },
    ],
    starter: 'Only on this device',
    pro: `${CLOUD_MB.plus} MB, sync on or off`,
  },
  {
    id: 'converters',
    scene: 'high_limits',
    tab: 'Converters',
    title: 'Change any file into the one',
    accent: 'you need.',
    text: `Every converter is open in both plans. The plans differ in how many files a day: Starter has ${TOOL_LIMITS.free.convert} in all, Professional has ${TOOL_LIMITS.plus.convert} for each converter on its own.`,
    example: { who: 'A cyber cafe', text: 'Changes forty Word forms to PDF for customers before lunch, and still has 460 left in that converter for the day.' },
    know: [
      { q: 'When does the count start again?', a: 'Every day. Unused files are not carried over.' },
      { q: 'What is an edited PDF save?', a: `Saving a PDF after you change words, sign or fill it. Starter has ${TOOL_LIMITS.free.pdf_save} a day, Professional ${TOOL_LIMITS.plus.pdf_save}.` },
      { q: 'Do I need Professional to try one?', a: 'No. Try any of them on Starter first and check that the result is right for you.' },
    ],
    starter: `${TOOL_LIMITS.free.convert} files a day in all`,
    pro: `${TOOL_LIMITS.plus.convert} a day, each`,
  },
  {
    id: 'templates',
    scene: 'premium_templates',
    tab: 'Templates',
    title: 'Pages that look like',
    accent: 'a designer made them.',
    text: 'Starter has free templates in every section. Professional opens the premium ones too: legal papers, office notices, school papers, bills, resumes, biodata, certificates and cards.',
    example: { who: 'A teacher', text: 'Picks a premium project cover, changes the school name and the photo, and prints it for the class.' },
    know: [
      { q: 'Can I look before I pay?', a: 'Yes. Premium designs show a small Pro mark, and you can open them to see how they look.' },
      { q: 'Can I change them?', a: 'Yes. The words, photos, colours and places are all yours to change.' },
      { q: 'What if I go back to Starter?', a: 'What you already made stays with you.' },
    ],
    starter: 'Free templates',
    pro: 'All templates',
  },
  {
    id: 'your-ai',
    scene: 'connect_ai',
    tab: 'Your AI',
    title: 'Tell your AI what you need.',
    accent: 'It makes the page.',
    text: 'Already use Claude, ChatGPT or Gemini? Connect it once to your Seznik account. Then ask in your own words, and the finished page is in your account, ready to check and print.',
    example: { who: 'A school office', text: 'Asks: “Write a notice, school is closed on Friday.” The notice is ready in Seznik A4 with the right layout.' },
    know: [
      { q: 'How do I connect it?', a: 'Copy the Seznik address into your AI app once and press Allow. The steps for Claude, ChatGPT and Gemini are just above.' },
      { q: 'Is the AI included in the price?', a: 'No. You use your own AI account, and its maker may ask for its own plan. The connection from our side is included.' },
      { q: 'What can it do in my account?', a: 'Make, find and change your pages and bills, and send them to your printer. It cannot delete anything. Remove it in Account and it can no longer open your work.' },
    ],
    starter: 'Not included',
    pro: 'Included',
  },
];

/** "What do you need?": each answer says which plan it takes. */
export const PLAN_NEEDS: readonly { id: string; label: string; pro: boolean; chapter: string }[] = [
  { id: 'print', label: 'Print on my own printer', pro: false, chapter: 'free-printing' },
  { id: 'make', label: 'Make bills, letters and forms', pro: false, chapter: 'free-printing' },
  { id: 'few', label: 'Convert a few files a day', pro: false, chapter: 'converters' },
  { id: 'far', label: 'Print from another place', pro: true, chapter: 'far-print' },
  { id: 'both', label: 'Same work on phone and computer', pro: true, chapter: 'cloud' },
  { id: 'many', label: 'Convert many files a day', pro: true, chapter: 'converters' },
  { id: 'designs', label: 'Use premium designs', pro: true, chapter: 'templates' },
  { id: 'ai', label: 'Use Claude, ChatGPT or Gemini', pro: true, chapter: 'your-ai' },
];

/** What happens with the money, in order. */
export const PAY_STEPS: readonly { title: string; text: string }[] = [
  { title: 'You approve once', text: 'With UPI, a card or your bank, through Razorpay. The full amount with GST is shown before you pay.' },
  { title: 'Professional opens', text: 'As soon as the payment is confirmed, normally within a few minutes. In the app and on the website, with one account.' },
  { title: 'It renews by itself', text: 'Every month or every year, as you chose. If a payment fails it is tried again, and your plan stays on for 3 more days.' },
  { title: 'You stop it any time', text: 'Account, Plans, Stop autopay. No more money is taken, and you keep Professional until the end of the time you paid for.' },
];
