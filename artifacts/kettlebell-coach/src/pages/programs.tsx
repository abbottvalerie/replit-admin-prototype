import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Plus, ArrowRight, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useStore, athletesOnVersion, fullName } from '@/lib/store';
import { PageHeader, VersionPill, EmptyState, Avatar } from '@/components/kit';

export default function ProgramsPage() {
  const { data, createProgram } = useStore();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const create = () => {
    if (!name.trim()) return;
    const p = createProgram(name.trim(), desc.trim());
    setOpen(false);
    setName('');
    setDesc('');
    toast({ title: 'Draft created', description: `${p.name} v1 — start adding sessions.` });
    navigate(`/programs/${p.id}`);
  };

  return (
    <>
      <PageHeader eyebrow="Library" title="Programs" sub="Every program is versioned. Drafts are private; published versions can be assigned.">
        <Button onClick={() => setOpen(true)} data-testid="button-new-program"><Plus className="mr-1.5 h-4 w-4" /> New draft program</Button>
      </PageHeader>

      {data.programs.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="The rack is empty"
          body="Build your first program — weeks of sessions, each split into blocks, each block a list of exercises with sets, reps, bell weight, cadence and the rest."
          action={<Button onClick={() => setOpen(true)} data-testid="button-empty-new-program"><Plus className="mr-1.5 h-4 w-4" /> Create first program</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-card-border bg-card card-soft">
          <div className="hidden grid-cols-[minmax(0,1fr)_240px_180px_32px] gap-4 border-b border-border px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground md:grid">
            <span>Program</span><span>Versions</span><span>Athletes</span><span />
          </div>
          <ul className="divide-y divide-border stagger">
            {data.programs.map((p) => {
              const assigned = p.versions.flatMap((v) => athletesOnVersion(data, v.id));
              const weeks = Math.max(0, ...p.versions.map((v) => v.weeks.length));
              return (
                <li key={p.id}>
                  <Link href={`/programs/${p.id}`} data-testid={`link-program-${p.id}`} className="group grid gap-3 px-4 py-4 transition-colors hover:bg-muted/40 md:grid-cols-[minmax(0,1fr)_240px_180px_32px] md:items-center md:gap-4">
                    <div className="min-w-0">
                      <div className="font-display text-2xl font-bold uppercase leading-tight">{p.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{weeks} weeks · {p.description || 'No description'}</div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {[...p.versions].reverse().map((v) => <VersionPill key={v.id} status={v.status} number={v.number} />)}
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      {assigned.length ? (
                        <>
                          <div className="flex -space-x-2">
                            {assigned.slice(0, 3).map((a) => (
                              <Avatar key={a.id} first={a.firstName} last={a.lastName} size="sm" />
                            ))}
                          </div>
                          <span className="truncate text-sm font-medium" data-testid={`text-assigned-${p.id}`}>
                            {assigned.length === 1 ? fullName(assigned[0]) : `${assigned.length} athletes`}
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground" data-testid={`text-assigned-${p.id}`}>Nobody yet</span>
                      )}
                    </div>
                    <ArrowRight className="hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-teal-icon md:block" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-3xl uppercase">New draft program</DialogTitle>
            <DialogDescription>Starts as v1 draft with one empty week. Nobody sees it until you publish.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="pn">Name</Label>
              <Input id="pn" data-testid="input-program-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="8-week Double Bell Strength" autoFocus />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pd">Description</Label>
              <Textarea id="pd" data-testid="input-program-description" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Who it's for and what it builds." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={create} disabled={!name.trim()} data-testid="button-create-program">Create draft</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
