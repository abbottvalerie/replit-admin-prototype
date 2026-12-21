import { useState, type FormEvent } from 'react';
import { useLocation } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/lib/store';
import { PLAN } from '@/lib/plan';
import { Fix8Logo, StandaloneBar } from '@/components/kit';

export default function WelcomePage() {
  const { data, mode, updateCoach } = useStore();
  const [, navigate] = useLocation();
  const [name, setName] = useState(data.coach.business);
  const [coachName, setCoachName] = useState(mode === 'fresh' ? '' : data.coach.name);
  const [prevMode, setPrevMode] = useState(mode);
  if (prevMode !== mode) {
    setPrevMode(mode);
    setName(data.coach.business);
    setCoachName(mode === 'fresh' ? '' : data.coach.name);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateCoach({ business: name.trim(), ...(coachName.trim() ? { name: coachName.trim() } : {}) });
    navigate('/');
  };

  return (
    <div className="grid min-h-[100dvh] bg-background lg:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between gap-2">
          <Fix8Logo size="md" />
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Coach sign-up · step 1 of 1</span>
        </div>
        <form onSubmit={submit} className="my-auto max-w-lg py-16 stagger">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-ink">Welcome, coach</div>
          <h1 className="mt-3 font-display text-6xl font-bold uppercase leading-[0.88] sm:text-7xl">
            Your gym.<br />Your name<br /><span className="relative inline-block">on the door.<span className="absolute -bottom-1 left-0 h-2 w-full bg-[#00B8A5]/45 dark:bg-[#04A7C2]/50 -z-10" /></span>
          </h1>
          <p className="mt-6 max-w-md text-muted-foreground">Athletes will see this on every invite, program and session they open. You can change it later in Profile.</p>

          <label className="mt-10 block">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Your name</span>
            <input value={coachName} onChange={(e) => setCoachName(e.target.value)} placeholder="Sam Rivera" data-testid="input-coach-name" className="mt-1 w-full border-b border-border bg-transparent py-2 text-lg outline-none transition-colors focus:border-[#04A7C2]" />
          </label>
          <label className="mt-6 block">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Business name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rivera Kettlebell Coaching" autoFocus data-testid="input-business-name" className="mt-1 w-full border-b-2 border-foreground/70 bg-transparent py-2 font-display text-3xl font-semibold uppercase outline-none placeholder:text-muted-foreground/40 focus:border-[#04A7C2]" />
          </label>
          <Button type="submit" size="lg" disabled={!name.trim()} className="mt-10 h-12 px-6 text-base group" data-testid="button-enter-workspace">
            Enter workspace <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
          <p className="mt-4 font-mono text-[11px] text-muted-foreground">{PLAN.trialDays} days free · {PLAN.includedAthletes} athletes included · no card</p>
        </form>
      </div>
      <div className="relative hidden overflow-hidden bg-[#01262C] lg:block">
        <img src={`${import.meta.env.BASE_URL}welcome-bell.jpg`} alt="Chalked hand on a kettlebell handle" className="h-full w-full object-cover opacity-75 mix-blend-luminosity" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#01262C] via-[#01262C]/40 to-[#02515E]/30" />
        <div className="absolute inset-x-0 bottom-0 p-10 pb-20 text-white">
          <div className="font-display text-5xl font-bold uppercase leading-none">100 reps.<br />5 minutes.</div>
          <p className="mt-2 max-w-sm text-sm text-[#5CE6D8]/90">Program the cadence. Log the callus. Watch the test get closer.</p>
        </div>
      </div>
      <StandaloneBar />
    </div>
  );
}
