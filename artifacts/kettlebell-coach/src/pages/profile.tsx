import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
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
  type TextField = Exclude<keyof Coach, 'certifications'>;
  const set = (k: TextField) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  // Certifications: any number, added one at a time.
  const [newCert, setNewCert] = useState('');
  const addCert = () => {
    const c = newCert.trim();
    if (!c) return;
    if (!form.certifications.some((x) => x.toLowerCase() === c.toLowerCase())) {
      setForm({ ...form, certifications: [...form.certifications, c] });
    }
    setNewCert('');
  };
  const removeCert = (c: string) => setForm({ ...form, certifications: form.certifications.filter((x) => x !== c) });
  const onCertKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // don't submit the whole form
      addCert();
    }
  };
  const dirty = JSON.stringify(form) !== JSON.stringify(data.coach);
  const save = (e: FormEvent) => {
    e.preventDefault();
    updateCoach(form);
    toast({ title: 'Profile saved' });
  };

  const field = (k: TextField, label: string, ph: string) => (
    <div className="space-y-1">
      <Label htmlFor={k} className="text-xs">{label}</Label>
      <Input id={k} value={form[k]} onChange={set(k)} placeholder={ph} data-testid={`input-${k}`} />
    </div>
  );

  return (
    <>
      <PageHeader eyebrow="Account" title="Profile" sub="What athletes see on invites and programs." />
      <form onSubmit={save} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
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
              {field('timezone', 'Timezone', 'Europe/Dublin')}
              <div className="space-y-1.5 sm:col-span-2" data-testid="field-certifications">
                <Label htmlFor="cert" className="text-xs">Certifications</Label>
                {form.certifications.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {form.certifications.map((c) => (
                      <span key={c} className="inline-flex items-center gap-1 rounded-sm bg-selected px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-selected-foreground">
                        {c}
                        <button type="button" onClick={() => removeCert(c)} title={`Remove ${c}`} className="rounded-sm opacity-70 hover:opacity-100" data-testid={`button-remove-cert-${c}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Input id="cert" value={newCert} onChange={(e) => setNewCert(e.target.value)} onKeyDown={onCertKey} placeholder="e.g. StrongFirst SFG II" data-testid="input-new-cert" />
                  <Button type="button" variant="outline" onClick={addCert} disabled={!newCert.trim()} data-testid="button-add-cert">
                    <Plus className="mr-1 h-4 w-4" /> Add
                  </Button>
                </div>
              </div>
            </div>
          </Panel>
          <div className="flex gap-2">
            <Button type="submit" disabled={!dirty} data-testid="button-save-profile">Save changes</Button>
            <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setForm(data.coach)} data-testid="button-reset-profile">Discard</Button>
          </div>
        </div>
        <div className="h-fit lg:sticky lg:top-6">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground mb-2">Invite preview</div>
          <div className="overflow-hidden rounded-lg border border-card-border bg-card card-soft">
            <div className="h-1.5 bg-gradient-to-r from-[#01262C] via-[#04A7C2] to-[#00B8A5]" />
            <div className="p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-md bg-[#01262C]"><BellMark className="h-6 w-6" variant="light" /></span>
              <div className="mt-3 font-display text-2xl font-bold uppercase leading-tight">{form.business || 'Your business name'}</div>
              <div className="text-sm text-muted-foreground">Coached by {form.name || '—'}{form.location && ` · ${form.location}`}</div>
              {form.certifications.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {form.certifications.map((c) => (
                    <span key={c} className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">{c}</span>
                  ))}
                </div>
              )}
              <p className="mt-3 text-sm">{form.bio || <span className="text-muted-foreground italic">No bio yet.</span>}</p>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}
