import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { deleteRequest, getAssetUrl, getRequest, postRequest, putRequest, uploadImage } from '../services/apiClient';
import { Card, Confirm, Field, LoadState, PageHead, useLoad } from './ui';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free size'];
const MAX_IMAGES = 8;
const MAX_BYTES = 5 * 1024 * 1024;
const BLANK = {
  name: '', description: '', price: '', originalPrice: '', category: '', stockCount: '',
  sizes: ['S', 'M', 'L', 'XL'], colors: [], images: [], badge: '', featured: false, isActive: true,
};

const toForm = (p) => ({
  name: p.name, description: p.description, price: String(p.price),
  originalPrice: p.originalPrice > p.price ? String(p.originalPrice) : '',
  category: p.category, stockCount: String(p.stockCount), sizes: p.sizes,
  colors: p.colors.map((hex, i) => ({ hex, name: p.colorNames[i] || '' })),
  images: p.images.length ? p.images : [p.thumbnail],
  badge: p.badge || '', featured: p.featured, isActive: p.isActive !== false,
});

function validate(f) {
  const errors = {};
  if (!f.name.trim()) errors.name = 'Enter a product name';
  if (!f.description.trim()) errors.description = 'Enter a description';
  if (!(Number(f.price) > 0)) errors.price = 'Enter a price above 0';
  if (f.originalPrice && Number(f.originalPrice) <= Number(f.price)) errors.originalPrice = 'Must be higher than the price, or empty';
  if (!f.category) errors.category = 'Choose a category';
  if (f.stockCount === '' || !Number.isInteger(Number(f.stockCount)) || Number(f.stockCount) < 0) errors.stockCount = 'Enter a whole number, 0 or more';
  if (!f.sizes.length) errors.sizes = 'Choose at least one size';
  if (!f.images.length) errors.images = 'Add at least one photo';
  if (f.colors.some((c) => !c.name.trim())) errors.colors = 'Give every colour a name';
  return errors;
}

