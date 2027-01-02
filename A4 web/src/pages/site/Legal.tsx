/*
 * The legal pages: privacy, terms and conditions, user policy, refunds and cancellation, account deletion, contact.
 * They describe what the app and website actually do. They are NOT legal advice: have them reviewed (India's DPDP
 * Act 2023, consumer law, Google Play's policies). The business details come from src/legal-details.ts. The phone
 * app links here (src/lib/sync/config.ts LEGAL_PAGES), and Google Play needs /privacy and /delete-account.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { PageHero } from '~/pages/site/parts/PageBits';
import { APP_NAME, LEGAL_DETAILS } from '~/legal-details';
import { STORE_WHATSAPP, SUPPORT_EMAIL } from '~/site';

import './legal.css';

/** A business detail, or a marker nobody can miss while it is not filled in. */
function Detail({ value, what }: { value: string | null; what: string }) {
  return value ? <>{value}</> : <mark className="legal-missing">[{what}: to be added]</mark>;
}

const Company = () => <Detail value={LEGAL_DETAILS.company} what="company name" />;
const Address = () => <Detail value={LEGAL_DETAILS.address} what="registered address" />;
const Officer = () => <Detail value={LEGAL_DETAILS.grievanceOfficer} what="name of the grievance officer" />;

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
        <Detail value={null} what="support email" />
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
          <p className="legal-updated">Last updated: <Detail value={LEGAL_DETAILS.updated} what="date" /></p>
          {children}
          <nav className="legal-links" aria-label="Legal pages">
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms and conditions</Link>
            <Link to="/user-policy">User policy</Link>
            <Link to="/refunds">Refunds and cancellation</Link>
            <Link to="/delete-account">Delete your account</Link>
            <Link to="/contact">Contact us</Link>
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
        <li>The {APP_NAME} app and the Workspace need a Seznik account. This website&apos;s other pages do not.</li>
        <li>On Starter, what you make stays on the phone or in the browser you made it on, and we never see it.</li>
        <li>On a paid plan, your saved work is stored in your account so it appears on your other devices.</li>
        <li>We do not sell your data and we do not show ads.</li>
        <li>You can download everything or delete your account at any time, from the app or the website.</li>
      </ul>

      <h2>Who we are</h2>
      <p>
        This policy covers the {APP_NAME} app, the website and the Workspace, run by <Company />, <Address />. Questions: <Contact />.
      </p>

      <h2>What stays on your device</h2>
      <p>
        Bills, shop details, designs, form entries, recent prints and settings are saved on your device. On Starter they are
        saved there only. If different people sign in on the same browser, each one sees only their own work there. Printing happens directly between your
        device and your printer over Bluetooth (or USB on a computer). Reading text from photos (the Extract tool) runs on your device: on Android
        through Google&apos;s on-device text recognition, and in the browser through an engine that is downloaded once from a public content network
        (jsDelivr) and then runs locally. Your images are not uploaded to us for this. The PDF tools work the same way: your files are opened and
        changed on your device. Google&apos;s text recognition may send Google technical data about how it runs (device type, speed, errors), never
        your pictures or their words.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> your email address and/or mobile number, an optional name, and a password (stored only as a one-way hash). If you use Google sign-in we receive your Google account id, email and name.</li>
        <li><b>Signing in on Android:</b> your phone can offer its own numbers and email accounts, and we receive only the one you choose. If you tap &quot;Allow&quot;, the app reads the one SMS that carries your sign-in code, only to fill the code in. It cannot read your other messages, and the message is not kept.</li>
        <li><b>Your synced content (paid plans only):</b> saved documents, designs, settings, recent prints and photos, and print jobs you send to your own devices.</li>
        <li><b>Daily counts:</b> how many conversions and PDF saves the account made today, not the files.</li>
        <li><b>Devices:</b> the devices signed in to your account (type, a name you can see in the app, app version, last time seen), so you can see and sign them out.</li>
        <li><b>Plan and payment records:</b> which plan you have, when it started and ends, and the payment reference from Google Play or Razorpay. We never see or store your card, UPI or bank details.</li>
        <li><b>Security records:</b> sign-in and security events with time and IP address, kept to protect your account and stop abuse.</li>
      </ul>
      <h2>What the app asks permission for</h2>
      <ul>
        <li><b>Nearby devices / Bluetooth:</b> to find your printer and print. It is never used to work out where you are.</li>
        <li><b>Location (Android 11 and older only):</b> older Android versions need it to search for any Bluetooth device. We do not read or store your location.</li>
        <li><b>Camera and photos:</b> only when you take or choose a picture to print or scan.</li>
      </ul>
      <p>We do not collect your contacts, location, or anything on your device that you did not save in the app.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To sign you in, keep your data in step across your devices, and send print jobs to your own printer.</li>
        <li>To send one-time codes, password resets and alerts about new sign-ins.</li>
        <li>To keep the service secure, fix problems and enforce plan limits.</li>
      </ul>

      <h2>AI apps you connect</h2>
      <p>
        With a paid plan you can connect an AI app you already use to your Seznik account (over MCP). Nothing is connected unless you approve it on
        a Seznik page, where you choose what the app may do: read your documents, make documents, or send them to print. The connected app then
        receives the documents it asks for, and its own provider&apos;s privacy policy applies to them. We keep the list of connected apps and a log of
        what each one did, so you can check it and remove access at any time in Account.
      </p>

      <h2>Who processes it for us</h2>
      <p>We use a small number of service providers, only to run the service:</p>
      <ul>
        <li>DigitalOcean: our server in Bengaluru, India, and storage for photos in Singapore.</li>
        <li>Neon: the database that stores accounts and synced data, in Singapore.</li>
        <li>Vercel: delivers this website. Like any web host it sees the IP address of each visit.</li>
        <li>Google Play and Razorpay: take the payment when you buy a paid plan.</li>
        <li>Resend: sends sign-in codes and account emails.</li>
        <li>MSG91: sends SMS codes, when you create an account with a mobile number or sign in with one.</li>
        <li>Google: only if you choose &quot;Continue with Google&quot;.</li>
      </ul>
      <p>
        Some of these companies work outside India, so your data may be processed there, as Indian law allows. Data travels encrypted (HTTPS). We
        give data to anyone else only when the law requires it.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Synced data stays until you delete it or delete your account.</li>
        <li>Items you delete are removed from the cloud after a short period that lets your other devices catch up.</li>
        <li>When you delete your account, your account and synced data are erased, normally within 7 days. Security records are kept for up to 90 days.</li>
      </ul>

      <h2>Your choices and rights</h2>
      <ul>
        <li>Download all your synced data: Account &gt; Export my data (app) or Account &gt; Download my data (website).</li>
        <li>Correct your details, sign out this or any other device, and remove connected AI apps at any time.</li>
        <li>Withdraw your consent at any time by deleting your account or removing a permission in your phone&apos;s settings.</li>
        <li>Delete your account: see <Link to="/delete-account">Delete your account</Link>.</li>
        <li>Grievances: <Officer />, <Contact />. We confirm a complaint within 48 hours and aim to settle it within one month. If you are not satisfied, you can complain to the Data Protection Board of India once it accepts complaints.</li>
      </ul>

      <h2>Children</h2>
      <p>Kids and Study sheets are made for parents and teachers to print. Accounts are for people aged 18 or over. A child may use the app only through a parent&apos;s or guardian&apos;s account and with their consent. We do not track children or show them ads. If you think a child opened an account, tell us and we will delete it.</p>

      <h2>Changes</h2>
      <p>If we change this policy we will update the date above, and tell signed-in users in the app for significant changes.</p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage eyebrow="Terms" title="Terms and conditions" lead={`The rules for using the ${APP_NAME} app, the Workspace, your account and paid plans.`}>
      <h2>1. Agreement</h2>
      <p>
        By making an account or using the {APP_NAME} app, this website or the Workspace, you agree to these terms, the <Link to="/user-policy">User policy</Link>{' '}
        and the <Link to="/privacy">Privacy policy</Link>. The agreement is between you and <Company />, <Address />.
      </p>

      <h2>2. Who can use it</h2>
      <p>You must be 18 or over. A child may use it only through a parent&apos;s, guardian&apos;s or teacher&apos;s account and under their care.</p>

      <h2>3. The service</h2>
      <ul>
        <li>The app and the Workspace help you make, edit and print documents on supported thermal printers. Using them needs a free account.</li>
        <li>On Starter your work is kept on your device only, and it is not on your other devices. Keep your own copies of anything important.</li>
        <li>Cloud sync, printing from anywhere, connecting an AI app, Professional designs and higher daily limits need a paid plan.</li>
        <li>We may add, change or remove features. If we plan to remove a paid feature, we will tell you in good time.</li>
      </ul>

      <h2>4. Your account</h2>
      <ul>
        <li>Give correct details, and keep your password and sign-in codes private. You are responsible for what happens under your account.</li>
        <li>Tell us quickly if you think someone else is using it, and use &quot;Sign out everywhere&quot;.</li>
      </ul>

      <h2>5. Paid plans</h2>
      <ul>
        <li>Professional is available monthly or yearly. The price, 18% GST, the full amount and what you get are shown before you pay.</li>
        <li>In the Android app, payment is taken by Google Play. On this website it is taken by Razorpay.</li>
        <li>Professional renews by itself (autopay) for the same period until you stop it. On this website you approve autopay once, with UPI, a card or your bank, and you can stop it any time on the Plans page of your account. If you bought it in the Android app, you stop it in Google Play.</li>
        <li>If a renewal payment fails, it is tried again and your plan stays on for 3 more days. After that you go back to Starter.</li>
        <li>Professional has fair limits: 500 files a day for each converter, 500 edited PDF saves a day, 3,000 far prints a calendar month and 300 MB of cloud storage.</li>
        <li>If we change a price, we tell you first. The new price applies only from your next payment or renewal.</li>
        <li>When a paid plan ends you go back to Starter. What you saved can still be downloaded and exported.</li>
        <li>Payments are final and not refunded. No further payment is taken after you stop autopay. See <Link to="/refunds">Refunds and cancellation</Link>.</li>
      </ul>

      <h2>6. Your content</h2>
      <ul>
        <li>What you create and upload stays yours. You let us store, copy and show it only to run the service for you, for example to sync it to your devices.</li>
        <li>You must have the right to use and print what you put in, including photos, logos and other people&apos;s documents.</li>
      </ul>

      <h2>7. Templates and advice</h2>
      <p>
        Bills, agreements, affidavits, letters, calculators and other templates are general formats. They are not legal, tax, medical or financial
        advice. Check every document before you sign, print or rely on it, and ask a professional where needed.
      </p>

      <h2>8. AI apps you connect</h2>
      <p>An AI app you connect acts for you, within what you allowed. It can make mistakes. Check what it makes before you print or rely on it.</p>

      <h2>9. Printers and paper</h2>
      <p>
        Printers and paper are sold separately, with the warranty and return terms given by the seller when you buy. Thermal prints fade with heat,
        light and time, so do not use them as the only copy of an important record.
      </p>

      <h2>10. Our rights</h2>
      <p>The app, website, designs, templates and brand belong to us or our licensors. You may use the templates to make and print your own documents, but not resell them as templates or copy the app.</p>

      <h2>11. Liability</h2>
      <p>
        We work to keep the service running and correct, but it is provided as it is, and we cannot promise it will never stop or have an error. As
        far as the law allows, we are not liable for indirect losses or for losses from documents you print or rely on, and our total liability is
        limited to what you paid us in the 12 months before the claim. Nothing here limits the rights you have under Indian consumer law.
      </p>

      <h2>12. Ending</h2>
      <p>
        You can stop at any time and <Link to="/delete-account">delete your account</Link>. We may limit or close an account that breaks these terms or
        the User policy. Unless it is urgent or the law stops us, we warn you first and give you time to download your data.
      </p>

      <h2>13. Changes, law and contact</h2>
      <p>
        If we change these terms we update the date above, and tell signed-in users about important changes. These terms follow the laws of India, and
        the courts at <Detail value={LEGAL_DETAILS.city} what="city" /> have jurisdiction, unless consumer law gives you another choice. Questions: <Contact />.
      </p>
    </LegalPage>
  );
}

