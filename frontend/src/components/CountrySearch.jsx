import { useState, useEffect, useRef, useMemo } from 'react';

// Complete client-side country list for instant search
const COUNTRIES = [
  { country_name: 'India', country_code: 'IN', currency: 'INR', flag: '🇮🇳' },
  { country_name: 'United States', country_code: 'US', currency: 'USD', flag: '🇺🇸' },
  { country_name: 'United Kingdom', country_code: 'GB', currency: 'GBP', flag: '🇬🇧' },
  { country_name: 'United Arab Emirates', country_code: 'AE', currency: 'AED', flag: '🇦🇪' },
  { country_name: 'Singapore', country_code: 'SG', currency: 'SGD', flag: '🇸🇬' },
  { country_name: 'Australia', country_code: 'AU', currency: 'AUD', flag: '🇦🇺' },
  { country_name: 'Canada', country_code: 'CA', currency: 'CAD', flag: '🇨🇦' },
  { country_name: 'Germany', country_code: 'DE', currency: 'EUR', flag: '🇩🇪' },
  { country_name: 'France', country_code: 'FR', currency: 'EUR', flag: '🇫🇷' },
  { country_name: 'Japan', country_code: 'JP', currency: 'JPY', flag: '🇯🇵' },
  { country_name: 'China', country_code: 'CN', currency: 'CNY', flag: '🇨🇳' },
  { country_name: 'South Korea', country_code: 'KR', currency: 'KRW', flag: '🇰🇷' },
  { country_name: 'Brazil', country_code: 'BR', currency: 'BRL', flag: '🇧🇷' },
  { country_name: 'Mexico', country_code: 'MX', currency: 'MXN', flag: '🇲🇽' },
  { country_name: 'Nigeria', country_code: 'NG', currency: 'NGN', flag: '🇳🇬' },
  { country_name: 'Kenya', country_code: 'KE', currency: 'KES', flag: '🇰🇪' },
  { country_name: 'South Africa', country_code: 'ZA', currency: 'ZAR', flag: '🇿🇦' },
  { country_name: 'Philippines', country_code: 'PH', currency: 'PHP', flag: '🇵🇭' },
  { country_name: 'Thailand', country_code: 'TH', currency: 'THB', flag: '🇹🇭' },
  { country_name: 'Malaysia', country_code: 'MY', currency: 'MYR', flag: '🇲🇾' },
  { country_name: 'Indonesia', country_code: 'ID', currency: 'IDR', flag: '🇮🇩' },
  { country_name: 'Bangladesh', country_code: 'BD', currency: 'BDT', flag: '🇧🇩' },
  { country_name: 'Pakistan', country_code: 'PK', currency: 'PKR', flag: '🇵🇰' },
  { country_name: 'Sri Lanka', country_code: 'LK', currency: 'LKR', flag: '🇱🇰' },
  { country_name: 'Nepal', country_code: 'NP', currency: 'NPR', flag: '🇳🇵' },
  { country_name: 'Saudi Arabia', country_code: 'SA', currency: 'SAR', flag: '🇸🇦' },
  { country_name: 'Qatar', country_code: 'QA', currency: 'QAR', flag: '🇶🇦' },
  { country_name: 'Kuwait', country_code: 'KW', currency: 'KWD', flag: '🇰🇼' },
  { country_name: 'Bahrain', country_code: 'BH', currency: 'BHD', flag: '🇧🇭' },
  { country_name: 'Oman', country_code: 'OM', currency: 'OMR', flag: '🇴🇲' },
  { country_name: 'Egypt', country_code: 'EG', currency: 'EGP', flag: '🇪🇬' },
  { country_name: 'Turkey', country_code: 'TR', currency: 'TRY', flag: '🇹🇷' },
  { country_name: 'Russia', country_code: 'RU', currency: 'RUB', flag: '🇷🇺' },
  { country_name: 'Switzerland', country_code: 'CH', currency: 'CHF', flag: '🇨🇭' },
  { country_name: 'Sweden', country_code: 'SE', currency: 'SEK', flag: '🇸🇪' },
  { country_name: 'Norway', country_code: 'NO', currency: 'NOK', flag: '🇳🇴' },
  { country_name: 'New Zealand', country_code: 'NZ', currency: 'NZD', flag: '🇳🇿' },
  { country_name: 'Italy', country_code: 'IT', currency: 'EUR', flag: '🇮🇹' },
  { country_name: 'Spain', country_code: 'ES', currency: 'EUR', flag: '🇪🇸' },
  { country_name: 'Netherlands', country_code: 'NL', currency: 'EUR', flag: '🇳🇱' },
];

export default function CountrySearch({ label, value, onChange, placeholder }) {
  const [query, setQuery] = useState(value || '');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Sync external value
  useEffect(() => {
    if (value && value !== query) setQuery(value);
  }, [value]);

  // Filter countries client-side with fuzzy matching
  const filtered = useMemo(() => {
    if (!query || query === value) return COUNTRIES;
    const q = query.toLowerCase().trim();
    return COUNTRIES.filter(c =>
      c.country_name.toLowerCase().includes(q) ||
      c.country_code.toLowerCase().includes(q) ||
      c.currency.toLowerCase().includes(q)
    );
  }, [query, value]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
        setHighlightIdx(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectCountry = (c) => {
    const display = `${c.flag} ${c.country_name} — ${c.currency}`;
    setQuery(display);
    onChange(c);
    setIsOpen(false);
    setHighlightIdx(-1);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) return;
    const list = filtered;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx(prev => (prev + 1) % list.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx(prev => (prev - 1 + list.length) % list.length);
    } else if (e.key === 'Enter' && highlightIdx >= 0) {
      e.preventDefault();
      selectCountry(list[highlightIdx]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightIdx(-1);
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (listRef.current && highlightIdx >= 0) {
      const items = listRef.current.querySelectorAll('.country-item');
      if (items[highlightIdx]) {
        items[highlightIdx].scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightIdx]);

  return (
    <div className="form-group country-search-wrapper" ref={dropdownRef}>
      <label>{label}</label>
      <div className="country-input-container">
        <span className="country-search-icon">🔍</span>
        <input
          ref={inputRef}
          type="text"
          className="form-control country-input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setHighlightIdx(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Search country, code, or currency...'}
          autoComplete="off"
        />
        {query && (
          <button
            className="country-clear-btn"
            onClick={() => { setQuery(''); inputRef.current?.focus(); setIsOpen(true); }}
            type="button"
            aria-label="Clear"
          >
            ✕
          </button>
        )}
      </div>

      {isOpen && (
        <ul className="country-dropdown" ref={listRef}>
          {filtered.length === 0 ? (
            <li className="country-item no-results">No countries found</li>
          ) : (
            filtered.map((c, idx) => (
              <li
                key={c.country_code}
                className={`country-item ${idx === highlightIdx ? 'highlighted' : ''}`}
                onClick={() => selectCountry(c)}
                onMouseEnter={() => setHighlightIdx(idx)}
              >
                <span className="country-flag">{c.flag}</span>
                <span className="country-name">{c.country_name}</span>
                <span className="country-meta">
                  <span className="country-code-badge">{c.country_code}</span>
                  <span className="country-currency-badge">{c.currency}</span>
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

// Export the list for use in other components
export { COUNTRIES };
