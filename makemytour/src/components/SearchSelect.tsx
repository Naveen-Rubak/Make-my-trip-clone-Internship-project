import React, { useState, useEffect, useRef } from 'react';
import { X, Check, ChevronDown } from "lucide-react";

export function SearchSelect({
  options = [],
  placeholder,
  value,
  onChange,
  icon,
  subtitle,
  isLoading = false,
}: any) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState(value || '');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep displayed text in sync when parent value changes (e.g. URL query or tab switch)
  useEffect(() => {
    setInputText(value || '');
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Only filter when user is actively typing something different from the selected option label/value
  const matchesSelectedExactly = (options || []).some(
    (opt: any) => opt?.value === inputText || opt?.label === inputText
  );
  const activeFilter = isOpen && !matchesSelectedExactly ? inputText.toLowerCase().trim() : '';

  const filteredOptions = (options || []).filter((option: any) => {
    if (!activeFilter) return true;
    const label = (option?.label || '').toLowerCase();
    const val = (option?.value || '').toLowerCase();
    return label.includes(activeFilter) || val.includes(activeFilter);
  });

  const handleSelect = (optionValue: string) => {
    setInputText(optionValue);
    onChange(optionValue);
    setIsOpen(false);
    if (inputRef.current) inputRef.current.blur();
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setInputText('');
    onChange('');
    setIsOpen(true);
    if (inputRef.current) inputRef.current.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Enter' && isOpen && filteredOptions.length > 0) {
      e.preventDefault();
      handleSelect(filteredOptions[0].value);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative w-full ${isOpen ? 'z-50' : 'z-10'}`}>
      <div
        className={`border rounded-xl p-3 bg-white transition-all cursor-pointer ${
          isOpen ? 'border-blue-600 ring-2 ring-blue-100 shadow-sm' : 'border-slate-200 hover:border-blue-400'
        }`}
        onClick={() => {
          setIsOpen(true);
          if (inputRef.current) inputRef.current.focus();
        }}
      >
        <div className="flex items-center space-x-2">
          {icon}
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider truncate">
              {placeholder}
            </div>
            <div className="flex items-center justify-between gap-1">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setInputText(nextVal);
                  onChange(nextVal);
                  if (!isOpen) setIsOpen(true);
                }}
                onFocus={() => setIsOpen(true)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                className="font-bold text-slate-900 text-sm w-full bg-transparent border-none p-0 focus:outline-none placeholder:font-normal placeholder:text-slate-400"
                placeholder={placeholder}
              />
              {inputText ? (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleClear}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors shrink-0"
                  title="Clear selection"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
                />
              )}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">{subtitle}</div>
          </div>
        </div>
      </div>

      {isOpen && (
        <div
          className="absolute left-0 right-0 z-[100] mt-1.5 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden"
          role="listbox"
        >
          <div className="max-h-60 overflow-y-auto overscroll-contain p-1.5 space-y-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option: any, idx: number) => {
                const isSelected = option.value === value || option.label === value;
                return (
                  <button
                    key={`${option.value}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-xs rounded-lg transition-colors text-left cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 text-blue-700 font-bold'
                        : 'text-slate-700 hover:bg-slate-100 font-medium'
                    }`}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(option.value);
                    }}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 flex-shrink-0 ml-2" />}
                  </button>
                );
              })
            ) : isLoading && !activeFilter ? (
              <div className="p-4 flex items-center justify-center space-x-2 text-xs text-slate-500">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                <span>Loading destinations...</span>
              </div>
            ) : activeFilter ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No cities found matching "{inputText.trim()}"
              </div>
            ) : (
              <div className="p-4 text-center text-xs text-slate-500">
                No destinations available
              </div>
            )}
          </div>
          {filteredOptions.length > 6 && (
            <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 text-center font-medium">
              Scroll to see all {filteredOptions.length} destinations
            </div>
          )}
        </div>
      )}
    </div>
  );
}
