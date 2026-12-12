'use client';

import { ToggleGroup } from 'radix-ui';
import { useState } from 'react';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const PRESETS = ['0.1', '0.5', '1.0'];
const CUSTOM = 'custom';
const MAX_PERCENT = 50;

const customPercent = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/)
  .refine((text) => Number(text) > 0 && Number(text) <= MAX_PERCENT);

/** The chosen tolerance. It is kept for the later quote integration and is not applied to anything. */
export function useSlippage() {
  const [choice, setChoice] = useState('0.5');
  const [custom, setCustom] = useState('');

  const valid = customPercent.safeParse(custom).success;
  const percent = choice !== CUSTOM ? choice : valid ? custom : undefined;

  return {
    choice,
    setChoice,
    custom,
    setCustom,
    /** Undefined while Custom is selected without a valid value. */
    percent,
    error:
      choice === CUSTOM && custom !== '' && !valid
        ? `Enter a value above 0 and up to ${MAX_PERCENT}%, with at most 2 decimals.`
        : undefined,
  };
}

export type Slippage = ReturnType<typeof useSlippage>;

const ITEM =
  'bg-secondary text-muted-foreground data-[state=on]:border-primary data-[state=on]:bg-selected data-[state=on]:text-foreground rounded-md border px-3 py-1.5 text-xs font-medium';

/** `compact` is the mobile design: smaller presets. */
export function SlippageControl({
  slippage,
  compact = false,
}: {
  slippage: Slippage;
  compact?: boolean;
}) {
  const id = compact ? 'slippage-compact' : 'slippage';
  const item = cn(ITEM, compact && 'bg-background px-2');

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'flex items-center justify-between gap-2',
          compact ? 'text-xs font-medium' : 'text-sm',
        )}
      >
        <span id={id} className="font-semibold">
          Slippage tolerance
        </span>
        <span className="text-info">{slippage.percent ? `${slippage.percent}%` : 'Not set'}</span>
      </div>
      <ToggleGroup.Root
        type="single"
        aria-labelledby={id}
        className="flex flex-wrap items-center gap-2"
        value={slippage.choice}
        // An empty value means the selected item was pressed again. One stays selected.
        onValueChange={(value) => value && slippage.setChoice(value)}
      >
        {PRESETS.map((preset) => (
          <ToggleGroup.Item key={preset} value={preset} className={item}>
            {preset}%
          </ToggleGroup.Item>
        ))}
        <ToggleGroup.Item value={CUSTOM} className={item}>
          Custom
        </ToggleGroup.Item>
      </ToggleGroup.Root>
      {slippage.choice === CUSTOM ? (
        <>
          <Input
            inputMode="decimal"
            autoComplete="off"
            placeholder="Percent, for example 2"
            aria-label="Custom slippage tolerance in percent"
            aria-invalid={Boolean(slippage.error)}
            aria-describedby={`${id}-error`}
            value={slippage.custom}
            onChange={(event) => slippage.setCustom(event.target.value)}
          />
          <p id={`${id}-error`} role="status" className="text-warning text-xs empty:hidden">
            {slippage.error}
          </p>
        </>
      ) : null}
    </div>
  );
}
