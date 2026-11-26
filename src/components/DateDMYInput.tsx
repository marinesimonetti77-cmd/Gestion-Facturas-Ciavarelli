import React, { useState, useRef, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { formatDateDMY, parseDMYToISO } from '../lib/surgicalLogic';

interface DateDMYInputProps {
  value: string;
  onChange: (isoDate: string) => void;
  id?: string;
  required?: boolean;
  title?: string;
  ariaLabel?: string;
  className?: string;
  compact?: boolean;
}

export const DateDMYInput: React.FC<DateDMYInputProps> = ({
  value,
  onChange,
  id,
  required,
  title,
  ariaLabel,
  className = '',
  compact = false,
}) => {
  const [textValue, setTextValue] = useState<string>(formatDateDMY(value));
  const nativePickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTextValue(formatDateDMY(value));
  }, [value]);

  const handleTextChange = (raw: string) => {
    setTextValue(raw);
    const parsed = parseDMYToISO(raw);
    if (parsed) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    const parsed = parseDMYToISO(textValue);
    if (parsed) {
      onChange(parsed);
      setTextValue(formatDateDMY(parsed));
    } else {
      setTextValue(formatDateDMY(value));
    }
  };

  const isoForNative = parseDMYToISO(value) || '';

  return (
    <div className="relative flex items-center">
      <input
        id={id}
        type="text"
        value={textValue}
        onChange={e => handleTextChange(e.target.value)}
        onBlur={handleBlur}
        placeholder="DD/MM/AAAA"
        maxLength={10}
        required={required}
        title={title}
        aria-label={ariaLabel}
        className={
          className ||
          `w-full bg-slate-950 border border-slate-800 rounded-lg ${
            compact ? 'py-1 pl-2 pr-6 w-28' : 'py-1.5 pl-2 pr-7'
          } text-xs text-white font-mono focus:outline-hidden focus:border-cyan-500`
        }
      />
      <button
        type="button"
        onClick={() => nativePickerRef.current?.showPicker?.() ?? nativePickerRef.current?.click()}
        aria-label={`Abrir calendario${ariaLabel ? ` para ${ariaLabel}` : ''}`}
        title="Elegir fecha del calendario"
        className="absolute right-1.5 text-slate-400 hover:text-cyan-400 p-0.5 cursor-pointer"
      >
        <Calendar className="w-3.5 h-3.5" />
      </button>
      <input
        ref={nativePickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={isoForNative}
        onChange={e => {
          if (e.target.value) {
            onChange(e.target.value);
            setTextValue(formatDateDMY(e.target.value));
          }
        }}
        className="sr-only"
      />
    </div>
  );
};
