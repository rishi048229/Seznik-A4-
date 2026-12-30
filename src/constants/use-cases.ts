import type { AppIconName } from '@/components/app-icon';
import { Brand, byScheme, themedStyles } from '@/constants/theme';

/** Filter groups shown as chips on the Use cases screen. */
export type UseCaseGroup = 'work' | 'study' | 'creative' | 'home';

/** On-brand washes for the icon tile: mint (green), peach (accent) or grey (neutral). */
export type UseCaseTint = 'mint' | 'peach' | 'grey';

export type UseCaseAction = {
  label: string;
  /** Expo Router path; cast `as Href` at the call site. */
  route: string;
};

export type UseCase = {
  id: string;
  title: string;
  /** Who it is for (the persona). */
  who: string;
  /** One line that sells it. */
  pitch: string;
  /** Three short "you can" lines. */
  bullets: [string, string, string];
  icon: AppIconName;
  tint: UseCaseTint;
  groups: UseCaseGroup[];
  /** First action is the main one. */
  actions: [UseCaseAction] | [UseCaseAction, UseCaseAction];
};

export const USE_CASE_GROUPS: { key: 'all' | UseCaseGroup; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'work', label: 'Work' },
  { key: 'study', label: 'Study' },
  { key: 'creative', label: 'Creative' },
  { key: 'home', label: 'Home' },
];

/** Icon tile colours. `ink` is the glyph colour and passes 3:1 on `wash`. */
export const USE_CASE_TINTS: Record<UseCaseTint, { wash: string; border: string; ink: string }> = themedStyles(() => ({
  mint: { wash: Brand.mint, border: byScheme('rgba(0, 150, 68, 0.2)', 'rgba(255, 255, 255, 0.12)'), ink: Brand.greenInk },
  peach: { wash: Brand.peachSoft, border: byScheme('rgba(255, 160, 135, 0.6)', 'rgba(255, 168, 143, 0.25)'), ink: byScheme('#8A3820', '#FFA88F') },
  grey: { wash: Brand.grey100, border: Brand.grey200, ink: Brand.grey900 },
}));

