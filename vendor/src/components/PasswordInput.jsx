import React, { useState } from 'react';
import { TextInput } from '@astryxdesign/core';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordInput({ label, isRequired, value, onChange, placeholder = '••••••••' }) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <TextInput
        label={label}
        type={show ? 'text' : 'password'}
        isRequired={isRequired}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        title={show ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 bottom-[6px] p-1 rounded-md ax-muted hover:opacity-80 transition-opacity"
        style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export function CompactPasswordField({ placeholder = 'Password *', required = true, value, onChange }) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <input
        className="ax-input pr-9"
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        required={required}
        value={value}
        onChange={onChange}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        title={show ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md ax-muted hover:opacity-80 transition-opacity"
        style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export default PasswordInput;
