import { useEffect, useState } from 'react';
import { Button, Helper, Sheet, TextField } from '@/components';

/** Send a report back. The reason is required: the caseworker needs it to answer the client and fix the report. */
export function RejectSheet({
  visible,
  workerName,
  onClose,
  onSend,
}: {
  visible: boolean;
  workerName: string;
  onClose: () => void;
  onSend: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (visible) setReason('');
  }, [visible]);
  const ready = reason.trim().length >= 5;
  const send = async () => {
    setBusy(true);
    try {
      await onSend(reason);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} title={`Send back to ${workerName}`} onClose={onClose} scroll>
      <TextField
        label="Reason (required)"
        value={reason}
        onChangeText={setReason}
        multiline
        autoFocus
        placeholder="What needs fixing or checking, so they can answer the client"
      />
      <Helper>{`${workerName} sees this reason on the report and can send it again after fixing it.`}</Helper>
      <Button label={`Send back to ${workerName}`} variant="danger" onPress={send} disabled={!ready} loading={busy} />
    </Sheet>
  );
}
