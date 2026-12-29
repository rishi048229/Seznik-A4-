import { ArrowRight, Mail, MessageCircle, Printer, ShoppingBag, type LucideIcon } from '~/components/icons/glyph';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router';

import { EASE, Reveal, SectionHead, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import { whatsappUrl } from '~/site';
import { SUPPORT_EMAIL } from '~/site';
import { PairingArt } from '~/pages/site/parts/Art';
import { CtaBand, PageHero } from '~/pages/site/parts/PageBits';

import './site-pages.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

const HELP_TEXT = 'Hi Seznik, I need help with my printer.';
/** Without a support email, longer questions go over WhatsApp as a ready-made message (the details we ask for). */
const DETAIL_TEXT = 'Hi Seznik, I have a question.\n\nPrinter model:\nPhone or computer and browser:\nWhat I was printing:\nWhat happened:';

const STEPS: { title: string; body: ReactNode }[] = [
  { title: 'Charge and switch on', body: 'Charge the printer, then turn it on. Keep it close to your phone or computer.' },
  { title: 'Turn on Bluetooth', body: 'On your phone, turn on Bluetooth. If the app asks for permission to find nearby devices, allow it.' },
  {
    title: 'Connect from the app or the browser',
    body: (
      <>
        Open the A4 Print app, or the <Link to="/printer" className="site-link">Printer page</Link> in Chrome or Edge, and pick your printer from the list.
      </>
    ),
  },
  { title: 'Load paper the right way up', body: 'Only one side of thermal paper is coated. If a page comes out blank, turn the paper over.' },
  { title: 'Print looks light?', body: 'Raise the density (darkness) in the print settings and print again.' },
  { title: 'Page cut off or too small?', body: 'In the print dialog, set paper size to A4 and scale to 100% (or “Actual size”).' },
  { title: 'Still stuck?', body: 'Message us on WhatsApp with a photo of the problem. We will help you sort it out.' },
];

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: 'How do I pair and connect my printer?',
    a: 'Charge the printer and switch it on. Turn on Bluetooth on your phone. Then open the A4 Print app, or the Printer page of this website in Chrome or Edge, and pick your printer from the list.',
  },
  {
    q: 'Which browsers can connect to the printer directly?',
    a: (
      <>
        Chrome and Edge, on Android phones and on computers. Safari and browsers on iPhone or iPad cannot connect to the printer directly. There you can still print
        through the print dialog, or save the page as a PDF and print it from a phone with the app. <Link to="/printer" className="site-link">Try connecting</Link>
      </>
    ),
  },
  {
    q: 'What paper does it use?',
    a: (
      <>
        Thermal paper only. No ink, toner or ribbon. The A4 printers take thermal A4 sheets and rolls.
        All of them are in the <Link to="/store" className="site-link">shop</Link>.
      </>
    ),
  },
  {
    q: 'Will the print fade?',
    a: 'Thermal print can fade with heat and strong sunlight. Keep printed pages in a file or drawer, away from heat and sun. For bills and agreements you want to keep for years, make a photocopy.',
  },
  {
    q: 'My print looks light. What do I do?',
    a: 'Raise the print density (darkness) in the print settings and print again. Also check that the battery is charged and that you are using thermal paper, coated side facing the print head.',
  },
  {
    q: 'The page is cut off or shrunk.',
    a: 'In the print dialog, set the paper size to A4 and the scale to 100% (some browsers call it “Actual size”). “Fit to page” can shrink the page or cut the edges.',
  },
  {
    q: 'Do I need the phone app, or is the website enough?',
    a: (
      <>
        The website has all the Studio tools and works on a phone or a computer. The phone app adds things that need a camera or a finger: scanning papers, drawn
        signatures, photo-to-outline colouring and tattoo stencils. <Link to="/features" className="site-link">Compare them</Link>
      </>
    ),
  },
  {
    q: 'How do I order paper or a printer?',
    a: (
      <>
        Open the <Link to="/store" className="site-link">shop</Link>, pick what you need and tap Buy on Amazon. You pay on Amazon, and Amazon delivers it and handles
        returns.
      </>
    ),
  },
  {
    q: 'Are my documents uploaded anywhere?',
    a: 'On the free plan, no. The Studio makes your documents right in your browser, and your details and recent prints are saved in that browser only. With Plus, your saved work is stored in your account so it shows on your other devices.',
  },
  {
    q: 'Do I need an account?',
    a: 'Yes, a free one, on the phone app and in the Studio. Sign in once and it keeps working, also without internet. The same account works on both.',
  },
  {
    q: 'Why don’t I see my phone’s work on the website?',
    a: 'On the free plan each device shows only the work made on it. Plus keeps your phone and your browsers in sync; what you already made is uploaded when it starts.',
  },
];

