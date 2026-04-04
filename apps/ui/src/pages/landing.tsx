import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Link2,
  Sparkles,
  WifiOff,
  UserRound,
  History,
  ArrowRight,
  CheckCircle2,
  Zap,
  BookOpen,
  Brain,
  Target,
  Star,
  FileText,
  Quote,
  GitBranch,
  FlaskConical,
  Code2,
  Workflow,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { guestLogin } from '@/services/auth/auth-api';
import { getOrCreateGuestId } from '@/services/auth/guest-id';
import { ApiError } from '@/services/api/api-client';
import { toast } from 'sonner';
import { trackEvent } from '@/lib/analytics';

export default function LandingPage() {
  useDocumentTitle();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [guestLoading, setGuestLoading] = useState(false);

  const handleGuestLogin = async () => {
    setGuestLoading(true);
    try {
      const guestId = getOrCreateGuestId();
      await guestLogin(guestId);
      trackEvent('guest_signup');
      navigate('/app');
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : t('login.failed');
      toast.error(message);
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold text-foreground">Article Quiz</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">{t('landing.signIn')}</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/register">{t('landing.cta')}</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-16 pt-20 sm:px-6 sm:pb-24 sm:pt-32">
        {/* Background gradient */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-[400px] w-[400px] translate-x-1/4 translate-y-1/4 rounded-full bg-primary/3 blur-3xl" />
        </div>

        <div className="mx-auto max-w-4xl text-center">
          <Badge variant="secondary" className="mb-6 px-4 py-1.5 text-sm">
            <Zap className="mr-1.5 h-3.5 w-3.5" />
            {t('landing.badge')}
          </Badge>

          <h1 className="text-5xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            {t('landing.headline')}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {t('landing.subheadline')}
          </p>

          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Button size="lg" className="h-12 px-8 text-base" asChild>
              <Link to="/register">
                {t('landing.cta')}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 px-8 text-base"
              onClick={handleGuestLogin}
              disabled={guestLoading}
            >
              <UserRound className="mr-2 h-4 w-4" />
              {t('landing.tryAsGuest')}
            </Button>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            {t('landing.noCredit')}
          </p>
        </div>

        {/* Hero device mockups */}
        <div className="mx-auto mt-16 max-w-5xl">
          <div className="relative flex items-end justify-center gap-6">
            {/* Desktop mockup */}
            <div className="relative w-full max-w-3xl">
              {/* Browser chrome */}
              <div className="rounded-t-xl border border-b-0 border-border bg-muted px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-red-400/60" />
                    <div className="h-3 w-3 rounded-full bg-yellow-400/60" />
                    <div className="h-3 w-3 rounded-full bg-green-400/60" />
                  </div>
                  <div className="ml-3 flex-1 rounded-md bg-background/80 px-3 py-1 text-xs text-muted-foreground">
                    article-quiz.orensayag.com
                  </div>
                </div>
              </div>
              {/* Screen */}
              <div className="overflow-hidden rounded-b-xl border border-border shadow-2xl shadow-primary/5">
                <img src="/landing/aq-hero.png" alt="Article Quiz — desktop view" className="w-full" />
              </div>
              <div className="pointer-events-none absolute -inset-px rounded-xl bg-gradient-to-t from-primary/10 via-transparent to-transparent" />
            </div>

            {/* Mobile mockup — overlapping bottom-right */}
            <div className="absolute -bottom-6 -right-2 z-10 w-[140px] sm:-right-4 sm:w-[180px] lg:w-[200px]">
              {/* Phone frame */}
              <div className="rounded-[20px] border-2 border-border bg-muted p-1.5 shadow-xl">
                {/* Notch */}
                <div className="mx-auto mb-1 h-1.5 w-12 rounded-full bg-border" />
                {/* Screen */}
                <div className="overflow-hidden rounded-[14px]">
                  <img src="/landing/aq-hero-mobile.png" alt="Article Quiz — mobile view" className="w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value props bar */}
      <section className="border-y border-border bg-muted/20 px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground sm:gap-10">
          <span className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            {t('landing.pill1')}
          </span>
          <span className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            {t('landing.pill2')}
          </span>
          <span className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            {t('landing.pill3')}
          </span>
        </div>
      </section>

      {/* Quiz previews */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.previewsTitle')}
          </h2>
          <p className="mt-3 text-center text-muted-foreground">
            {t('landing.previewsSubtitle')}
          </p>

          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <QuizPreviewCard
              title={t('landing.preview1Title')}
              source={t('landing.preview1Source')}
              questions={8}
              category={t('landing.preview1Category')}
              score={85}
            />
            <QuizPreviewCard
              title={t('landing.preview2Title')}
              source={t('landing.preview2Source')}
              questions={12}
              category={t('landing.preview2Category')}
              score={72}
            />
            <QuizPreviewCard
              title={t('landing.preview3Title')}
              source={t('landing.preview3Source')}
              questions={10}
              category={t('landing.preview3Category')}
              score={90}
            />
          </div>
        </div>
      </section>

      {/* Demo video placeholder */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.demoTitle')}
          </h2>
          <p className="mt-3 text-muted-foreground">
            {t('landing.demoSubtitle')}
          </p>

          <div className="mx-auto mt-10 max-w-3xl">
            <div className="overflow-hidden rounded-xl border border-border shadow-lg">
              <video
                className="w-full"
                controls
                preload="metadata"
                poster="/landing/aq-hero.png"
              >
                <source src="/landing/aq-video.mov" type="video/mp4" />
              </video>
            </div>
          </div>
        </div>
      </section>

      {/* How it works — big visual steps */}
      <section className="border-t border-border bg-muted/30 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.howTitle')}
          </h2>
          <p className="mt-3 text-center text-muted-foreground">
            {t('landing.howSubtitle')}
          </p>

          <div className="mt-16 space-y-20">
            <StepLarge
              number={1}
              icon={<Link2 className="h-7 w-7" />}
              title={t('landing.step1Title')}
              description={t('landing.step1Desc')}
              image="/landing/aq-1.png"
              align="left"
            />
            <StepLarge
              number={2}
              icon={<Brain className="h-7 w-7" />}
              title={t('landing.step2Title')}
              description={t('landing.step2Desc')}
              image="/landing/aq-2.png"
              align="right"
            />
            <StepLarge
              number={3}
              icon={<Target className="h-7 w-7" />}
              title={t('landing.step3Title')}
              description={t('landing.step3Desc')}
              image="/landing/aq-3.png"
              align="left"
            />
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.featuresTitle')}
          </h2>
          <p className="mt-3 text-center text-muted-foreground">
            {t('landing.featuresSubtitle')}
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Sparkles className="h-6 w-6" />}
              title={t('landing.feat1Title')}
              description={t('landing.feat1Desc')}
            />
            <FeatureCard
              icon={<WifiOff className="h-6 w-6" />}
              title={t('landing.feat2Title')}
              description={t('landing.feat2Desc')}
            />
            <FeatureCard
              icon={<UserRound className="h-6 w-6" />}
              title={t('landing.feat3Title')}
              description={t('landing.feat3Desc')}
            />
            <FeatureCard
              icon={<History className="h-6 w-6" />}
              title={t('landing.feat4Title')}
              description={t('landing.feat4Desc')}
            />
          </div>
        </div>
      </section>

      {/* Repo quiz section */}
      <section className="border-t border-border bg-muted/30 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-center gap-2 mb-6">
            <Badge variant="secondary" className="px-3 py-1 text-sm gap-1.5">
              <FlaskConical className="h-3.5 w-3.5" />
              {t('landing.repoExperimental')}
            </Badge>
          </div>
          <h2 className="text-center text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.repoTitle')}
          </h2>
          <p className="mt-3 text-center text-muted-foreground max-w-2xl mx-auto">
            {t('landing.repoSubtitle')}
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <GitBranch className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground">{t('landing.repoFeat1Title')}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('landing.repoFeat1Desc')}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Workflow className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground">{t('landing.repoFeat2Title')}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('landing.repoFeat2Desc')}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Code2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground">{t('landing.repoFeat3Title')}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('landing.repoFeat3Desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonial / use case placeholder */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.useCaseTitle')}
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <UseCaseCard
              icon={<BookOpen className="h-5 w-5" />}
              title={t('landing.useCase1Title')}
              description={t('landing.useCase1Desc')}
            />
            <UseCaseCard
              icon={<Brain className="h-5 w-5" />}
              title={t('landing.useCase2Title')}
              description={t('landing.useCase2Desc')}
            />
            <UseCaseCard
              icon={<Target className="h-5 w-5" />}
              title={t('landing.useCase3Title')}
              description={t('landing.useCase3Desc')}
            />
          </div>
        </div>
      </section>

      {/* Testimonials / social proof */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.testimonialsTitle')}
          </h2>
          <p className="mt-3 text-center text-muted-foreground">
            {t('landing.testimonialsSubtitle')}
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            <TestimonialCard
              quote={t('landing.testimonial1Quote')}
              name={t('landing.testimonial1Name')}
              role={t('landing.testimonial1Role')}
              rating={5}
            />
            <TestimonialCard
              quote={t('landing.testimonial2Quote')}
              name={t('landing.testimonial2Name')}
              role={t('landing.testimonial2Role')}
              rating={5}
            />
            <TestimonialCard
              quote={t('landing.testimonial3Quote')}
              name={t('landing.testimonial3Name')}
              role={t('landing.testimonial3Role')}
              rating={4}
            />
          </div>
        </div>
      </section>

      {/* Bottom CTA — big and bold */}
      <section className="relative overflow-hidden px-4 py-24 sm:px-6">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl" />
        </div>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
            {t('landing.bottomCta')}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t('landing.bottomCtaSub')}
          </p>
          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Button size="lg" className="h-12 px-8 text-base" asChild>
              <Link to="/register">
                {t('landing.cta')}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 px-8 text-base"
              onClick={handleGuestLogin}
              disabled={guestLoading}
            >
              <UserRound className="mr-2 h-4 w-4" />
              {t('landing.tryAsGuest')}
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              {t('landing.check1')}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              {t('landing.check2')}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              {t('landing.check3')}
            </span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BookOpen className="h-4 w-4" />
            <span>Article Quiz</span>
          </div>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <Link to="/login" className="hover:text-foreground transition-colors">{t('landing.signIn')}</Link>
            <Link to="/register" className="hover:text-foreground transition-colors">{t('landing.cta')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function StepLarge({
  number,
  icon,
  title,
  description,
  image,
  align,
}: {
  number: number;
  icon: React.ReactNode;
  title: string;
  description: string;
  image: string;
  align: 'left' | 'right';
}) {
  return (
    <div className={`flex flex-col items-center gap-8 sm:flex-row ${align === 'right' ? 'sm:flex-row-reverse' : ''}`}>
      <div className="w-full shrink-0 sm:w-1/2">
        <div className="overflow-hidden rounded-xl border border-border shadow-lg">
          <img src={image} alt={title} className="w-full" />
        </div>
      </div>

      {/* Text */}
      <div className={`flex-1 ${align === 'right' ? 'sm:text-right' : ''}`}>
        <div className={`inline-flex items-center gap-3 ${align === 'right' ? 'sm:flex-row-reverse' : ''}`}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {number}
          </span>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            {icon}
          </div>
        </div>
        <h3 className="mt-4 text-xl font-semibold text-foreground">{title}</h3>
        <p className="mt-2 text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/30 hover:bg-accent/30">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
        {icon}
      </div>
      <h3 className="mt-4 font-semibold text-foreground">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

function UseCaseCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 text-left">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="mt-3 font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function QuizPreviewCard({
  title,
  source,
  questions,
  category,
  score,
}: {
  title: string;
  source: string;
  questions: number;
  category: string;
  score: number;
}) {
  return (
    <Card className="group cursor-pointer transition-colors hover:border-primary/30">
      <CardContent className="pt-5">
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">
            {category}
          </Badge>
          <span className="font-mono text-xs text-muted-foreground">
            {questions} Q
          </span>
        </div>
        <h3 className="mt-3 text-sm font-semibold leading-snug text-foreground">
          {title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <FileText className="h-3 w-3" />
          {source}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${score}%` }}
            />
          </div>
          <span className="font-mono text-xs font-medium text-primary">{score}%</span>
        </div>
      </CardContent>
    </Card>
  );
}

function TestimonialCard({
  quote,
  name,
  role,
  rating,
}: {
  quote: string;
  name: string;
  role: string;
  rating: number;
}) {
  return (
    <Card className="border-border/50">
      <CardContent className="pt-6">
        <div className="mb-3 flex gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-4 w-4 ${
                i < rating
                  ? 'fill-primary text-primary'
                  : 'fill-muted text-muted'
              }`}
            />
          ))}
        </div>
        <div className="relative">
          <Quote className="absolute -left-1 -top-1 h-6 w-6 text-primary/10" />
          <p className="pl-4 text-sm leading-relaxed text-muted-foreground">
            {quote}
          </p>
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">{name}</p>
          <p className="text-xs text-muted-foreground">{role}</p>
        </div>
      </CardContent>
    </Card>
  );
}
