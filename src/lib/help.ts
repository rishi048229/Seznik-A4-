/** Help and policies: the same words on the website (Support, Me) and in the phone app (Me, Help, Policies). */
export type HelpLink = { label: string; web: string; app?: string };

export const HELP_STEPS: readonly { title: string; body: string; link?: HelpLink }[] = [
  { title: 'Charge and switch on', body: 'Charge the printer, then turn it on. Keep it close to your phone or computer.' },
  { title: 'Turn on Bluetooth', body: 'On your phone, turn on Bluetooth. If the app asks for permission to find nearby devices, allow it.' },
  { title: 'Connect the printer', body: 'In the phone app open Printer. On a computer open the Printer page in Chrome or Edge. Then pick your printer from the list.', link: { label: 'Open Printer', web: '/printer', app: '/connect' } },
  { title: 'Load paper the right way up', body: 'Only one side of thermal paper is coated. If a page comes out blank, turn the paper over.' },
  { title: 'Print looks light?', body: 'Raise Darkness in the print settings and print again. Also check that the battery is charged.' },
  { title: 'Page cut off or too small?', body: 'In the app and with a connected printer, choose the paper that is loaded. In the browser’s own print window, set the paper size to A4 and the scale to 100% (or “Actual size”).' },
  { title: 'Still stuck?', body: 'Message us on WhatsApp with a photo of the problem. We will help you sort it out.' },
];

export const HELP_FAQ: readonly { q: string; a: string; link?: HelpLink }[] = [
  { q: 'Which browsers can connect to the printer directly?', a: 'Chrome and Edge, on Android phones and on computers. Safari and browsers on iPhone or iPad cannot. There you can print through the print window, or save the page as a PDF and print it from a phone with the app.', link: { label: 'Try connecting', web: '/printer', app: '/connect' } },
  { q: 'What paper does it use?', a: 'Thermal paper only. No ink, toner or ribbon. The A4 printers take thermal A4 sheets and rolls. All of them are in the shop.', link: { label: 'Open the shop', web: '/store', app: '/store' } },
  { q: 'Will the print fade?', a: 'Thermal print can fade with heat and strong sunlight. Keep printed pages in a file or drawer, away from heat and sun. For bills and agreements you want to keep for years, make a photocopy.' },
  { q: 'Do I need an account?', a: 'Yes, a free one. Sign in once and it keeps working, also without internet. The same account works in the phone app and on the website.' },
  { q: 'Do I need the phone app, or is the website enough?', a: 'The website has all the Workspace tools and works on a phone or a computer. The phone app adds things that need a camera or a finger: scanning papers, drawn signatures, photo-to-outline colouring and tattoo stencils.' },
  { q: 'Are my documents uploaded anywhere?', a: 'On Starter, no. Your documents are made and kept on your own phone or browser. With Professional, if sync is on, your saved work is stored in your account so it shows on your other devices.' },
  { q: 'Why don’t I see my phone’s work on the website?', a: 'On Starter each device shows only the work made on it. Professional keeps your phone and your browsers in sync. What you already made is uploaded when it starts. You can turn sync off in Account.', link: { label: 'See Professional', web: '/account/plus', app: '/plus' } },
  { q: 'How do I order paper or a printer?', a: 'Open the shop, pick what you need and tap Buy on Amazon. You pay on Amazon, and Amazon delivers it and handles returns.', link: { label: 'Open the shop', web: '/store', app: '/store' } },
];

export const HELP_EMAIL = 'support@seznik.in';
/** The ready-made message. Professional is named in its first line: those messages are answered first. */
export const helpMessage = (paid: boolean) =>
  `${paid ? 'PROFESSIONAL, priority support\n\n' : ''}Hi Seznik, I need help with my printer.\n\nPrinter model:\nPhone or computer:\nWhat I was printing:\nWhat happened:`;
export const PRIORITY_NOTE = 'You have Professional: your message says so, and we answer it first.';

/** Pages of the website. The app opens them there, so both always show the same words. */
export const LEGAL_PAGES = [
  { path: '/privacy', label: 'Privacy policy', text: 'What we keep, why, and who can see it' },
  { path: '/terms', label: 'Terms and conditions', text: 'The rules for using the app and the website' },
  { path: '/user-policy', label: 'User policy', text: 'What must not be made or printed' },
  { path: '/refunds', label: 'Refunds and cancellation', text: 'Payments for Professional' },
  { path: '/contact', label: 'Contact us', text: 'Phone, email, address and complaints' },
  { path: '/delete-account', label: 'Delete your account', text: 'Remove your account and your data' },
] as const;
