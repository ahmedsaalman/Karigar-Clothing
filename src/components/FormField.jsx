// src/components/FormField.jsx

function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  touched,
  placeholder,
  required = false,
  disabled = false,
  options = [],
  rows = 4,
  hint,
  autoComplete,
}) {
  const showError = Boolean(touched && error);
  const messageId = `${name}-message`;

  const shared = {
    id: name,
    name,
    onChange,
    onBlur,
    disabled,
    required,
    'aria-invalid': showError,
    'aria-describedby': showError || hint ? messageId : undefined,
  };

  const message = showError
    ? <p className="error" id={messageId}>{error}</p>
    : hint && <p className="hint" id={messageId}>{hint}</p>;

  if (type === 'checkbox') {
    return (
      <div className="field">
        <label className="check">
          <input {...shared} type="checkbox" checked={value} />
          <span>{placeholder}</span>
        </label>
        {message}
      </div>
    );
  }

  return (
    <div className="field">
      <label className="field__label" htmlFor={name}>
        {label}
        {!required && <span className="field__optional"> (optional)</span>}
      </label>

      {type === 'textarea' ? (
        <textarea {...shared} className="input" value={value} placeholder={placeholder} rows={rows} />
      ) : type === 'select' ? (
        <select {...shared} className="input" value={value}>
          <option value="">Choose one</option>
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      ) : (
        <input {...shared} className="input" type={type} value={value} placeholder={placeholder} autoComplete={autoComplete} />
      )}

      {message}
    </div>
  );
}

export default FormField;
