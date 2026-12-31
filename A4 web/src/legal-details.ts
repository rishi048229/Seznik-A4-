/**
 * The business behind the app, as the legal pages and the contact page show it.
 *
 * Taken from the public legal pages of pos.seznik.in (30 December 2026). Anything set back to null shows on
 * the pages as a yellow "to be added" marker and `npm run check:legal` fails.
 */
export const LEGAL_DETAILS: {
  company: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  grievanceOfficer: string | null;
  updated: string | null;
} = {
  /** Registered name, for example "Example Private Limited". */
  company: 'Seznik Innovations',
  /** Full postal address with PIN code. */
  address: 'Office No 201, Connaught Place, Pune - 411001, Maharashtra, India',
  /** The city whose courts deal with a dispute. */
  city: 'Pune, Maharashtra',
  /** Support phone number with +91. */
  phone: '+91 82378 69618',
  /** Name of the person who handles complaints. */
  grievanceOfficer: 'Adesh Warade',
  /** Date these pages went live, for example "5 January 2027". */
  updated: '30 December 2026',
};

/** The app's name as the legal pages write it. */
export const APP_NAME = 'Seznik A4';