export function UserPolicy() {
  return (
    <LegalPage eyebrow="User policy" title="User policy" lead="What is fine, and what is not allowed, when you use the app, the Workspace and our templates.">
      <h2>Use it for</h2>
      <p>Your own documents, office and court work, school and kids&apos; sheets, shop bills, photos and designs that you have the right to print.</p>

      <h2>Do not use it to</h2>
      <ul>
        <li>Make fake or altered documents to deceive anyone: identity cards, certificates, stamp papers, court or government orders, bank papers, bills or currency.</li>
        <li>Edit a PDF or sign a document in someone else&apos;s name without their permission.</li>
        <li>Print or store another person&apos;s identity documents or private details without their consent.</li>
        <li>Make anything unlawful, threatening, hateful, or that harasses someone, or any sexual content involving children. We report the last to the authorities.</li>
        <li>Copy books, artwork, logos or other work you have no right to copy.</li>
        <li>Break, overload or get around the security, plan limits or licence checks of the service, or open other people&apos;s data.</li>
        <li>Share one account between unrelated people, or sell access to it.</li>
      </ul>

      <h2>Editing PDFs</h2>
      <p>
        The PDF tools are for documents that are yours, or that you are allowed to change. Changing a signed, certified or official document can be an
        offence. White-out only covers words; to remove private details for good, use Redact.
      </p>

      <h2>What we do about misuse</h2>
      <p>
        We cannot see work kept only on your device. If we learn about misuse, we may remove synced content, limit or close the account, and help the
        authorities where the law requires it.
      </p>

      <h2>Report a problem</h2>
      <p>
        Tell our grievance officer, <Officer />: <Contact />. Say what happened and where. We confirm within 48 hours and act as fast as we can.
      </p>
    </LegalPage>
  );
}

