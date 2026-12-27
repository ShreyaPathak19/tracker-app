import { useState, type FormEvent } from 'react';
import { CancelButton, field, primaryButton } from '../../components/ui';

export function ChangePin({ onSave }: { onSave: (pin: string) => void }) {
  const [open, setOpen] = useState(false);
  const [pin, setValue] = useState('');
  const [saved, setSaved] = useState(false);

  const close = () => {
    setOpen(false);
    setValue('');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pin.length !== 4) return;
    onSave(pin);
    setSaved(true);
    close();
  };

  if (!open) {
    return (
      <button type="button" onClick={() => { setOpen(true); setSaved(false); }} className="self-start text-small text-love underline">
        {saved ? 'PIN changed ✓ Change again' : 'Change PIN'}
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-gutter-sm">
      <input autoFocus type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} placeholder="New PIN" aria-label="New 4-number PIN" className={field} />
      <button type="submit" disabled={pin.length !== 4} className={`${primaryButton} px-gutter-lg py-gutter-sm shrink-0 disabled:opacity-50`}>
        Save
      </button>
      <CancelButton onClick={close} />
    </form>
  );
}
