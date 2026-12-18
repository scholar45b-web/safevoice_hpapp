import { useEffect, useState } from 'react';
import { Button, ChipSelect, Sheet, TextField, useToast } from '@/components';
import { saveRow } from '@/db/repo';
import type { DonationMethod, DonationType } from '@/db/types';
import { METHOD_LABEL } from './format';

const METHODS: DonationMethod[] = ['CASH', 'BANK_TRANSFER', 'ONLINE', 'CHEQUE'];

/** Record one gift of money or goods for a day. Typed in by the admin; nothing links to a bank. */
export function DonationSheet({ visible, day, onClose, onSaved }: { visible: boolean; day: string; onClose: () => void; onSaved?: (id: string) => void }) {
  const toast = useToast();
  const [type, setType] = useState<DonationType>('MONEY');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<DonationMethod>('CASH');
  const [goods, setGoods] = useState('');
  const [purpose, setPurpose] = useState('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setType('MONEY');
    setName('');
    setAmount('');
    setMethod('CASH');
    setGoods('');
    setPurpose('');
    setReference('');
  }, [visible]);

  const value = Number(amount.replace(/[^0-9.]/g, ''));
  const ok = type === 'MONEY' ? value > 0 : goods.trim().length > 0;

  const save = async () => {
    if (!ok) return;
    setBusy(true);
    try {
      const id = await saveRow('donations', {
        donor_id: null,
        donor_name: name.trim() || 'Walk-in donor',
        received_on: day,
        type,
        amount: type === 'MONEY' ? Math.round(value * 100) / 100 : value > 0 ? value : null,
        method: type === 'MONEY' ? method : 'IN_KIND',
        goods_description: type === 'GOODS' ? goods.trim() : null,
        purpose: purpose.trim() || null,
        reference_no: reference.trim() || null,
      });
      toast('Donation recorded. You can add photos now.');
      onClose();
      onSaved?.(id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} title="Record a donation" onClose={onClose} scroll>
      <ChipSelect options={['MONEY', 'GOODS'] as const} value={type} onChange={setType} labels={{ MONEY: 'Money', GOODS: 'Goods' }} />
      <TextField label="From" placeholder="Name, company or Walk-in donor" value={name} onChangeText={setName} />
      {type === 'MONEY' ? (
        <>
          <TextField label="Amount (RM)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
          <ChipSelect options={METHODS} value={method} onChange={setMethod} labels={METHOD_LABEL} />
          <TextField label="Receipt or transfer reference (optional)" value={reference} onChangeText={setReference} />
        </>
      ) : (
        <>
          <TextField label="What was given" placeholder="For example 10 bags of rice" value={goods} onChangeText={setGoods} />
          <TextField label="Rough value in RM (optional)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
        </>
      )}
      <TextField label="For (optional)" placeholder="Food aid, school fees…" value={purpose} onChangeText={setPurpose} />
      <Button label="Save donation" onPress={save} disabled={!ok} loading={busy} />
    </Sheet>
  );
}
