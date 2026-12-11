import type { TransactionStatus, TransactionType } from '@stakeflow/shared';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { STATUS_LABELS, TYPES } from './presentation';

export type TypeFilter = TransactionType | 'all';
export type StatusFilter = TransactionStatus | 'all';

/** Admin types are offered to the contract owner only. "All" always includes every type. */
export function TypeFilterTabs({ isOwner }: { isOwner: boolean }) {
  const types = (Object.keys(TYPES) as TransactionType[]).filter(
    (type) => isOwner || !TYPES[type].adminOnly,
  );

  return (
    <TabsList
      aria-label="Filter by type"
      className="grid w-full grid-cols-2 gap-1 sm:flex sm:w-fit sm:flex-wrap"
    >
      <TabsTrigger value="all" className="sm:px-4">
        All
      </TabsTrigger>
      {types.map((type) => (
        <TabsTrigger key={type} value={type} className="sm:px-4">
          {TYPES[type].label}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}

export function StatusFilterMenu({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
}) {
  const options: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'Any status' },
    { value: 'confirmed', label: STATUS_LABELS.confirmed },
    { value: 'finalized', label: STATUS_LABELS.finalized },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <span className="sr-only">Filter by status: </span>
          {options.find((option) => option.value === value)?.label}
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => onChange(next as StatusFilter)}
        >
          {options.map((option) => (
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