export function Refunds() {
  return (
    <LegalPage eyebrow="Paid plans" title="Refunds and cancellation" lead="Please take a moment to read this before you buy a paid plan.">
      <h2>Try it first</h2>
      <p>
        Starter is free and has no time limit, so you can use the app and be sure it suits you before you pay. Professional can be taken monthly or yearly. If you
        are not sure, a month is a gentle way to begin.
      </p>

      <h2>Our refund policy</h2>
      <p>
        Professional opens fully as soon as you pay, so payments are final and we do not offer refunds, for monthly or yearly plans or for time left
        unused. We say this openly here so that you can choose with a clear mind.
      </p>

      <h2>You can cancel at any time</h2>
      <p>You decide about every next payment. Your plan stays with you until the end of the month or year you paid for, and then you move to Starter. Your work remains yours, and you can still download it.</p>
      <ul>
        <li><b>Bought in the Android app:</b> open Google Play &gt; your profile &gt; Payments and subscriptions &gt; Subscriptions, choose the app and tap Cancel. Removing the app from your phone does not cancel the plan.</li>
        <li><b>Bought on this website:</b> sign in, open Account &gt; Plans and choose Stop autopay. You can also stop it in your UPI app or bank. No more money is taken after that.</li>
      </ul>

      <h2>If something goes wrong with a payment</h2>
      <p>
        If you were charged twice by mistake, or you paid and Professional did not turn on, please write to us. We will look into it and put it right.
      </p>
      <p>Payments made in the Android app are handled by Google, and Google Play&apos;s own rules apply to them. Nothing here takes away the rights you have by law.</p>

      <h2>Delivery</h2>
      <p>Professional is digital. It turns on in your account once the payment is confirmed, normally within a few minutes, and nothing is shipped.</p>

      <h2>Printers and paper</h2>
      <p>Printers and paper follow the delivery, return and warranty terms the seller gives with your order.</p>
    </LegalPage>
  );
}

