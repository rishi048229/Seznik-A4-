import { ArrowRight, Mail, MessageCircle, Printer, ShoppingBag, type LucideIcon } from '~/components/icons/glyph';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useRef } from 'react';
import { Link } from 'react-router';

import { HELP_FAQ, helpMessage, HELP_STEPS, PRIORITY_NOTE, type HelpLink } from '@/lib/help';
import { isPaid } from '@/lib/plan';
import { EASE, Reveal, SectionHead, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import { useAccountUser } from '~/lib/sync/status';
import { whatsappUrl } from '~/site';
import { SUPPORT_EMAIL } from '~/site';
import { PairingArt } from '~/pages/site/parts/Art';
import { CtaBand, PageHero } from '~/pages/site/parts/PageBits';

import './site-pages.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

function More({ link }: { link?: HelpLink }) {
  return link ? (
    <Link to={link.web} className="site-link">
      {link.label}
    </Link>
  ) : null;
}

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
      {HELP_STEPS.map((step, i) => (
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
            <p className="muted">
              {step.body} <More link={step.link} />
            </p>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

type Contact = { icon: LucideIcon; tone: string; title: string; body: string; label: string; href: string; external: boolean };

export function Support() {
  const paid = isPaid(useAccountUser()?.plan);
  const contacts: Contact[] = [
    {
      icon: MessageCircle,
      tone: 'mint',
      title: 'Chat on WhatsApp',
      body: paid ? PRIORITY_NOTE : 'The quickest way to reach us. Send a photo of the problem if you can.',
      label: 'Open WhatsApp',
      href: whatsappUrl(helpMessage(paid)),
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
            href: `mailto:${SUPPORT_EMAIL}?body=${encodeURIComponent(helpMessage(paid))}`,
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
            href: whatsappUrl(helpMessage(paid)),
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
            {HELP_FAQ.map((item) => (
              <StaggerItem key={item.q}>
                <details>
                  <summary>{item.q}</summary>
                  <p>
                    {item.a} <More link={item.link} />
                  </p>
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
        primary={{ to: whatsappUrl(helpMessage(paid)), label: 'Chat on WhatsApp', external: true }}
        secondary={{ to: '/workspace', label: 'Open Workspace' }}
      />
    </>
  );
}
