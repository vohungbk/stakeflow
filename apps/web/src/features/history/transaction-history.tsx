'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/states/empty-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HistoryList } from './history-list';
import { SAMPLE_HISTORY } from './sample-data';
import type { HistoryFilter } from './types';

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'stake', label: 'Stake' },
  { value: 'unstake', label: 'Unstake' },
  { value: 'claim', label: 'Claim' },
];

export function TransactionHistory() {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const entries = SAMPLE_HISTORY.filter((entry) => filter === 'all' || entry.type === filter);

  return (
    <Tabs value={filter} onValueChange={(value) => setFilter(value as HistoryFilter)}>
      <TabsList aria-label="Filter by type" className="w-full sm:w-fit">
        {FILTERS.map((option) => (
          <TabsTrigger key={option.value} value={option.value} className="sm:px-5">
            {option.label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={filter} className="flex flex-col gap-3 pt-2">
        {entries.length > 0 ? (
          <HistoryList entries={entries} />
        ) : (
          <EmptyState title="No transactions" description="No sample rows match this filter." />
        )}
        <p className="text-muted-foreground text-xs">
          {entries.length} sample {entries.length === 1 ? 'transaction' : 'transactions'}
        </p>
      </TabsContent>
    </Tabs>
  );
}