export const USE_CASES: UseCase[] = [
  {
    id: 'tattoo',
    title: 'Tattoo stencils',
    who: 'Tattoo artists',
    pitch: 'Clean thermal stencils at your station, no stencil machine needed.',
    bullets: [
      'Print flash designs as ready stencils',
      "Turn a client's photo into line art",
      'Mirrored and true to size in cm',
    ],
    icon: 'stencil',
    tint: 'peach',
    groups: ['creative', 'work'],
    actions: [
      { label: 'Browse flash', route: '/tattoos' },
      { label: 'Photo to stencil', route: '/tattoo/stencil' },
    ],
  },
  {
    id: 'students',
    title: 'Notes and assignments',
    who: 'Students',
    pitch: 'Print the PDF your friend sent on WhatsApp, right before class.',
    bullets: [
      'Notes, assignments and study PDFs',
      'Graph and ruled paper on demand',
      'Print in the library, hostel or bus',
    ],
    icon: 'school',
    tint: 'mint',
    groups: ['study'],
    actions: [{ label: 'Print paper', route: '/paper' }],
  },
  {
    id: 'teachers',
    title: 'Worksheets for little ones',
    who: 'Teachers and parents',
    pitch: 'Fresh practice sheets in seconds, as many copies as the class needs.',
    bullets: [
      'Letter and number tracing sheets',
      'Maths practice for any level',
      'Homework sheets for tomorrow',
    ],
    icon: 'pencil',
    tint: 'mint',
    groups: ['study', 'home'],
    actions: [
      { label: 'Tracing sheets', route: '/paper?type=letter-tracing' },
      { label: 'Maths practice', route: '/paper?type=maths-worksheet' },
    ],
  },
  {
    id: 'whatsapp',
    title: 'Print from WhatsApp',
    who: 'Everyone',
    pitch: 'Got a PDF or photo on WhatsApp? Share it to A4 Print and it prints.',
    bullets: [
      'Photos, PDFs, Word and Excel files',
      'Many photos at once, 1, 2 or 4 a page',
      'No downloads, no laptop, no cyber café',
    ],
    icon: 'logo-whatsapp',
    tint: 'mint',
    groups: ['work', 'home', 'study'],
    actions: [{ label: 'How it works', route: '/share' }],
  },
  {
    id: 'shop',
    title: 'GST bills at the counter',
    who: 'Shop owners',
    pitch: 'Proper GST invoices with a UPI QR, printed and sent on WhatsApp in seconds.',
    bullets: [
      'CGST/SGST or IGST worked out for you',
      'Customer scans the bill to pay by UPI',
      'Excel sales register for your CA',
    ],
    icon: 'receipt',
    tint: 'peach',
    groups: ['work'],
    actions: [
      { label: 'Make a bill', route: '/bills/edit' },
      { label: 'Bill book', route: '/bills' },
    ],
  },
  {
    id: 'shop-kit',
    title: 'Shop kit',
    who: 'Kirana, medical and retail shops',
    pitch: 'Price tags, offer posters, signs and a UPI pay standee for your counter.',
    bullets: [
      'Price tags with MRP and % off',
      'Hindi and English shop signs',
      'Scan-to-pay UPI QR standee',
    ],
    icon: 'storefront',
    tint: 'mint',
    groups: ['work'],
    actions: [
      { label: 'Open shop kit', route: '/shop' },
      { label: 'Price tags', route: '/shop/price-tags' },
    ],
  },
  {
    id: 'biodata-resume',
    title: 'Biodata & resume',
    who: 'Job seekers and families',
    pitch: 'A neat marriage biodata or a one-page resume, typed on the phone and printed in a minute.',
    bullets: [
      'Biodata in English, Hindi or both, with photo',
      'Resume layouts that fit on one page',
      'Your details are saved for next time',
    ],
    icon: 'person',
    tint: 'peach',
    groups: ['home', 'work'],
    actions: [
      { label: 'Marriage biodata', route: '/biodata' },
      { label: 'Resume', route: '/resume' },
    ],
  },
  {
    id: 'office',
    title: 'Office forms',
    who: 'Landlords, small offices, schools',
    pitch: 'Rent receipts, salary slips, certificates and visiting cards without Word or a laptop.',
    bullets: [
      'Rent receipts for many months at once',
      'Salary slip with net pay in words',
      '10 visiting cards on one A4 sheet',
    ],
    icon: 'briefcase',
    tint: 'mint',
    groups: ['work'],
    actions: [
      { label: 'Open office forms', route: '/office' },
      { label: 'Visiting cards', route: '/office/visiting-card' },
    ],
  },
  {
    id: 'agreements',
    title: 'Agreements & letters',
    who: 'Tenants, landlords, families',
    pitch: 'Rent agreements, affidavits, NOCs and letters in proper format, printed ready to sign.',
    bullets: [
      'Rent agreement with stamp-paper space',
      'Affidavits, NOCs and money receipts',
      'Leave, resignation and authority letters',
    ],
    icon: 'document-lock',
    tint: 'grey',
    groups: ['home', 'work'],
    actions: [
      { label: 'Rent agreement', route: '/agreements/rent-agreement' },
      { label: 'All formats', route: '/agreements' },
    ],
  },
  {
    id: 'cards',
    title: 'Cards & invitations',
    who: 'Birthdays, pujas, weddings',
    pitch: 'Invitations, greeting cards and thank-you notes, folded or flat, ready to hand out.',
    bullets: [
      'Birthday, puja, wedding and party invites',
      'Fold-in-half greeting cards',
      'Your words, date and venue filled in',
    ],
    icon: 'mail-open',
    tint: 'peach',
    groups: ['home', 'creative'],
    actions: [{ label: 'Make a card', route: '/cards' }],
  },
  {
    id: 'kids',
    title: 'Kids corner',
    who: 'Parents and teachers',
    pitch: 'Colouring pages, name stickers and learning charts for the fridge or the classroom.',
    bullets: [
      'Colouring pages for a rainy afternoon',
      'Name stickers for books and bottles',
      'Alphabet, numbers and times-table charts',
    ],
    icon: 'happy',
    tint: 'mint',
    groups: ['study', 'home'],
    actions: [
      { label: 'Open kids corner', route: '/kids' },
      { label: 'Colouring', route: '/kids/colouring' },
    ],
  },
  {
    id: 'office-on-the-go',
    title: 'Office on the go',
    who: 'Field sales and consultants',
    pitch: 'Scan, sign and print contracts at the client, wherever that is.',
    bullets: [
      'Scan papers with your camera',
      'Pull out the text and edit it',
      'Print a fresh copy to sign on the spot',
    ],
    icon: 'briefcase',
    tint: 'grey',
    groups: ['work'],
    actions: [
      { label: 'Scan a page', route: '/scan' },
      { label: 'Extract text', route: '/extract' },
    ],
  },
  {
    id: 'construction',
    title: 'Site plans to scale',
    who: 'Site engineers and contractors',
    pitch: 'Big drawings on the site, printed to scale across A4 sheets.',
    bullets: [
      'Floor plans and drawings to scale',
      'Large plans split across sheets',
      'A fresh copy when the old one tears',
    ],
    icon: 'construct',
    tint: 'grey',
    groups: ['work'],
    actions: [{ label: 'Print a plan', route: '/construction' }],
  },
  {
    id: 'id-photos',
    title: 'ID and photo copies',
    who: 'Everyone, for every form',
    pitch: 'No more running to the xerox shop for one more copy.',
    bullets: [
      'Aadhaar and PAN, front and back on one page',
      'Passport-size photos on a sheet',
      'Copies for bank, school and office forms',
    ],
    icon: 'id-card',
    tint: 'mint',
    groups: ['home', 'work'],
    actions: [{ label: 'Copy an ID', route: '/id-photos' }],
  },
  {
    id: 'home',
    title: 'Home and family',
    who: 'Home and family',
    pitch: 'Little things for the house: memories, posters and recipes.',
    bullets: [
      'Photo collages for the fridge',
      "Big posters for the kids' room",
      'Recipes straight from a website',
    ],
    icon: 'home',
    tint: 'peach',
    groups: ['home', 'creative'],
    actions: [
      { label: 'Make a collage', route: '/collage' },
      { label: 'Poster', route: '/poster' },
    ],
  },
  {
    id: 'travel',
    title: 'On the road',
    who: 'Travellers and delivery',
    pitch: 'It runs on battery, so it prints in the car, van or station.',
    bullets: [
      'Boarding passes and train tickets',
      'Delivery and shipping labels',
      'Print from any website on your phone',
    ],
    icon: 'airplane',
    tint: 'grey',
    groups: ['work', 'home'],
    actions: [
      { label: 'Open a website', route: '/browser' },
      { label: 'Labels', route: '/labels' },
    ],
  },
  {
    id: 'marketing',
    title: 'Flyers and menus',
    who: 'Events and small business',
    pitch: 'Get the word out today with flyers, menus and QR codes.',
    bullets: [
      'Flyers for a sale or an event',
      "Menus for today's specials",
      'QR codes for UPI, Wi-Fi or your shop',
    ],
    icon: 'megaphone',
    tint: 'peach',
    groups: ['work', 'creative'],
    actions: [
      { label: 'Create', route: '/create' },
      { label: 'Templates', route: '/templates' },
    ],
  },
];

/** Benefits of thermal printing, for the "Why no ink" section. No specs, just benefits. */
export const NO_INK_BENEFITS: { icon: AppIconName; title: string; body: string }[] = [
  { icon: 'noInk', title: 'No ink or toner, ever', body: 'Heat draws on thermal paper, so there are no cartridges to buy or dry out.' },
  { icon: 'hand-left', title: 'Palm-size', body: 'Small enough for a bag, a drawer or a shop counter.' },
  { icon: 'battery-full', title: 'Runs on battery', body: 'Print where there is no plug point.' },
  { icon: 'bluetooth', title: 'Bluetooth', body: 'Pairs with your phone. No cables, no Wi-Fi setup.' },
  { icon: 'flash', title: 'A4 in seconds', body: 'Tap print and the page is in your hand.' },
];

export function findUseCase(id: string | undefined) {
  return id ? USE_CASES.find((item) => item.id === id) : undefined;
}
