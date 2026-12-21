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
    setText('');
    onClose();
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
      className="border-t border-b border-[#04A7C2]/35 bg-selected/45 dark:bg-[#0B3E47]/35 px-3 py-3"
      data-testid="panel-quick-entry"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-teal-icon" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-teal-ink">
            Quick entry · {blockTitle || 'Block'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          title="Close quick entry (Esc)"
          data-testid="button-close-quick-entry"
        >
          <X className="h-3.5 w-3.5" />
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
        className="w-full rounded-md border border-input bg-card px-3 py-2 font-mono text-xs leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-[#04A7C2] focus:ring-1 focus:ring-[#04A7C2]/40"
      />

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Tokens:</span>
        {HINTS.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => insertHint(h)}
            className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-[#04A7C2] hover:text-teal-ink"
          >
            {h}
          </button>
        ))}
        {defaultBadges.length > 0 && (
          <span className="ml-auto font-mono text-[10px] text-teal-ink">
            Defaults applied: {defaultBadges.join(' · ')}
          </span>
        )}
      </div>

      {parsed.length > 0 && (
        <div className="mt-3 overflow-hidden rounded-md border border-border bg-card" data-testid="quick-entry-preview">
          <div className="border-b border-border bg-muted/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Live preview · {valid.length} of {parsed.length} ready
          </div>
          <ul className="divide-y divide-border">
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
                    'flex flex-col gap-1 px-2.5 py-1.5 text-xs sm:flex-row sm:items-center sm:gap-3',
                    p.warning && 'bg-[#F5A524]/10',
                  )}
                  data-testid={`quick-entry-preview-row-${idx}`}
                >
                  <span className="font-mono text-[10px] text-muted-foreground w-4 shrink-0">{idx + 1}.</span>
                  {p.warning ? (
                    <span className="flex items-center gap-1.5 text-[#9A5B00] dark:text-[#F5A524]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{p.warning}</span>
                    </span>
                  ) : (
                    <>
                      <span className="font-semibold text-foreground sm:min-w-[150px]">{ex.name}</span>
                      <span className="font-mono text-[11px] text-muted-foreground flex-1">
                        {summarizePrescription(ex)}
                      </span>
                      {defaultTags.length > 0 && (
                        <span className="font-mono text-[10px] text-teal-ink">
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
        <span className="font-mono text-[10px] text-muted-foreground">
          <CornerDownLeft className="mr-1 inline h-3 w-3" />
          Cmd/Ctrl + Enter to add · Esc to close
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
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
