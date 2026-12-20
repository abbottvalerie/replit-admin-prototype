import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useStore } from '@/lib/store';
import type { Coach } from '@/lib/types';
import { PageHeader, Panel, BellMark } from '@/components/kit';

export default function ProfilePage() {
  const { data, mode, updateCoach } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useState<Coach>(data.coach);
  const [prevMode, setPrevMode] = useState(mode);
  if (prevMode !== mode) {
    setPrevMode(mode);
    setForm(data.coach);
  }
  const set = (k: keyof Coach) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const dirty = JSON.stringify(form) !== JSON.stringify(data.coach);
  const save = (e: FormEvent) => {
    e.preventDefault();
    updateCoach(form);
    toast({ title: 'Profile saved' });
  };

  const field = (k: keyof Coach, label: string, ph: string) => (
    <div className="space-y-1">
      <Label htmlFor={k} className="text-xs">{label}</Label>
      <Input id={k} value={form[k]} onChange={set(k)} placeholder={ph} data-testid={`input-${k}`} />
    </div>
  );

  return (
    <>
      <PageHeader eyebrow="Account" title="Profile" sub="What athletes see on invites and programs." />
      <form onSubmit={save} className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Panel title="Business">
            <div className="grid gap-4 sm:grid-cols-2">
              {field('business', 'Business name', 'Rivera Kettlebell Coaching')}
              {field('location', 'Location', 'Galway, Ireland')}
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="bio" className="text-xs">Bio</Label>
                <Textarea id="bio" rows={3} value={form.bio} onChange={set('bio')} placeholder="What you coach and who for." data-testid="input-bio" />
              </div>
            </div>
          </Panel>
          <Panel title="Coach">
            <div className="grid gap-4 sm:grid-cols-2">
              {field('name', 'Full name', 'Sam Rivera')}
              {field('email', 'Email', 'sam@riverakettlebell.com')}
              {field('certification', 'Certification', 'StrongFirst SFG II')}
              {field('timezone', 'Timezone', 'Europe/Dublin')}
            </div>
          </Panel>
          <div className="flex gap-2">
            <Button type="submit" disabled={!dirty} data-testid="button-save-profile">Save changes</Button>
            <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setForm(data.coach)} data-testid="button-reset-profile">Discard</Button>
          </div>
        </div>
        <div className="h-fit lg:sticky lg:top-6">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground mb-2">Invite preview</div>
          <div className="overflow-hidden rounded-md border border-card-border bg-card">
            <div className="h-1.5 bg-[repeating-linear-gradient(90deg,hsl(var(--accent))_0_16px,hsl(var(--foreground))_16px_32px)]" />
            <div className="p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-md bg-foreground text-accent"><BellMark className="h-6 w-6" /></span>
              <div className="mt-3 font-display text-2xl font-bold uppercase leading-tight">{form.business || 'Your business name'}</div>
              <div className="text-sm text-muted-foreground">Coached by {form.name || '—'}{form.location && ` · ${form.location}`}</div>
              {form.certification && <div className="mt-2 inline-block rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">{form.certification}</div>}
              <p className="mt-3 text-sm">{form.bio || <span className="text-muted-foreground italic">No bio yet.</span>}</p>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}
