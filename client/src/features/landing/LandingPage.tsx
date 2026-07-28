import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Bot,
  Code2,
  Github,
  Menu,
  MessageSquare,
  Shield,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { KineticTitle, MagneticButton, SignalField } from '@/components/motion/Atmosphere';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container, Section } from '@/components/ui/Container';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#why', label: 'Why' },
  { href: '#how', label: 'How' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

function Nav() {
  const [open, setOpen] = useState(false);
  const session = useAuthStore((s) => s.session);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg/90 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4 md:h-18">
        <Link to="/" className="font-display text-lg uppercase tracking-tight">
          Dev<span className="text-accent">Sync</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="font-mono text-[10px] uppercase tracking-[0.18em] text-text-muted transition-colors hover:text-accent"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {session ? (
            <Link to="/dashboard">
              <Button>Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link
                to="/auth/sign-in"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted hover:text-text"
              >
                Sign in
              </Link>
              <MagneticButton>
                <Link to="/auth/sign-up">
                  <Button>
                    Start free <ArrowRight className="size-4" />
                  </Button>
                </Link>
              </MagneticButton>
            </>
          )}
        </div>
        <button
          type="button"
          className="md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </Container>
      <div className={cn('border-t border-border bg-surface md:hidden', open ? 'block' : 'hidden')}>
        <Container className="flex flex-col gap-4 py-4">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="font-mono text-xs uppercase tracking-[0.16em] text-text-muted"
            >
              {l.label}
            </a>
          ))}
          <Link to="/auth/sign-up" onClick={() => setOpen(false)}>
            <Button className="w-full">Start free</Button>
          </Link>
        </Container>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden border-b border-border bg-void">
      <SignalField />
      <div className="pointer-events-none absolute inset-0 bg-grain opacity-[0.06]" />
      <Container className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-center py-20">
        <p className="mb-6 font-mono text-[10px] uppercase tracking-[0.22em] text-mint">
          Real-time collaborative IDE
        </p>
        <KineticTitle text="DevSync" className="text-[clamp(4rem,16vw,10rem)] text-text" />
        <p className="mt-4 max-w-2xl font-editorial text-[clamp(1.25rem,2.5vw,1.85rem)] leading-relaxed text-text-muted">
          Code together with live cursors, AI assistance, and secure execution — calm when idle,
          alive when you move.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <MagneticButton>
            <Link to="/auth/sign-up">
              <Button size="lg">
                Start syncing <ArrowRight className="size-4" />
              </Button>
            </Link>
          </MagneticButton>
          <a href="#features">
            <Button size="lg" variant="outline">
              Explore
            </Button>
          </a>
        </div>
      </Container>
    </section>
  );
}

const features = [
  {
    icon: Users,
    title: 'Live collaboration',
    body: 'CRDT-backed editing with cursors, selections, presence, and reconnect.',
  },
  {
    icon: Bot,
    title: 'AI pair programmer',
    body: 'Explain, fix, refactor, test, and document — streamed in real time.',
  },
  {
    icon: Code2,
    title: 'Monaco-powered IDE',
    body: 'Tabs, split panes, themes, find/replace, formatting, and shortcuts.',
  },
  {
    icon: Zap,
    title: 'Secure execution',
    body: 'Run JS, Python, C++, Java, and preview HTML/CSS without leaking secrets.',
  },
  {
    icon: MessageSquare,
    title: 'Chat & comments',
    body: 'Team chat with attachments plus line-level comments and mentions.',
  },
  {
    icon: Shield,
    title: 'Hardened by default',
    body: 'JWT auth, RBAC, rate limits, validation, and audit logs included.',
  },
];

function Features() {
  return (
    <Section id="features" label="01 — Features">
      <Container>
        <FadeIn>
          <h2 className="max-w-3xl font-display text-[clamp(2.4rem,6vw,4.5rem)] uppercase leading-[0.9] tracking-tight">
            Everything a team IDE needs
          </h2>
        </FadeIn>
        <Stagger className="mt-12 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <StaggerItem key={f.title} className="bg-bg p-6 transition-colors hover:bg-surface md:p-8">
              <f.icon className="mb-4 size-5 text-accent" />
              <h3 className="font-display text-xl uppercase tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{f.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </Section>
  );
}

