import type { TransactionStatusFilter, TransactionType } from '@stakeflow/shared';
import { ChevronDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { TYPES } from './presentation';

/** `trading` is the swaps. The other values are one staking type each. */
export type TypeFilter = Exclude<TransactionType, 'swap'> | 'trading' | 'all';
export type StatusFilter =
  Extract<TransactionStatusFilter, 'pending' | 'success' | 'failed'> | 'all';
/** Days back from now. */
export type RangeFilter = '7' | '30' | '90' | 'all';

function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; short?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={`Filter by ${label.toLowerCase()}`} className="flex gap-2">
      <span className="text-muted-foreground hidden h-8 w-12 shrink-0 items-center text-sm font-semibold lg:flex">
        {label}
      </span>
      <div className="flex flex-wrap gap-x-1.5 gap-y-2 lg:gap-2">
        {options.map((option) => (
          <Button
            key={option.value}
            variant="outline"
            size="sm"
            aria-pressed={option.value === value}
            className={cn(
              'h-8 text-xs font-medium',
              // The mobile chips are small. The overlay keeps a taller touch target.
              'relative px-2.5 after:absolute after:inset-x-0 after:-inset-y-1 lg:px-3 lg:after:hidden',
              option.value === value
                ? 'border-primary bg-selected hover:bg-selected'
                : 'border-border bg-secondary text-muted-foreground',
            )}
            onClick={() => onChange(option.value)}
          >
            {option.short ? (
              <>
                <span className="lg:hidden">{option.short}</span>
                <span className="hidden lg:inline">{option.label}</span>
              </>
            ) : (
              option.label
            )}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** Admin types are offered to the contract owner only. "All" always includes every type. */
export function TypeFilterChips({
  value,
  onChange,
  isOwner,
}: {
  value: TypeFilter;
  onChange: (value: TypeFilter) => void;
  isOwner: boolean;
}) {
  const staking = (Object.keys(TYPES) as TransactionType[]).filter(
    (type): type is Exclude<TransactionType, 'swap'> =>
      type !== 'swap' && (isOwner || !TYPES[type].adminOnly),
  );
  const options: { value: TypeFilter; label: string; short?: string }[] = [
    { value: 'all', label: 'All' },
    ...staking.map((type) => ({ value: type, label: TYPES[type].label, short: TYPES[type].short })),
    { value: 'trading', label: 'Trading', short: 'Swap' },
  ];

  return <ChipGroup label="Type" options={options} value={value} onChange={onChange} />;
}

export function StatusFilterChips({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
}) {
  const options: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'success', label: 'Success' },
    { value: 'failed', label: 'Failed' },
  ];

  return <ChipGroup label="Status" options={options} value={value} onChange={onChange} />;
}

const RANGES: { value: RangeFilter; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

export function RangeFilterMenu({
  value,
  onChange,
}: {
  value: RangeFilter;
  onChange: (value: RangeFilter) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="max-lg:text-muted-foreground lg:border-border lg:bg-secondary h-11 justify-start border-0 px-0 text-xs font-medium has-[>svg]:px-0 lg:h-10 lg:w-42 lg:justify-between lg:border lg:px-4 lg:text-sm lg:font-semibold lg:has-[>svg]:px-3"
        >
          <span className="sr-only">Filter by date: </span>
          <span>
            {RANGES.find((option) => option.value === value)?.label}
            <span className="lg:hidden"> · All networks</span>
          </span>
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => onChange(next as RangeFilter)}
        >
          {RANGES.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="min-h-11 lg:min-h-9"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={cn('relative min-w-0 flex-1', className)}>
      <Search
        className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
        aria-hidden
      />
      <Input
        type="search"
        className="border-border bg-background pl-9 lg:bg-transparent"
        aria-label="Search token or transaction hash"
        placeholder={placeholder}
        maxLength={66}
        value={value}
        // The API takes letters and digits only.
        onChange={(event) => onChange(event.target.value.replace(/[^0-9a-zA-Z]/g, ''))}
      />
    </div>
  );
}
