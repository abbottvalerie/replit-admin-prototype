import { useEffect, useMemo, useRef, useState } from 'react';
import { Zap, AlertCircle, CornerDownLeft, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { parseQuickEntryText } from '@/lib/quick-entry';
import {
  EXERCISE_TYPES,
  MODALITIES,
  labelOf,
  summarizePrescription,
  type BlockDefaults,
  type Exercise,
} from '@/lib/types';

interface QuickEntryPanelProps {
  blockTitle: string;
  defaults?: BlockDefaults;
  onAdd: (exercises: Omit<Exercise, 'id'>[]) => void;
  onClose: () => void;
}

const SAMPLE_PLACEHOLDER = [
  'Two-hand swing 5x10 @24kg rest 30s rpe 6',
  'Snatch EMOM 10x6 @16kg 18rpm',
  'Farmer carry 3x 0:45 @2x24kg',
  'Plank 3 x 30s',
].join('\n');

const HINTS = ['5x10', '8-10', '@24kg', '@2x16kg', '0:45', '30s', '18rpm', 'rpe 7', 'rest 60s'];

export function QuickEntryPanel({ blockTitle, defaults, onAdd, onClose }: QuickEntryPanelProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const parsed = useMemo(() => parseQuickEntryText(text, defaults), [text, defaults]);
  const valid = useMemo(() => parsed.filter((p) => !p.warning), [parsed]);

  const commit = () => {
    if (valid.length === 0) return;
    onAdd(valid.map((p) => p.exercise));
    // Lines that couldn't be read stay in the box (and the panel stays open)
    // so the coach can fix them; nothing typed is lost.
    const unread = parsed.filter((p) => p.warning).map((p) => p.raw);
    if (unread.length) {
      setText(unread.join('\n'));
      textareaRef.current?.focus();
    } else {
      setText('');
      onClose();
    }
  };

  const insertHint = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      setText((prev) => (prev ? `${prev} ${token}` : token));
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const padBefore = before.length > 0 && !/\s$/.test(before) ? ' ' : '';
    const next = `${before}${padBefore}${token} ${after}`;
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + padBefore.length + token.length + 1;
      el.setSelectionRange(pos, pos);
    });
  };

  const fmtRest = (r: string) => (/^rest\b/i.test(r.trim()) ? r.trim() : `Rest ${r.trim()}`);
  const defaultBadges = [
    labelOf(MODALITIES, defaults?.modality ?? null),
    labelOf(EXERCISE_TYPES, defaults?.exerciseType ?? null),
    defaults?.rpe ? `RPE ${defaults.rpe}` : null,
    defaults?.rest ? fmtRest(defaults.rest) : null,
  ].filter(Boolean);

  return (
    <div
      className="border-y-2 border-[#04A7C2]/70 bg-[#E6F4F7] dark:bg-[#0B2A32] px-3.5 py-3.5"
      data-testid="panel-quick-entry"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Zap className="h-4 w-4 text-teal-icon" />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-teal-ink">
            Quick entry · {blockTitle || 'Block'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-foreground/70 hover:bg-card hover:text-foreground"
          title="Close quick entry (Esc)"
          data-testid="button-close-quick-entry"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <textarea
        ref={textareaRef}
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
          }
        }}
        placeholder={SAMPLE_PLACEHOLDER}
        data-testid="textarea-quick-entry"
        className="w-full rounded-md border-2 border-foreground/20 dark:border-[#264E57] bg-card px-3 py-2.5 font-mono text-[13px] font-medium leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/55 focus:border-[#04A7C2] focus:ring-2 focus:ring-[#04A7C2]/25"
      />

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-foreground/70">Tokens:</span>
        {HINTS.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => insertHint(h)}
            className="rounded border border-foreground/20 dark:border-[#2A5863] bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground/85 transition-colors hover:border-[#04A7C2] hover:text-teal-ink"
          >
            {h}
          </button>
        ))}
        {defaultBadges.length > 0 && (
          <span className="ml-auto font-mono text-[11px] font-semibold text-teal-ink">
            Defaults applied: {defaultBadges.join(' · ')}
          </span>
        )}
      </div>

      {parsed.length > 0 && (
        <div className="mt-3 overflow-hidden rounded-md border-2 border-foreground/15 dark:border-[#234852] bg-card" data-testid="quick-entry-preview">
          <div className="border-b border-foreground/15 dark:border-[#234852] bg-muted/70 dark:bg-[#0D2126] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-foreground/80">
            Live preview · {valid.length} of {parsed.length} ready
          </div>
          <ul className="divide-y divide-foreground/10 dark:divide-[#1A3840]">
            {parsed.map((p, idx) => {
              const ex = p.exercise;
              const defaultTags = [
                p.inherited.modality ? labelOf(MODALITIES, ex.modality) : null,
                p.inherited.exerciseType ? labelOf(EXERCISE_TYPES, ex.exerciseType) : null,
                p.inherited.rpe ? `RPE ${ex.rpe} (default)` : null,
                p.inherited.rest ? `${fmtRest(ex.rest)} (default)` : null,
              ].filter(Boolean);

              return (
                <li
                  key={idx}
                  className={cn(
                    'flex flex-col gap-1 px-3 py-2 text-[13px] sm:flex-row sm:items-center sm:gap-3',
                    p.warning && 'bg-[#F5A524]/15',
                  )}
                  data-testid={`quick-entry-preview-row-${idx}`}
                >
                  <span className="font-mono text-xs font-bold text-foreground/55 w-5 shrink-0">{idx + 1}.</span>
                  {p.warning ? (
                    <span className="flex items-center gap-1.5 font-medium text-[#8A5000] dark:text-[#F5A524]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{p.warning}</span>
                    </span>
                  ) : (
                    <>
                      <span className="font-bold text-foreground sm:min-w-[160px]">{ex.name}</span>
                      <span className="font-mono text-xs font-semibold text-foreground/80 flex-1">
                        {summarizePrescription(ex)}
                      </span>
                      {defaultTags.length > 0 && (
                        <span className="font-mono text-[11px] font-semibold text-teal-ink">
                          {defaultTags.join(' · ')}
                        </span>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium text-foreground/70">
          <CornerDownLeft className="mr-1 inline h-3.5 w-3.5" />
          Cmd/Ctrl + Enter to add · Esc to close
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={valid.length === 0}
            onClick={commit}
            data-testid="button-commit-quick-entry"
          >
            Add {valid.length || ''} exercise{valid.length === 1 ? '' : 's'}
          </Button>
        </div>
      </div>
    </div>
  );
}