function Images({ images, onChange, error }) {
  const input = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [over, setOver] = useState(false);
  const { showError } = useToast();

  const add = async (fileList) => {
    const files = [...fileList];
    const room = MAX_IMAGES - images.length - uploading;
    if (files.length > room) showError(`A product can have up to ${MAX_IMAGES} photos`);
    const good = files.slice(0, Math.max(0, room)).filter((file) => {
      const problem = !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
        ? 'is not a JPG, PNG or WebP photo'
        : file.size > MAX_BYTES && 'is larger than 5 MB';
      if (problem) showError(`${file.name} ${problem}`);
      return !problem;
    });
    setUploading((n) => n + good.length);
    await Promise.all(good.map(async (file) => {
      try {
        const url = await uploadImage(file);
        onChange((list) => [...list, url]);
      } catch (err) {
        showError(`${file.name}: ${err.message}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }));
  };

  return (
    <div>
      <div
        className={`adm-drop ${over ? 'is-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
      >
        {images.map((url, i) => (
          <figure key={url}>
            <img src={getAssetUrl(url)} alt={`Photo ${i + 1}`} />
            {i === 0
              ? <figcaption>Main photo</figcaption>
              : <button type="button" onClick={() => onChange((list) => [url, ...list.filter((u) => u !== url)])}>Make main</button>}
            <button type="button" className="adm-drop__remove" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange((list) => list.filter((u) => u !== url))}>✕</button>
          </figure>
        ))}
        {images.length < MAX_IMAGES && (
          <button type="button" className="adm-drop__add" disabled={uploading > 0} onClick={() => input.current.click()}>
            {uploading ? `Uploading ${uploading}…` : <><b>Upload photos</b><small>or drop them here</small></>}
          </button>
        )}
      </div>
      <input ref={input} type="file" name="photos" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      {error ? <p className="adm-field__error">{error}</p> : <p className="adm-field__hint">JPG, PNG or WebP, up to 5 MB each. Tall photos look best.</p>}
    </div>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const categories = useLoad(() => getRequest('/admin/categories'), []);
  const existing = useLoad(() => (id ? getRequest(`/admin/products/${id}`) : Promise.resolve({})), [id]);
  const [form, setForm] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const loaded = existing.data?.product;

  useEffect(() => { setForm(loaded ? toForm(loaded) : BLANK); setErrors({}); }, [loaded, id]);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: typeof value === 'function' ? value(f[key]) : value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const text = (key) => ({ name: key, value: form[key], onChange: (e) => set(key, e.target.value), 'aria-invalid': !!errors[key] });

  const save = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      showError('Please fix the highlighted fields');
      requestAnimationFrame(() => document.querySelector('.adm-field__error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      return;
    }
    setBusy(true);
    const body = {
      ...form,
      name: form.name.trim(), description: form.description.trim(),
      price: Number(form.price), originalPrice: Number(form.originalPrice || form.price), stockCount: Number(form.stockCount),
      colors: form.colors.map((c) => c.hex), colorNames: form.colors.map((c) => c.name.trim()), badge: form.badge || null,
    };
    try {
      if (id) await putRequest(`/products/${id}`, body);
      else await postRequest('/products', body);
      showSuccess(id ? 'Product saved' : 'Product added');
      navigate('/admin/products');
    } catch (err) {
      showError(err.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await deleteRequest(`/products/${id}`);
      showSuccess('Product deleted');
      navigate('/admin/products');
    } catch (err) {
      showError(err.message);
      setDeleting(false);
    }
  };

  if (id && !loaded) return <LoadState loader="catalogue" {...existing} hasData={false} onRetry={existing.reload} />;

  const price = Number(form.price);
  const was = Number(form.originalPrice);
  const off = was > price && price > 0 ? Math.round((1 - price / was) * 100) : 0;

  return (
    <form onSubmit={save} noValidate>
      <PageHead title={id ? 'Edit product' : 'Add product'} back={<Link to="/admin/products">← Products</Link>}>
        {id && form.isActive && <Link className="btn btn--sm btn--line" to={`/products/${loaded.slug}`} target="_blank">View in shop</Link>}
        <button className="btn btn--sm" disabled={busy}>{busy ? 'Saving…' : id ? 'Save changes' : 'Add product'}</button>
      </PageHead>

      <div className="adm-cols adm-cols--wide">
        <div>
          <Card title="Photos">
            <Images images={form.images} onChange={(update) => set('images', update)} error={errors.images} />
          </Card>
          <Card title="Details">
            <div className="adm-form">
              <Field label="Product name" error={errors.name} className="is-full"><input maxLength={120} {...text('name')} /></Field>
              <Field label="Description" hint="Fabric, fit, care: what a customer wants to know before buying." error={errors.description} className="is-full"><textarea rows={5} {...text('description')} /></Field>
            </div>
          </Card>
          <Card title="Sizes and colours">
            <fieldset className="adm-sizes">
              <legend>Sizes</legend>
              {[...new Set([...SIZES, ...form.sizes])].map((size) => (
                <label key={size}>
                  <input type="checkbox" name={`size-${size}`} checked={form.sizes.includes(size)}
                    onChange={(e) => set('sizes', (list) => [...new Set([...SIZES, ...list])].filter((s) => (s === size ? e.target.checked : list.includes(s))))} />
                  <span>{size}</span>
                </label>
              ))}
            </fieldset>
            {errors.sizes && <p className="adm-field__error">{errors.sizes}</p>}
            <fieldset className="adm-colors">
              <legend>Colours (optional)</legend>
              {form.colors.map((c, i) => (
                <div key={i}>
                  <input type="color" aria-label={`Colour ${i + 1}`} value={c.hex} onChange={(e) => set('colors', (list) => list.map((x, n) => (n === i ? { ...x, hex: e.target.value } : x)))} />
                  <input name={`color-${i}`} aria-label={`Name of colour ${i + 1}`} placeholder="Navy blue" maxLength={40} value={c.name} onChange={(e) => set('colors', (list) => list.map((x, n) => (n === i ? { ...x, name: e.target.value } : x)))} />
                  <button type="button" className="btn btn--sm btn--line" onClick={() => set('colors', (list) => list.filter((_, n) => n !== i))}>Remove</button>
                </div>
              ))}
              <button type="button" className="btn btn--sm btn--line" onClick={() => set('colors', (list) => [...list, { hex: '#1a3a5c', name: '' }])}>Add colour</button>
              {errors.colors && <p className="adm-field__error">{errors.colors}</p>}
            </fieldset>
          </Card>
        </div>

        <div>
          <Card title="Price and stock">
            <div className="adm-form adm-form--one">
              <Field label="Price (Rs)" error={errors.price}><input type="number" min="0" inputMode="numeric" {...text('price')} /></Field>
              <Field label="Price before discount (Rs)" error={errors.originalPrice} hint={off ? `Shown crossed out: ${off}% off` : 'Optional. Shown crossed out to mark a sale.'}><input type="number" min="0" inputMode="numeric" {...text('originalPrice')} /></Field>
              <Field label="Pieces in stock" error={errors.stockCount} hint="All sizes together. Goes down with every order."><input type="number" min="0" step="1" inputMode="numeric" {...text('stockCount')} /></Field>
            </div>
          </Card>
          <Card title="In the shop">
            <div className="adm-form adm-form--one">
              <Field label="Category" error={errors.category}>
                <select {...text('category')}>
                  <option value="">Choose…</option>
                  {categories.data?.categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Label on the photo">
                <select {...text('badge')}>
                  <option value="">None</option><option value="new">New</option><option value="sale">Sale</option><option value="bestseller">Bestseller</option><option value="premium">Premium</option>
                </select>
              </Field>
              <label className="adm-check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} /> Visible in the shop</label>
              <label className="adm-check"><input type="checkbox" name="featured" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} /> Feature on the home page</label>
            </div>
          </Card>
          {id && <button type="button" className="link" onClick={() => setDeleting(true)}>Delete product</button>}
        </div>
      </div>

      {deleting && (
        <Confirm title={`Delete ${loaded.name}?`} action="Delete product" onConfirm={remove} onClose={() => setDeleting(false)}>
          It disappears from the shop for good. Past orders keep their details. To take it off sale for a while, turn off “Visible in the shop” instead.
        </Confirm>
      )}
    </form>
  );
}
