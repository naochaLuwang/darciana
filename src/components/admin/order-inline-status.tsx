'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useAdminReady } from './form-controls';
import { orderStatusLabel, orderStatusOptions } from '@/lib/order-status';
import { saveOrderStatus, savePaymentStatus } from '@/app/admin/actions';

const deliverySteps = [
  'awaiting_confirmation',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
] as const;

function statusTone(status: string) {
  if (['delivered', 'completed', 'confirmed', 'paid'].includes(status)) return 'positive';
  if (['cancelled', 'failed'].includes(status)) return 'negative';
  return 'warning';
}

function stepIndex(status: string) {
  if (status === 'confirmed') return 0;
  if (status === 'completed') return deliverySteps.length - 1;
  return deliverySteps.indexOf(status as (typeof deliverySteps)[number]);
}

function StepTracker({ status }: { status: string }) {
  if (status === 'cancelled') return null;
  const index = stepIndex(status);
  return (
    <ol
      className="admin-step-tracker"
      aria-label={`Delivery progress: ${orderStatusLabel(status)}`}
    >
      {deliverySteps.map((step, position) => (
        <li
          key={step}
          data-state={position < index ? 'done' : position === index ? 'current' : 'todo'}
          aria-hidden="true"
        />
      ))}
    </ol>
  );
}

export function OrderStatusSelect({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const ready = useAdminReady();
  const [value, setValue] = useState(status);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  function update(next: string) {
    if (pending || next === value) return;
    const previous = value;
    setValue(next);
    setError('');
    startTransition(async () => {
      try {
        const result = await saveOrderStatus({ id, expected_status: previous, status: next });
        if (result.error) {
          setValue(previous);
          setError(result.error);
        } else router.refresh();
      } catch {
        setValue(previous);
        setError('Could not save the status.');
      }
    });
  }
  return (
    <div className="admin-inline-status" data-tone={statusTone(value)}>
      <NativeSelect
        size="sm"
        value={value}
        disabled={!ready || pending}
        aria-label={`Change delivery status for order ${id.slice(0, 8).toUpperCase()}`}
        onChange={(event) => update(event.target.value)}
      >
        {orderStatusOptions(value).map((option) => (
          <NativeSelectOption key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <StepTracker status={value} />
      {error && (
        <span role="alert" className="form-error">
          {error}
        </span>
      )}
    </div>
  );
}

export function PaymentStatusSelect({
  id,
  status,
  updatedAt,
}: {
  id: string;
  status: 'unpaid' | 'paid';
  updatedAt: string;
}) {
  const router = useRouter();
  const ready = useAdminReady();
  const [value, setValue] = useState(status);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  function update(next: string) {
    if (pending || next === value || (next !== 'unpaid' && next !== 'paid')) return;
    const previous = value;
    setValue(next);
    setError('');
    startTransition(async () => {
      try {
        const result = await savePaymentStatus({
          id,
          status: next,
          expected_status: previous,
          expected_updated_at: updatedAt,
        });
        if (result.error) {
          setValue(previous);
          setError(result.error);
        } else router.refresh();
      } catch {
        setValue(previous);
        setError('Could not save the payment status.');
      }
    });
  }
  return (
    <div className="admin-inline-status" data-tone={statusTone(value)}>
      <NativeSelect
        size="sm"
        value={value}
        disabled={!ready || pending}
        aria-label={`Change payment status for order ${id.slice(0, 8).toUpperCase()}`}
        onChange={(event) => update(event.target.value)}
      >
        <NativeSelectOption value="unpaid">Unpaid</NativeSelectOption>
        <NativeSelectOption value="paid">Paid</NativeSelectOption>
      </NativeSelect>
      {error && (
        <span role="alert" className="form-error">
          {error}
        </span>
      )}
    </div>
  );
}