export function ContactUs() {
  return (
    <LegalPage eyebrow="Contact" title="Contact us" lead="Real people answer. Tell us which phone and printer you have, and we can help faster.">
      <h2>Support</h2>
      <p>
        <Contact />
        <br />
        Phone: <Detail value={LEGAL_DETAILS.phone} what="support phone" />
      </p>
      <p>
        Common questions are answered on the <Link to="/support">Support page</Link>.
      </p>

      <h2>Company</h2>
      <p>
        <Company />
        <br />
        <Address />
      </p>

      <h2>Complaints</h2>
      <p>
        Grievance officer: <Officer />. Use the contact details above and write &quot;Complaint&quot; in the subject. We confirm within 48 hours and aim to
        settle it within one month.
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
          <b>In the {APP_NAME} app:</b> Me &gt; Account &gt; Delete my account, then confirm with your password or a one-time code.
        </li>
        <li>
          <b>On the website:</b> sign in, open <Link to="/account">Account</Link>, choose Delete my account and confirm with your password or a one-time code.
        </li>
      </ol>
      <p>Before deleting, you can download a copy: &quot;Export my data&quot; in the app, &quot;Download my data&quot; on the website.</p>

      <h2>Ask us to delete it</h2>
      <p>
        Cannot sign in? Contact us from the email address or mobile number on the account: <Contact />. Write &quot;Delete my account&quot;. We may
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
      <p>If you only want to leave this device, sign out instead: your account is kept, and what you made stays on the device for when you sign in again.</p>
    </LegalPage>
  );
}
