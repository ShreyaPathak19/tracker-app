import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { BackHeader, Main } from '../../components/Layout';
import { PageIntro, Tag, card, field, primaryButton } from '../../components/ui';
import { dayKey, shortDate } from '../../lib/dates';
import { logWeight } from '../../store/actions';
import { MEASUREMENTS } from '../../store/config';
import { listPhotos, savePhoto, type Photo } from '../../store/photos';
import { update, useAppState } from '../../store/store';

function PhotoTile({ photo, kg }: { photo: Photo; kg?: number }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(photo.image);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [photo]);
  return (
    <figure className={`${card} overflow-hidden`}>
      {url && <img src={url} alt={`Progress on ${shortDate(photo.day)}`} className="w-full aspect-[3/4] object-cover" />}
      <figcaption className="p-gutter-sm text-small text-center">
        {shortDate(photo.day)}
        {kg ? ` · ${kg.toFixed(1)} kg` : ''}
      </figcaption>
    </figure>
  );
}

export function BodyProgress() {
  const state = useAppState();
  const [value, setValue] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState('');

  const weights = [...state.weights].sort((a, b) => a.day.localeCompare(b.day));
  const latest = weights.at(-1);
  const change = latest && weights.length > 1 ? latest.kg - weights[0].kg : 0;
  const today = dayKey();

  const refresh = () =>
    listPhotos()
      .then((all) => setPhotos(all.sort((a, b) => b.day.localeCompare(a.day))))
      .catch(() => setError('Photos are not available in this browser.'));

  useEffect(() => {
    refresh();
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update((s) => logWeight(s, Number(value)));
    setValue('');
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const image = event.target.files?.[0];
    event.target.value = '';
    if (!image) return;
    try {
      await savePhoto({ day: today, image });
      setError('');
      await refresh();
    } catch {
      setError('Could not save the photo. The device may be out of space.');
    }
  };

  return (
    <>
      <BackHeader to="/gym" label="Gym" aside={<Tag>Private log</Tag>} />
      <Main>
        <PageIntro title="My Progress" text="Private body weight, measurements, and real gym check-in photos. Never shared automatically." />

        <section className="grid grid-cols-3 text-center border-y border-outline-variant py-gutter-md divide-x divide-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <Tag>Weight</Tag>
            <span className="font-mono text-readout">{latest?.kg.toFixed(1) ?? '–'}</span>
            <span className={`font-mono text-tag ${change <= 0 ? 'text-success' : 'text-primary'}`}>
              {change > 0 ? '+' : ''}
              {change.toFixed(1)} kg
            </span>
          </div>
          {MEASUREMENTS.map((m) => (
            <div key={m.label} className="flex flex-col gap-gutter-xs">
              <Tag>{m.label}</Tag>
              <span className="font-mono text-readout">{m.value}</span>
              <span className={`font-mono text-tag ${m.good ? 'text-success' : 'text-primary'}`}>{m.change}</span>
            </div>
          ))}
        </section>

        <form onSubmit={submit} className="flex items-center gap-gutter-sm">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="20"
            max="300"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Today's weight (kg)"
            aria-label="Today's weight in kg"
            className={`${field} font-mono`}
          />
          <button type="submit" className={`${primaryButton} px-gutter-lg py-gutter-sm shrink-0`}>
            Update
          </button>
        </form>

        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <Tag>Progress photos</Tag>
            <Tag className="text-primary">Local only</Tag>
          </div>
          {error && <p role="alert" className="text-small text-primary">{error}</p>}
          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="min-h-24 border border-dashed border-outline rounded-md p-gutter-lg flex flex-col items-center justify-center gap-gutter-sm text-center cursor-pointer hover:border-primary focus-within:border-primary">
              <Icon name="addPhoto" size={24} className="text-primary" />
              <span className="text-small">Upload {shortDate(today)}</span>
              <input type="file" accept="image/*" onChange={upload} className="sr-only" />
            </label>
            {photos.map((photo) => (
              <PhotoTile key={photo.day} photo={photo} kg={weights.find((w) => w.day === photo.day)?.kg} />
            ))}
          </div>
        </section>
      </Main>
    </>
  );
}
