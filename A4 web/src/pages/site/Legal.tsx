/*
 * DRAFT, REVIEW BEFORE LAUNCH. Privacy policy, terms of use and account deletion pages.
 * Written to describe what the app and website actually do today (local-first storage, optional cloud sync,
 * Bluetooth printing, on-device text reading). They are NOT legal advice: have them reviewed (India's DPDP Act
 * 2023, Google Play's User Data policy) and fill every [placeholder] before going live. The phone app links here
 * (EXPO_PUBLIC_WEBSITE_URL + /privacy, /terms, /delete-account), and Google Play needs the /delete-account URL.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { PageHero } from '~/pages/site/parts/PageBits';
import { BRAND, STORE_WHATSAPP, SUPPORT_EMAIL } from '~/site';

import './legal.css';

/** Edit before launch. */
const LEGAL = {
  company: `${BRAND} [registered company name]`,
  address: '[registered address]',
  updated: '[date of publishing]',
  grievanceOfficer: '[name of the grievance officer]',
};

const WHATSAPP = String(STORE_WHATSAPP).replace(/\D/g, '');
const EMAIL = String(SUPPORT_EMAIL);

function Contact() {
  return (
    <>
      {EMAIL ? (
        <>
          email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </>
      ) : (
        'email [support email]'
      )}
      {WHATSAPP ? (
        <>
          {' '}
          or WhatsApp <a href={`https://wa.me/${WHATSAPP}`}>+{WHATSAPP}</a>
        </>
      ) : null}
    </>
  );
}

function LegalPage({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} lead={lead} />
      <section className="legal">
        <div className="container legal-doc">
          <p className="legal-updated">Last updated: {LEGAL.updated}</p>
          {children}
          <nav className="legal-links" aria-label="Legal pages">
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms of use</Link>
            <Link to="/delete-account">Delete your account</Link>
          </nav>
        </div>
      </section>
    </>
  );
}

