import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { getRequest, putRequest, setAccessToken } from '../services/apiClient';
import { BANK_PLACEHOLDER } from '../config/payment';
import { BRAND } from '../config/brand';
import { Card, Field, LoadState, PageHead, useLoad } from './ui';

const NUMBERS = ['shippingFee', 'freeShippingThreshold', 'lowStockThreshold'];
const TEXTS = ['supportPhone', 'bankName', 'bankAccountTitle', 'bankAccountNumber', 'easypaisaNumber'];
const NO_PASSWORD = { currentPassword: '', newPassword: '', repeat: '' };

export default function Settings() {
  const { showSuccess, showError } = useToast();
  const { data, error, loading, reload } = useLoad(() => getRequest('/admin/settings'), []);
  const [form, setForm] = useState(null);
  const [password, setPassword] = useState(NO_PASSWORD);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setForm(Object.fromEntries([...NUMBERS, ...TEXTS].map((k) => [k, String(data.settings[k] ?? '')])));
  }, [data]);

  const run = async (action, message) => {
    setBusy(true);
    try { await action(); showSuccess(message); } catch (err) { showError(err.message); } finally { setBusy(false); }
  };
  const save = (e) => {
    e.preventDefault();
    run(() => putRequest('/admin/settings', { ...form, ...Object.fromEntries(NUMBERS.map((k) => [k, Number(form[k])])) }), 'Settings saved');
  };
  const mismatch = password.repeat && password.repeat !== password.newPassword;
  const changePassword = (e) => {
    e.preventDefault();
    if (password.repeat !== password.newPassword) return;
    const { currentPassword, newPassword } = password;
    run(async () => {
      const { token } = await putRequest('/auth/password', { currentPassword, newPassword });
      setAccessToken(token);
      setPassword(NO_PASSWORD);
    }, 'Password changed. Other devices are signed out.');
  };

  const text = (key) => ({ name: key, value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const secret = (key) => ({ name: key, type: 'password', required: true, value: password[key], onChange: (e) => setPassword({ ...password, [key]: e.target.value }) });

  return (
    <>
      <PageHead title="Settings" />
      <LoadState loading={loading} error={error} hasData={!!form} onRetry={reload}>
        {form && (
          <form onSubmit={save}>
            <Card title="Shipping and stock" note="Changes apply to new orders at once.">
              <div className="adm-form adm-form--three">
                <Field label="Shipping fee (Rs)"><input type="number" min="0" required {...text('shippingFee')} /></Field>
                <Field label="Free shipping from (Rs)" hint="Only for orders paid in advance. Cash on delivery always pays the fee."><input type="number" min="0" required {...text('freeShippingThreshold')} /></Field>
                <Field label="Low stock warning at" hint="Pieces left before a product is flagged."><input type="number" min="0" required {...text('lowStockThreshold')} /></Field>
              </div>
            </Card>
            <Card title="Payment details" note="Shown to customers at checkout.">
              <div className="adm-form">
                <Field label="Bank"><input maxLength={80} {...text('bankName')} /></Field>
                <Field label="Account title"><input maxLength={80} {...text('bankAccountTitle')} /></Field>
                <Field label="Account number or IBAN" hint={`Customers see ${BANK_PLACEHOLDER} until you add it.`}><input maxLength={60} {...text('bankAccountNumber')} /></Field>
                <Field label="EasyPaisa and JazzCash number" hint={`Leave empty to use ${BRAND.phone}.`}><input maxLength={40} {...text('easypaisaNumber')} /></Field>
                <Field label="Support phone or WhatsApp" hint="Customers send their payment proof here."><input maxLength={40} {...text('supportPhone')} /></Field>
              </div>
            </Card>
            <button className="btn btn--sm" disabled={busy}>Save settings</button>
          </form>
        )}
      </LoadState>
      <Card title="Change your password" note="At least 8 characters. Your other devices are signed out." className="adm-gap">
        <form className="adm-form adm-form--three" onSubmit={changePassword}>
          <Field label="Current password"><input autoComplete="current-password" {...secret('currentPassword')} /></Field>
          <Field label="New password"><input autoComplete="new-password" minLength={8} maxLength={72} {...secret('newPassword')} /></Field>
          <Field label="New password again" error={mismatch ? 'The passwords don’t match' : ''}><input autoComplete="new-password" {...secret('repeat')} /></Field>
          <button className="btn btn--sm btn--line" disabled={busy || !!mismatch}>Change password</button>
        </form>
      </Card>
    </>
  );
}
