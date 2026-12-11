'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { NETWORK_NAME } from '@/lib/constants';

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  amountLabel,
  amount,
  disabled,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  amountLabel: string;
  amount: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <dl className="divide-y text-sm">
          <div className="flex justify-between gap-2 py-2">
            <dt className="text-muted-foreground">{amountLabel}</dt>
            <dd className="font-semibold break-all">{amount}</dd>
          </div>
          <div className="flex justify-between gap-2 py-2">
            <dt className="text-muted-foreground">Network</dt>
            <dd className="font-semibold">{NETWORK_NAME}</dd>
          </div>
        </dl>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button
            disabled={disabled}
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
          >
            Confirm in wallet
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