export function Privacy() {
  return (
    <LegalPage eyebrow="Privacy" title="Privacy policy" lead="What we keep, where it lives, and how you stay in control.">
      <h2>The short version</h2>
      <ul>
        <li>The A4 Print app and the Studio work without an account. Without one, everything you make stays on your phone or in your browser, and we never see it.</li>
        <li>If you turn on cloud sync, the data you choose to sync is stored in your account so it appears on your other devices.</li>
        <li>We do not sell your data and we do not show ads.</li>
        <li>You can download everything or delete your account at any time, from the app or the website.</li>
      </ul>

      <h2>Who we are</h2>
      <p>
        This policy covers the A4 Print app, the website and the Studio, run by {LEGAL.company}, {LEGAL.address}. Questions: <Contact />.
      </p>

      <h2>Using the app without an account</h2>
      <p>
        Bills, shop details, designs, form entries, recent prints and settings are saved on your device only. Printing happens directly between your
        device and your printer over Bluetooth (or USB on a computer). Reading text from photos (the Extract tool) runs on your device: on Android
        through Google&apos;s on-device text recognition, and in the browser through an engine that is downloaded once from a public content network
        (jsDelivr) and then runs locally. Your images are not uploaded to us for this.
      </p>

      <h2>What we collect when you use cloud sync</h2>
      <ul>
        <li><b>Account details:</b> your email address and/or mobile number, an optional name, and a password (stored only as a one-way hash). If you use Google sign-in we receive your Google account id, email and name.</li>
        <li><b>Your synced content:</b> the saved documents, designs, settings, recent prints and photos you choose to sync, and print jobs you send to your own devices.</li>
        <li><b>Devices:</b> the devices signed in to your account (type, a name you can see in the app, app version, last time seen), so you can see and sign them out.</li>
        <li><b>Security records:</b> sign-in and security events with time and IP address, kept to protect your account and stop abuse.</li>
      </ul>
      <p>We do not collect your contacts, location, or anything on your device that you did not save in the app.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To sign you in, keep your data in step across your devices, and send print jobs to your own printer.</li>
        <li>To send one-time codes, password resets and alerts about new sign-ins.</li>
        <li>To keep the service secure, fix problems and enforce plan limits.</li>
      </ul>

      <h2>Who processes it for us</h2>
      <p>We use a small number of service providers, only to run the service:</p>
      <ul>
        <li>DigitalOcean: servers and file storage for photos.</li>
        <li>Neon: the database that stores accounts and synced data.</li>
        <li>Resend: sends sign-in codes and account emails.</li>
        <li>MSG91: sends SMS codes, only if you sign in with a mobile number.</li>
        <li>Google: only if you choose &quot;Continue with Google&quot;.</li>
      </ul>
      <p>Data may be processed outside India by these providers. [Confirm the regions you deploy to and list them here.]</p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Synced data stays until you delete it or delete your account.</li>
        <li>Items you delete are removed from the cloud after a short period that lets your other devices catch up.</li>
        <li>When you delete your account, your account and synced data are erased, normally within 7 days. Security records are kept for up to 90 days.</li>
      </ul>

      <h2>Your choices and rights</h2>
      <ul>
        <li>Download all your synced data: Storage &amp; sync &gt; Export my data (app) or Account &gt; Download my data (website).</li>
        <li>Correct your details, sign out other devices, or switch back to &quot;this phone only&quot; at any time.</li>
        <li>Delete your account: see <Link to="/delete-account">Delete your account</Link>.</li>
        <li>Grievances: {LEGAL.grievanceOfficer}, <Contact />. We aim to reply within [30] days.</li>
      </ul>

      <h2>Children</h2>
      <p>Kids and Study sheets are made for parents and teachers to print. Cloud accounts are for users aged 18 or over, or used with a parent&apos;s consent.</p>

      <h2>Changes</h2>
      <p>If we change this policy we will update the date above, and tell signed-in users in the app for significant changes.</p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage eyebrow="Terms" title="Terms of use" lead="The rules for using the A4 Print app, the Studio and cloud sync.">
      <h2>Agreement</h2>
      <p>
        By using the A4 Print app, the website or the Studio, you agree to these terms. They are between you and {LEGAL.company}, {LEGAL.address}.
      </p>

      <h2>The service</h2>
      <ul>
        <li>The app and the Studio help you make and print documents on thermal printers. Most features work without an account.</li>
        <li>Cloud sync is optional and needs an account. Some cloud features need a paid plan; the plan, price and limits are shown before you pay.</li>
        <li>We may change or improve features. If we remove a paid feature you have paid for, we will tell you and offer a fair remedy.</li>
      </ul>

      <h2>Your account</h2>
      <ul>
        <li>Keep your password and sign-in codes private. You are responsible for what happens under your account.</li>
        <li>Tell us quickly if you think someone else is using it (and use &quot;Sign out everywhere&quot;).</li>
      </ul>

      <h2>Your content</h2>
      <ul>
        <li>What you create and upload stays yours. You give us permission to store, copy and show it only to run the service for you (for example, to sync it to your devices).</li>
        <li>Templates (bills, agreements, letters and others) are general formats, not legal, tax or financial advice. Check documents before you rely on them, and get professional advice where needed.</li>
        <li>Do not use the service for anything unlawful, to copy other people&apos;s documents or identities, or to make fake documents.</li>
      </ul>

      <h2>Fair use</h2>
      <p>Do not try to break, overload or get around the security or plan limits of the service, or access other people&apos;s data.</p>

      <h2>Printers and paper</h2>
      <p>Hardware and paper are sold separately and are covered by their own warranty and return terms. [Link your warranty / returns policy here.]</p>

      <h2>Liability</h2>
      <p>
        The service is provided as it is. To the extent the law allows, we are not liable for indirect losses, or for losses from documents you
        print or rely on. Nothing here limits rights you have under Indian consumer law. [Have this section reviewed.]
      </p>

      <h2>Ending</h2>
      <p>
        You can stop using the service and delete your account at any time. We may suspend accounts that break these terms. If a paid plan ends,
        your data stays readable and you can export it.
      </p>

      <h2>Law and contact</h2>
      <p>
        These terms are governed by the laws of India; courts at [city] have jurisdiction. Questions: <Contact />.
      </p>
    </LegalPage>
  );
}

export function DeleteAccount() {
  return (
    <LegalPage eyebrow="Your data" title="Delete your account" lead="Remove your account and everything synced to it. Data on your own devices stays unless you delete it there.">
      <h2>Delete it yourself (fastest)</h2>
      <ol>
        <li>
          <b>In the A4 Print app:</b> Me &gt; Storage &amp; sync &gt; Delete my account, then confirm with your password or a one-time code.
        </li>
        <li>
          <b>On the website:</b> sign in, open <Link to="/account">Account</Link>, choose Delete my account and confirm with your password or a one-time code.
        </li>
      </ol>
      <p>Before deleting, you can download a copy: &quot;Export my data&quot; in the app, &quot;Download my data&quot; on the website.</p>

      <h2>Ask us to delete it</h2>
      <p>
        Cannot sign in? Contact us from the email address or mobile number on the account: <Contact />. Write &quot;Delete my A4 account&quot;. We may
        ask you to confirm a one-time code so nobody else can delete your account.
      </p>

      <h2>What is deleted, and when</h2>
      <ul>
        <li>Deleted at once: your sign-ins on every device stop working.</li>
        <li>Deleted within 7 days: your account details, synced documents, designs, settings, recent prints, print jobs and photos.</li>
        <li>Kept for up to 90 days, then deleted: security records (sign-in events with IP address), to prevent fraud and abuse.</li>
        <li>Kept as the law requires: payment and invoice records for paid plans.</li>
        <li>Not touched: anything saved on your phone or in your browser. Remove it there (uninstall the app, or clear the site&apos;s data in your browser).</li>
      </ul>
      <p>If you only want to stop syncing, choose &quot;Use this phone only&quot; instead: you are signed out and your data stays on the phone.</p>
    </LegalPage>
  );
}
