'use client';

import { useState } from 'react';
import { formatUnits } from 'viem';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { amountRead, symbolOr } from '@/features/contracts/format-read';
import { readText, type Read } from '@/features/contracts/read';
import type { Token } from '@/features/contracts/use-pool';
import { parseAmount, type Amount } from './amount';

/** The amount field with MAX. It is usable only when the balance and the decimals are known. */
export function useAmountInput(token: Token, limit: Read<bigint>) {
  const [text, setText] = useState('');
  const { decimals } = token;
  let amount: Amount = {};
  let max: (() => void) | undefined;

  if (limit.status === 'ready' && decimals.status === 'ready') {
    amount = parseAmount(text, decimals.value, limit.value);
    max = () => setText(formatUnits(limit.value, decimals.value));
  }

  return { text, setText, amount, max };
}

export function AmountField({
  id,
  label,
  availableLabel,
  token,
  limit,
  input,
  disabled,
}: {
  id: string;
  label: string;
  availableLabel: string;
  token: Token;
  limit: Read<bigint>;
  input: ReturnType<typeof useAmountInput>;
  disabled: boolean;
}) {
  const { error } = input.amount;
  const off = disabled || !input.max;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        <Button
          variant="outline"
          size="sm"
          className="touch-target"
          disabled={off}
          onClick={input.max}
        >
          Max
        </Button>
      </div>
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          className="h-12 pr-14 lg:h-12"
          value={input.text}
          onChange={(event) => input.setText(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-available ${id}-error`}
          disabled={off}
        />
        <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-semibold">
          {symbolOr(token, '')}
        </span>
      </div>
      <p id={`${id}-available`} className="text-muted-foreground text-xs">
        {availableLabel}: {readText(amountRead(limit, token))}
      </p>
      <p id={`${id}-error`} role="status" className="text-warning text-xs empty:hidden">
        {error}
      </p>
    </>
  );
}
