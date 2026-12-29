/**
 * The business behind the app, as the legal pages and the contact page show it.
 *
 * FILL THESE IN BEFORE LAUNCH (Google Play, Razorpay and Indian law all need them). Anything left null shows on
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
  company: null,
  /** Full postal address with PIN code. */
  address: null,
  /** The city whose courts deal with a dispute. */
  city: null,
  /** Support phone number with +91. */
  phone: null,
  /** Name of the person who handles complaints. */
  grievanceOfficer: null,
  /** Date these pages went live, for example "5 January 2027". */
  updated: null,
};

/** The app's name as the legal pages write it. */
export const APP_NAME = 'A4 Print';