function Steps() {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <ol ref={ref} className="sp-steps">
      <span className="sp-steps-rail" aria-hidden>
        <motion.span className="sp-steps-fill" style={{ scaleY: reduce ? 1 : fill }} />
      </span>
      {STEPS.map((step, i) => (
        <motion.li
          key={step.title}
          className="sp-step"
          initial={reduce ? false : { opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.55, ease: EASE }}>
          <motion.span
            className="sp-step-num"
            initial={reduce ? false : { scale: 0.4 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.1 }}>
            {i + 1}
          </motion.span>
          <div className="sp-step-text">
            <h3>{step.title}</h3>
            <p className="muted">{step.body}</p>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

type Contact = { icon: LucideIcon; tone: string; title: string; body: string; label: string; href: string; external: boolean };

export function Support() {
  const contacts: Contact[] = [
    {
      icon: MessageCircle,
      tone: 'mint',
      title: 'Chat on WhatsApp',
      body: 'The quickest way to reach us. Send a photo of the problem if you can.',
      label: 'Open WhatsApp',
      href: whatsappUrl(HELP_TEXT),
      external: true,
    },
    ...(SUPPORT_EMAIL
      ? [
          {
            icon: Mail,
            tone: 'sky',
            title: 'Email us',
            body: 'For longer questions, or anything you want in writing.',
            label: SUPPORT_EMAIL,
            href: `mailto:${SUPPORT_EMAIL}`,
            external: true,
          },
        ]
      : [
          {
            icon: Mail,
            tone: 'sky',
            title: 'Write to us',
            body: 'For longer questions: a ready-made message asks for your printer model and what happened.',
            label: 'Write a message',
            href: whatsappUrl(DETAIL_TEXT),
            external: true,
          },
        ]),
    {
      icon: Printer,
      tone: 'peach',
      title: 'Connect a printer',
      body: 'Set up your printer from Chrome or Edge, step by step.',
      label: 'Printer setup',
      href: '/printer',
      external: false,
    },
    {
      icon: ShoppingBag,
      tone: 'sun',
      title: 'Need paper?',
      body: 'A4 sheets and rolls, delivered by Amazon.',
      label: 'Visit the shop',
      href: '/store',
      external: false,
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Support"
        title="Help when you need it"
        accent={['Help']}
        lead="Quick fixes, plain answers, and a chat with us on WhatsApp when you need one.">
        <Reveal delay={0.35} y={20} className="sp-hero-art">
          <PairingArt device="phone" />
        </Reveal>
      </PageHero>

      <section className="band">
        <div className="container sp-steps-wrap">
          <SectionHead eyebrow="Troubleshooting" title="Fix it in a few steps" accent={['few']} lead="Go down the list, one step at a time." />
          <Steps />
        </div>
      </section>

      <section className="band band-alt">
        <div className="container sp-faq-wrap">
          <SectionHead eyebrow="FAQ" title="Questions people ask" accent={['ask']} />
          <Stagger className="faq" gap={0.05}>
            {FAQ.map((item) => (
              <StaggerItem key={item.q}>
                <details>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="band" id="contact">
        <div className="container">
          <SectionHead eyebrow="Contact" title="Talk to us" accent={['us']} lead="Tell us your printer model and what you were printing. It helps us help you faster." />
          <Stagger className={`sp-contacts ${contacts.length === 4 ? 'grid-4' : 'grid-3'}`} gap={0.1}>
            {contacts.map((contact) => {
              const Icon = contact.icon;
              const inner = (
                <>
                  <StoryBox start className={`icon-badge tone-${contact.tone}`}>
                    <Icon size={24} />
                  </StoryBox>
                  <h3 className="h-card">{contact.title}</h3>
                  <p className="muted">{contact.body}</p>
                  <span className="site-link sp-contact-go">
                    {contact.label} <ArrowRight size={16} aria-hidden />
                  </span>
                </>
              );
              return (
                <StaggerItem key={contact.title} className="sp-contact-wrap">
                  <TiltCard className="panel sp-contact">
                    {contact.external ? (
                      <a href={contact.href} target="_blank" rel="noopener noreferrer" className="sp-contact-link">
                        {inner}
                      </a>
                    ) : (
                      <Link to={contact.href} className="sp-contact-link">
                        {inner}
                      </Link>
                    )}
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      <CtaBand
        title="Still need a hand?"
        lead="Send us a message on WhatsApp and tell us what’s going on."
        primary={{ to: whatsappUrl(HELP_TEXT), label: 'Chat on WhatsApp', external: true }}
        secondary={{ to: '/studio', label: 'Open the Studio' }}
      />
    </>
  );
}