function Why() {
  return (
    <Section id="why" label="02 — Why" className="border-y border-border bg-surface">
      <Container className="grid items-start gap-12 lg:grid-cols-2">
        <FadeIn>
          <h2 className="font-display text-[clamp(2.4rem,6vw,4rem)] uppercase leading-[0.9] tracking-tight">
            Built like a product, not a demo
          </h2>
          <p className="mt-6 max-w-md font-editorial text-xl leading-relaxed text-text-muted">
            Real Postgres, Socket.IO rooms, Supabase auth, and deployment-ready architecture.
          </p>
        </FadeIn>
        <Stagger className="grid gap-3">
          {[
            ['Latency-aware sync', 'Yjs CRDTs keep conflicts rare and recovery automatic.'],
            ['Role-based rooms', 'Owner, editor, and viewer permissions for every space.'],
            ['Version memory', 'Checkpoints with restore, compare, author, and timestamp.'],
          ].map(([t, b]) => (
            <StaggerItem key={t} className="border border-border bg-bg p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">{t}</p>
              <p className="mt-2 text-sm text-text-muted">{b}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </Section>
  );
}

function How() {
  const steps = [
    { n: '01', t: 'Create', d: 'Spin up a workspace with folders, files, and a shareable room code.' },
    { n: '02', t: 'Invite', d: 'Assign roles, open the room, and watch live cursors arrive.' },
    { n: '03', t: 'Ship', d: 'Ask DevSync AI to fix, test, or document — then run code safely.' },
  ];
  return (
    <Section id="how" label="03 — How">
      <Container>
        <FadeIn>
          <h2 className="font-display text-[clamp(2.4rem,6vw,4rem)] uppercase leading-[0.9] tracking-tight">
            Three steps
          </h2>
        </FadeIn>
        <Stagger className="mt-12 grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <StaggerItem key={s.n} className="border border-border p-6">
              <span className="font-mono text-accent">{s.n}</span>
              <h3 className="mt-4 font-display text-2xl uppercase tracking-tight">{s.t}</h3>
              <p className="mt-2 text-sm text-text-muted">{s.d}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </Section>
  );
}

function Testimonials() {
  const items = [
    {
      quote: 'DevSync feels focused — fast collaboration without visual noise.',
      name: 'Maya Chen',
      role: 'Staff Engineer',
    },
    {
      quote: 'The live cursors and AI panel replaced three tools we were juggling.',
      name: 'Jordan Blake',
      role: 'Engineering Manager',
    },
    {
      quote: 'Clean, deliberate, and actually production-shaped.',
      name: 'Sam Okonkwo',
      role: 'Frontend Architect',
    },
  ];
  return (
    <Section id="testimonials" label="04 — Voices" className="bg-surface">
      <Container>
        <FadeIn>
          <h2 className="font-display text-[clamp(2.4rem,6vw,4rem)] uppercase leading-[0.9] tracking-tight">
            Trusted by builders
          </h2>
        </FadeIn>
        <Stagger className="mt-12 grid gap-4 md:grid-cols-3">
          {items.map((t) => (
            <StaggerItem key={t.name} className="flex flex-col border border-border bg-bg p-6">
              <p className="flex-1 font-editorial text-lg leading-relaxed text-text-muted">
                “{t.quote}”
              </p>
              <div className="mt-6 border-t border-border pt-4">
                <p className="font-medium">{t.name}</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-muted">
                  {t.role}
                </p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </Section>
  );
}

function Pricing() {
  const plans = [
    {
      name: 'Starter',
      price: '$0',
      desc: 'For individuals exploring collaborative coding.',
      features: ['3 projects', '2 collaborators', 'AI explain & fix', 'Community support'],
      cta: 'Get started',
      highlight: false,
    },
    {
      name: 'Pro',
      price: '$24',
      desc: 'For teams shipping production software together.',
      features: [
        'Unlimited projects',
        'Live rooms & presence',
        'Full AI suite',
        'Code execution',
        'Priority support',
      ],
      cta: 'Start Pro',
      highlight: true,
    },
    {
      name: 'Team',
      price: '$79',
      desc: 'For orgs that need control, audit, and scale.',
      features: ['SSO-ready auth', 'Audit logs', 'Shared templates', 'Dedicated rooms', 'SLA'],
      cta: 'Contact sales',
      highlight: false,
    },
  ];
  return (
    <Section id="pricing" label="05 — Pricing">
      <Container>
        <FadeIn>
          <h2 className="font-display text-[clamp(2.4rem,6vw,4rem)] uppercase leading-[0.9] tracking-tight">
            Simple pricing
          </h2>
        </FadeIn>
        <Stagger className="mt-12 grid gap-4 lg:grid-cols-3">
          {plans.map((p) => (
            <StaggerItem
              key={p.name}
              className={cn(
                'flex flex-col border p-6',
                p.highlight ? 'border-accent bg-accent/5' : 'border-border bg-surface',
              )}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl uppercase tracking-tight">{p.name}</h3>
                {p.highlight ? <Badge tone="accent">Popular</Badge> : null}
              </div>
              <p className="mt-4 font-display text-4xl tracking-tight">
                {p.price}
                <span className="text-base font-normal text-text-muted">/mo</span>
              </p>
              <p className="mt-2 text-sm text-text-muted">{p.desc}</p>
              <ul className="mt-6 flex-1 space-y-2 text-sm text-text-muted">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-accent">–</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/auth/sign-up" className="mt-8 block">
                <Button className="w-full" variant={p.highlight ? 'primary' : 'outline'}>
                  {p.cta}
                </Button>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </Section>
  );
}

function FAQ() {
  const faqs = [
    {
      q: 'Is collaboration truly real-time?',
      a: 'Yes. DevSync uses Yjs CRDTs over Socket.IO with awareness for cursors, selections, and presence.',
    },
    {
      q: 'Where is my code executed?',
      a: 'Execution is proxied through the DevSync API to a sandboxed Piston runtime. Secrets never leave the server.',
    },
    {
      q: 'Which auth providers are supported?',
      a: 'Email/password plus Google and GitHub via Supabase Authentication, with session persistence.',
    },
    {
      q: 'Can I self-host?',
      a: 'The stack targets Vercel + Railway + Supabase, and every service is environment-driven.',
    },
  ];
  return (
    <Section id="faq" label="06 — FAQ" className="border-t border-border">
      <Container className="max-w-3xl">
        <FadeIn>
          <h2 className="font-display text-[clamp(2.4rem,6vw,4rem)] uppercase leading-[0.9] tracking-tight">
            FAQ
          </h2>
        </FadeIn>
        <div className="mt-10 divide-y divide-border border border-border">
          {faqs.map((f) => (
            <details key={f.q} className="group p-5 open:bg-surface">
              <summary className="cursor-pointer list-none font-display text-lg uppercase tracking-tight marker:content-none">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span className="text-accent transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 text-sm text-text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </Section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <Container className="flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-2xl uppercase tracking-tight">
            Dev<span className="text-accent">Sync</span>
          </p>
          <p className="mt-2 max-w-sm font-editorial text-lg text-text-muted">
            Ship code together — live, secure, and focused.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
          <a href="#features" className="hover:text-accent">
            Features
          </a>
          <a href="#pricing" className="hover:text-accent">
            Pricing
          </a>
          <Link to="/docs" className="hover:text-accent">
            Docs
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 hover:text-accent"
          >
            <Github className="size-3.5" /> GitHub
          </a>
        </div>
      </Container>
      <div className="border-t border-border py-4 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-text-muted">
        © {new Date().getFullYear()} DevSync
      </div>
    </footer>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Nav />
      <main>
        <Hero />
        <Features />
        <Why />
        <How />
        <Testimonials />
        <Pricing />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
