import { useParams, Link } from 'wouter';
import { ArrowLeft, MessageSquareText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useStore, fullName } from '@/lib/store';
import type { Effort } from '@/lib/types';
import { PageHeader, Avatar, EffortPill, EmptyState, fmtDate, AthletePill } from '@/components/kit';

const effortBar: Record<Effort, string> = { Easy: 'bg-[hsl(152_38%_30%)]', Moderate: 'bg-accent', Hard: 'bg-destructive' };
const effortH: Record<Effort, string> = { Easy: 'h-1/3', Moderate: 'h-2/3', Hard: 'h-full' };

export default function FeedbackPage() {
  const params = useParams<{ athleteId?: string }>();
  const { data } = useStore();
  const athletes = data.athletes.filter((a) => (params.athleteId ? a.id === params.athleteId : data.feedback.some((f) => f.athleteId === a.id) || a.status === 'active'));
  const focus = params.athleteId ? data.athletes.find((a) => a.id === params.athleteId) : null;

  return (
    <>
      <PageHeader eyebrow="Session log" title={focus ? `${focus.firstName}'s feedback` : 'Athlete feedback'} sub="Effort and notes, per athlete and week. Logged by athletes after each session.">
        {focus && (
          <Button asChild variant="outline" size="sm" data-testid="link-all-feedback">
            <Link href="/feedback"><ArrowLeft className="mr-1 h-4 w-4" /> All athletes</Link>
          </Button>
        )}
      </PageHeader>

      {!focus && athletes.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {athletes.map((a) => (
            <Link key={a.id} href={`/athletes/${a.id}/feedback`} data-testid={`link-athlete-feedback-${a.id}`} className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-sm hover:border-foreground transition-colors">
              <Avatar first={a.firstName} last={a.lastName} size="sm" /> {a.firstName}
              <span className="font-mono text-[10px] text-muted-foreground">{data.feedback.filter((f) => f.athleteId === a.id).length}</span>
            </Link>
          ))}
        </div>
      )}

      {data.feedback.length === 0 || (focus && !data.feedback.some((f) => f.athleteId === focus.id)) ? (
        <EmptyState
          icon={<MessageSquareText className="h-6 w-6" />}
          title={focus ? `Nothing from ${focus.firstName} yet` : 'No sessions logged'}
          body={focus ? 'Once they finish a session they rate it Easy, Moderate or Hard and leave a note. It lands here.' : 'When athletes complete sessions, their effort ratings and notes stack up here week by week — the honest record of how your programming lands.'}
          action={<Button asChild variant="outline"><Link href={data.athletes.length ? '/programs' : '/athletes'}>{data.athletes.length ? 'Go to programs' : 'Invite an athlete'}</Link></Button>}
        />
      ) : (
        <div className="space-y-8">
          {athletes.map((a) => {
            const fbs = data.feedback.filter((f) => f.athleteId === a.id);
            if (!fbs.length) return null;
            const weeks = [...new Set(fbs.map((f) => f.week))].sort((x, y) => y - x);
            const prog = data.programs.find((p) => p.id === fbs[0].programId);
            return (
              <section key={a.id} className="rise" data-testid={`section-feedback-${a.id}`}>
                <div className="mb-3 flex items-center gap-3">
                  <Avatar first={a.firstName} last={a.lastName} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-display text-2xl font-bold uppercase leading-none">
                      {fullName(a)} <AthletePill status={a.status} />
                    </div>
                    <div className="text-xs text-muted-foreground">{prog?.name} · {fbs.length} sessions logged</div>
                  </div>
                  <div className="hidden sm:flex h-10 items-end gap-[3px]" title="Effort trend">
                    {fbs.map((f) => (
                      <div key={f.id} className="flex h-full w-2 items-end"><div className={cn('w-full rounded-[1px]', effortBar[f.effort], effortH[f.effort])} /></div>
                    ))}
                  </div>
                </div>
                <div className="overflow-hidden rounded-md border border-card-border bg-card">
                  {weeks.map((w) => (
                    <div key={w} className="grid border-b border-border last:border-0 md:grid-cols-[88px_1fr]">
                      <div className="border-b border-border bg-muted/50 px-4 py-2 md:border-b-0 md:border-r">
                        <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Week</div>
                        <div className="font-display text-3xl font-bold leading-none">{String(w).padStart(2, '0')}</div>
                      </div>
                      <ul className="divide-y divide-border">
                        {fbs.filter((f) => f.week === w).sort((x, y) => x.session - y.session).map((f) => (
                          <li key={f.id} className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-start sm:gap-4" data-testid={`row-feedback-${f.id}`}>
                            <div className="flex items-center gap-2 sm:w-[220px] sm:shrink-0">
                              <EffortPill effort={f.effort} />
                              <span className="text-xs font-medium">S{f.session} · {f.sessionName}</span>
                            </div>
                            <p className="flex-1 text-sm leading-snug">{f.note}</p>
                            <span className="font-mono text-[11px] text-muted-foreground">{fmtDate(f.date)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
