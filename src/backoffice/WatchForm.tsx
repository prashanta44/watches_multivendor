import { useEffect, useRef, useState } from 'react';
import { Modal } from '../components/common';
import { WatchArt } from '../components/WatchArt';
import { DIAL_PRESETS, STRAP_PRESETS } from '../data/seed';
import { CATEGORIES, COMPLICATIONS, MOVEMENTS, type Category, type Complication, type Movement, type Watch } from '../data/types';
import { cx, slugify } from '../lib/format';
import { actions, useStore } from '../store/store';

const MAX_UPLOAD = 1.5 * 1024 * 1024;

const defaultComplication: Record<Category, Complication> = {
  Dress: 'Small seconds',
  'Mechanical / Skeleton': 'Skeleton',
  'Diver / GMT': 'Dive bezel',
  Heritage: 'Date',
  Jewelry: 'None',
};

interface Draft {
  title: string;
  vendorId: string;
  category: Category;
  caseMm: number;
  lugToLugMm: number;
  movement: Movement;
  complication: Complication;
  priceINR: number;
  stock: number;
  soldOut: boolean;
  waterResistanceM: number;
  drop: string;
  description: string;
  image: string;
  dials: string[];
  straps: string[];
}

export function WatchForm({ initial, onClose }: { initial: Watch | null; onClose: () => void }) {
  const session = useStore((s) => s.session);
  const vendors = useStore((s) => s.vendors);
  const isAdmin = session.role === 'admin';
  const lockedVendor = session.role === 'vendor' ? session.vendorId! : undefined;

  const [d, setD] = useState<Draft>(() => ({
    title: initial?.title ?? '',
    vendorId: lockedVendor ?? initial?.vendorId ?? vendors[0]?.id ?? '',
    category: initial?.category ?? 'Dress',
    caseMm: initial?.caseMm ?? 38,
    lugToLugMm: initial?.lugToLugMm ?? 45,
    movement: initial?.movement ?? 'Automatic',
    complication: initial?.complication ?? 'Small seconds',
    priceINR: initial?.priceINR ?? 95000,
    stock: initial?.stock ?? 5,
    soldOut: initial?.soldOut ?? false,
    waterResistanceM: initial?.waterResistanceM ?? 50,
    drop: initial?.drop ?? '',
    description: initial?.description ?? '',
    image: initial?.image ?? '',
    dials: initial?.dials.map((x) => x.id) ?? ['ivory', 'midnight'],
    straps: initial?.straps.map((x) => x.id) ?? ['cognac', 'ink'],
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  // Object URLs give an instant preview; revoke them when replaced or on unmount.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((e) => ({ ...e, image: 'Choose an image file (JPG, PNG, WebP or AVIF).' }));
      return;
    }
    if (file.size > MAX_UPLOAD) {
      setErrors((e) => ({ ...e, image: 'This image is over 1.5 MB. Use a smaller file or an image URL.' }));
      return;
    }
    setErrors(({ image: _omit, ...rest }) => rest);
    setPreview(URL.createObjectURL(file));
    setPreviewBroken(false);
    // Persist as a data URL so it survives reloads in this demo.
    const reader = new FileReader();
    reader.onload = () => set('image', String(reader.result));
    reader.onerror = () => setErrors((e) => ({ ...e, image: 'The file could not be read.' }));
    reader.readAsDataURL(file);
  };

  const shownImage = preview ?? d.image;
  const dialSw = DIAL_PRESETS.filter((x) => d.dials.includes(x.id));
  const strapSw = STRAP_PRESETS.filter((x) => d.straps.includes(x.id));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!d.title.trim()) errs.title = 'Enter a name for the watch';
    if (d.caseMm < 34 || d.caseMm > 42) errs.caseMm = 'Case size must be between 34 and 42 mm';
    if (d.lugToLugMm < d.caseMm || d.lugToLugMm > 56) errs.lugToLugMm = 'Lug-to-lug must be at least the case size and at most 56 mm';
    if (!(d.priceINR > 0)) errs.priceINR = 'Enter a price above zero';
    if (d.stock < 0 || !Number.isInteger(d.stock)) errs.stock = 'Stock must be a whole number, zero or more';
    if (d.dials.length === 0) errs.dials = 'Choose at least one dial';
    if (d.straps.length === 0) errs.straps = 'Choose at least one strap';
    if (d.image && !/^(https?:\/\/|data:image\/)/.test(d.image)) errs.image = 'Image URLs must start with https:// or http://';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`wf-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    const base: Watch = initial ?? {
      id: `${d.vendorId.slice(0, 3)}-${slugify(d.title)}-${Date.now().toString(36).slice(-4)}`,
      vendorId: d.vendorId,
      title: '',
      category: 'Dress',
      caseMm: 38,
      lugToLugMm: 45,
      thicknessMm: 10.5,
      movement: 'Automatic',
      caliber: 'Atelier calibre',
      powerReserveH: 48,
      waterResistanceM: 50,
      caseMaterial: '316L steel',
      crystal: 'Sapphire',
      complication: 'None',
      straps: [],
      dials: [],
      priceINR: 0,
      stock: 0,
      soldOut: false,
      description: '',
      createdAt: Date.now(),
    };
    actions.upsertWatch({
      ...base,
      title: d.title.trim(),
      vendorId: lockedVendor ?? d.vendorId,
      category: d.category,
      caseMm: d.caseMm,
      lugToLugMm: d.lugToLugMm,
      movement: d.movement,
      complication: d.complication,
      priceINR: Math.round(d.priceINR),
      stock: d.stock,
      soldOut: d.soldOut,
      waterResistanceM: d.waterResistanceM,
      powerReserveH: d.movement === 'Quartz' ? 0 : base.powerReserveH || 48,
      drop: d.drop.trim() || undefined,
      description: d.description.trim() || `${d.title.trim()}: a ${d.caseMm} mm ${d.movement.toLowerCase()} ${d.category.toLowerCase()} watch.`,
      image: d.image || undefined,
      dials: dialSw,
      straps: strapSw,
    });
    onClose();
  };

  const num = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) => set(k, (e.target.value === '' ? NaN : Number(e.target.value)) as never);

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={initial ? `Edit ${initial.title}` : 'Add a watch'}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="watch-form" className="btn btn--primary">
            {initial ? 'Save changes' : 'Add to storefront'}
          </button>
        </>
      }
    >
      <form id="watch-form" className="watch-form" onSubmit={submit} noValidate>
        <div className="watch-form__fields form-grid">
          <F label="Title" id="wf-title" error={errors.title} wide>
            <input id="wf-title" className="input" value={d.title} onChange={(e) => set('title', e.target.value)} data-autofocus />
          </F>
          <F label="Atelier" id="wf-vendor" hint={isAdmin ? undefined : 'Locked to your atelier'}>
            <select id="wf-vendor" className="input" value={lockedVendor ?? d.vendorId} disabled={!isAdmin} onChange={(e) => set('vendorId', e.target.value)}>
              {vendors
                .filter((v) => isAdmin || v.id === lockedVendor)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
            </select>
          </F>
          <F label="Category" id="wf-category">
            <select
              id="wf-category"
              className="input"
              value={d.category}
              onChange={(e) => {
                const c = e.target.value as Category;
                setD((p) => ({ ...p, category: c, complication: defaultComplication[c] }));
              }}
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </F>
          <F label="Case diameter (mm)" id="wf-caseMm" error={errors.caseMm}>
            <input id="wf-caseMm" className="input num" type="number" min={34} max={42} step={0.5} value={Number.isNaN(d.caseMm) ? '' : d.caseMm} onChange={num('caseMm')} />
          </F>
          <F label="Lug-to-lug (mm)" id="wf-lugToLugMm" error={errors.lugToLugMm}>
            <input id="wf-lugToLugMm" className="input num" type="number" min={34} max={56} step={0.5} value={Number.isNaN(d.lugToLugMm) ? '' : d.lugToLugMm} onChange={num('lugToLugMm')} />
          </F>
          <F label="Movement" id="wf-movement">
            <select id="wf-movement" className="input" value={d.movement} onChange={(e) => set('movement', e.target.value as Movement)}>
              {MOVEMENTS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </F>
          <F label="Complication (drives the artwork)" id="wf-complication">
            <select id="wf-complication" className="input" value={d.complication} onChange={(e) => set('complication', e.target.value as Complication)}>
              {COMPLICATIONS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </F>
          <F label="Price (₹ INR)" id="wf-priceINR" error={errors.priceINR}>
            <input id="wf-priceINR" className="input num" type="number" min={1} step={500} value={Number.isNaN(d.priceINR) ? '' : d.priceINR} onChange={num('priceINR')} />
          </F>
          <F label="Stock" id="wf-stock" error={errors.stock}>
            <input id="wf-stock" className="input num" type="number" min={0} step={1} value={Number.isNaN(d.stock) ? '' : d.stock} onChange={num('stock')} />
          </F>
          <F label="Water resistance (m)" id="wf-wr">
            <input id="wf-wr" className="input num" type="number" min={0} step={10} value={Number.isNaN(d.waterResistanceM) ? '' : d.waterResistanceM} onChange={num('waterResistanceM')} />
          </F>
          <F label="Drop tag (optional)" id="wf-drop" hint="For example: New Drop, Limited 25">
            <input id="wf-drop" className="input" value={d.drop} onChange={(e) => set('drop', e.target.value)} maxLength={24} />
          </F>
          <F label="Description" id="wf-desc" wide>
            <textarea id="wf-desc" className="input" rows={3} value={d.description} onChange={(e) => set('description', e.target.value)} />
          </F>

          <fieldset className="field field--wide" aria-describedby={errors.dials ? 'wf-dials-err' : undefined}>
            <legend>Dials offered</legend>
            <div className="swatch-checks" id="wf-dials" tabIndex={-1}>
              {DIAL_PRESETS.map((x) => (
                <label key={x.id} className={cx('swatch-check', d.dials.includes(x.id) && 'is-active')}>
                  <input
                    type="checkbox"
                    checked={d.dials.includes(x.id)}
                    onChange={() => set('dials', d.dials.includes(x.id) ? d.dials.filter((i) => i !== x.id) : [...d.dials, x.id])}
                  />
                  <span className="swatch-check__chip" style={{ background: x.color }} aria-hidden="true" />
                  {x.label}
                </label>
              ))}
            </div>
            {errors.dials && <span id="wf-dials-err" className="field__error">{errors.dials}</span>}
          </fieldset>
          <fieldset className="field field--wide" aria-describedby={errors.straps ? 'wf-straps-err' : undefined}>
            <legend>Straps offered</legend>
            <div className="swatch-checks" id="wf-straps" tabIndex={-1}>
              {STRAP_PRESETS.map((x) => (
                <label key={x.id} className={cx('swatch-check', d.straps.includes(x.id) && 'is-active')}>
                  <input
                    type="checkbox"
                    checked={d.straps.includes(x.id)}
                    onChange={() => set('straps', d.straps.includes(x.id) ? d.straps.filter((i) => i !== x.id) : [...d.straps, x.id])}
                  />
                  <span className="swatch-check__chip" style={{ background: x.color }} aria-hidden="true" />
                  {x.label}
                </label>
              ))}
            </div>
            {errors.straps && <span id="wf-straps-err" className="field__error">{errors.straps}</span>}
          </fieldset>
        </div>

        <aside className="watch-form__media">
          <div className="watch-form__preview">
            {shownImage && !previewBroken ? (
              <img src={shownImage} alt="Uploaded watch preview" onError={() => setPreviewBroken(true)} />
            ) : (
              <WatchArt
                watch={{ caseMm: d.caseMm || 38, lugToLugMm: d.lugToLugMm || 45, complication: d.complication, category: d.category, movement: d.movement }}
                dial={dialSw[0]?.color ?? '#efe7d8'}
                strap={strapSw[0]?.color ?? '#5a3a24'}
                brand={vendors.find((v) => v.id === (lockedVendor ?? d.vendorId))?.name.split(' ')[0]}
                title="Generated preview"
              />
            )}
          </div>
          {previewBroken && <p className="field__error">That image didn’t load, so the storefront will show the generated artwork instead.</p>}
          <F label="Image URL" id="wf-image" error={errors.image}>
            <input
              id="wf-image"
              className="input"
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={d.image.startsWith('data:') ? '' : d.image}
              onChange={(e) => {
                if (preview) setPreview(null);
                setPreviewBroken(false);
                set('image', e.target.value.trim());
              }}
            />
          </F>
          <div className="row-gap">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()}>
              Upload a file
            </button>
            {d.image && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setPreview(null);
                  setPreviewBroken(false);
                  set('image', '');
                  if (fileRef.current) fileRef.current.value = '';
                }}
              >
                Use generated art
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {d.image.startsWith('data:') && <p className="muted small">Uploaded file stored locally in this browser.</p>}
          <label className="switch">
            <input type="checkbox" checked={d.soldOut} onChange={(e) => set('soldOut', e.target.checked)} />
            <span className="switch__track" aria-hidden="true" />
            Mark as sold out
          </label>
        </aside>
      </form>
    </Modal>
  );
}

function F({ label, id, error, hint, wide, children }: { label: string; id: string; error?: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={cx('field', wide && 'field--wide', error && 'has-error')}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
