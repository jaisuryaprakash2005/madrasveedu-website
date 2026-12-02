import { useState, useRef, useEffect, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { BUDGETS_RENT, BUDGETS_SALE, CITIES, CITY_LOCALITIES, PROPERTY_TYPES } from '../lib/constants'
import { toQuery } from '../lib/api'
import { Building2, Home, MapPin } from './DetailIcons'

const TABS = [
  { key: 'buy', label: 'Buy', params: { listingType: 'sale' } },
  { key: 'rent', label: 'Rent', params: { listingType: 'rent' } },
  { key: 'commercial', label: 'Commercial', params: { propertyType: 'commercial_office,commercial_shop' } },
  { key: 'plots', label: 'Plots / Land', params: { propertyType: 'plot', listingType: 'sale' } },
] as const

function TabIcon({ tabKey }: { tabKey: (typeof TABS)[number]['key'] }) {
  if (tabKey === 'buy') return <Home size={14} />
  if (tabKey === 'commercial') return <Building2 size={14} />
  if (tabKey === 'plots') return <MapPin size={14} />
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  )
}

/** Highlights matching text within city name */
function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <span>{text}</span>
  const q = query.trim()
  const idx = text.toLowerCase().indexOf(q.toLowerCase())
  if (idx === -1) return <span>{text}</span>
  const before = text.slice(0, idx)
  const match = text.slice(idx, idx + q.length)
  const after = text.slice(idx + q.length)
  return (
    <span>
      {before}
      <strong style={{ color: 'var(--red)', textDecoration: 'underline' }}>{match}</strong>
      {after}
    </span>
  )
}

export default function SearchBox() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('buy')

  // City search & selection
  const [citySearch, setCitySearch] = useState('')
  const [selectedCity, setSelectedCity] = useState<string>('')
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const cityRef = useRef<HTMLDivElement>(null)

  // Locality input
  const [localityText, setLocalityText] = useState('')
  const localityInputRef = useRef<HTMLInputElement>(null)

  const [type, setType] = useState('')
  const [budget, setBudget] = useState('')

  const budgets = tab === 'rent' ? BUDGETS_RENT : BUDGETS_SALE
  const active = TABS.find((t) => t.key === tab)!

  // Filter and sort cities based on query (prefix matches first, then substring matches)
  const cleanQ = citySearch.trim().toLowerCase()
  const filteredCities = (cleanQ
    ? CITIES.filter((c) => c.toLowerCase().includes(cleanQ)).sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(cleanQ)
        const bStarts = b.toLowerCase().startsWith(cleanQ)
        if (aStarts && !bStarts) return -1
        if (!aStarts && bStarts) return 1
        return a.localeCompare(b)
      })
    : [...CITIES]
  )

  // Reset highlighted index when results change
  useEffect(() => {
    setHighlightedIndex(0)
  }, [citySearch])

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setCityDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleSelectCity(city: string) {
    setSelectedCity(city)
    setCitySearch(city)
    setCityDropdownOpen(false)
    setLocalityText('')
    // Focus locality bar automatically
    setTimeout(() => {
      localityInputRef.current?.focus()
    }, 60)
  }

  function handleClearCity(e: React.MouseEvent) {
    e.stopPropagation()
    setSelectedCity('')
    setCitySearch('')
    setLocalityText('')
    setCityDropdownOpen(true)
  }

  function handleCityKeyDown(e: React.KeyboardEvent) {
    if (!cityDropdownOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setCityDropdownOpen(true)
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev + 1 < filteredCities.length ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : filteredCities.length - 1))
    } else if (e.key === 'Enter') {
      if (filteredCities.length > 0) {
        e.preventDefault()
        handleSelectCity(filteredCities[highlightedIndex] || filteredCities[0])
      }
    } else if (e.key === 'Escape') {
      setCityDropdownOpen(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const b = budgets[Number(budget)]
    const availableLocalities = selectedCity ? (CITY_LOCALITIES[selectedCity] || []) : []
    const matchedLocality = availableLocalities.find(
      (l) => l.toLowerCase() === localityText.trim().toLowerCase()
    )

    const params: Record<string, string | number | undefined> = {
      ...active.params,
      ...(selectedCity ? { city: selectedCity } : {}),
      ...(type ? { propertyType: type } : {}),
      ...(matchedLocality ? { locality: matchedLocality } : (localityText.trim() ? { q: localityText.trim() } : {})),
      minPrice: budget !== '' ? b?.min : undefined,
      maxPrice: budget !== '' ? b?.max : undefined,
    }
    navigate(`/properties${toQuery(params)}`)
  }

  const currentLocalities = selectedCity ? (CITY_LOCALITIES[selectedCity] || []) : []
  const sampleLocalities = currentLocalities.length
    ? currentLocalities.slice(0, 3).join(', ') + '...'
    : 'locality, landmark or project'

  return (
    <form className="search-box" onSubmit={submit}>
      <div className="search-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            type="button"
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? 'active' : ''}
            onClick={() => {
              setTab(t.key)
              setBudget('')
              setType('')
            }}
          >
            <TabIcon tabKey={t.key} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="search-row">
        {/* Step 1: City Search with Live Filter & Dropdown */}
        <div
          className={`search-field search-field-city ${selectedCity ? 'is-selected' : 'grow'}`}
          ref={cityRef}
        >
          {selectedCity ? (
            <div
              className="city-selected-btn"
              onClick={() => setCityDropdownOpen((prev) => !prev)}
              title="Click to change city"
            >
              <span className="city-btn-label">
                <span className="city-pin">📍</span> {selectedCity}
              </span>
              <button
                type="button"
                className="city-clear-btn"
                onClick={handleClearCity}
                aria-label="Change city"
                title="Change city"
              >
                ✕
              </button>
            </div>
          ) : (
            <>
              <span className="search-icon" aria-hidden>📍</span>
              <input
                value={citySearch}
                onChange={(e) => {
                  setCitySearch(e.target.value)
                  setCityDropdownOpen(true)
                }}
                onFocus={() => setCityDropdownOpen(true)}
                onKeyDown={handleCityKeyDown}
                placeholder="Search city (e.g. Chennai, Coimbatore...)"
                aria-label="Search city"
                autoComplete="off"
              />
              <span className="city-chevron" onClick={() => setCityDropdownOpen((p) => !p)}>▾</span>
            </>
          )}

          {/* City Dropdown Menu */}
          {cityDropdownOpen && (
            <div className="city-dropdown-menu" role="listbox">
              <div className="city-dropdown-header">
                {cleanQ ? `Cities matching "${citySearch}"` : 'Popular Cities'}
              </div>
              {filteredCities.length === 0 ? (
                <div className="city-dropdown-empty">
                  No cities found matching &quot;{citySearch}&quot;
                </div>
              ) : (
                filteredCities.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    className={`city-dropdown-item ${selectedCity === c || highlightedIndex === i ? 'active' : ''}`}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      handleSelectCity(c)
                    }}
                    onMouseEnter={() => setHighlightedIndex(i)}
                  >
                    <span>
                      <span className="city-item-icon">🏙️</span>
                      <HighlightMatch text={c} query={citySearch} />
                    </span>
                    <span className="city-dropdown-state">
                      {c === 'Bangalore' ? 'Karnataka' : c === 'Puducherry' ? 'UT' : 'Tamil Nadu'}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Step 2: Locality Bar — only visible once a City is selected */}
        {selectedCity && (
          <div className="search-field grow locality-appear">
            <span className="search-icon" aria-hidden>🔍</span>
            <input
              ref={localityInputRef}
              list="mv-city-localities"
              value={localityText}
              onChange={(e) => setLocalityText(e.target.value)}
              placeholder={`Search locality in ${selectedCity} (${sampleLocalities})`}
              aria-label={`Locality or landmark in ${selectedCity}`}
            />
            <datalist id="mv-city-localities">
              {currentLocalities.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </div>
        )}

        {/* Property Type Filter */}
        {(tab === 'buy' || tab === 'rent') && (
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Property type">
            <option value="">All Residential</option>
            {PROPERTY_TYPES.filter(
              (t) => !t.value.startsWith('commercial') && (tab === 'buy' || t.value !== 'plot')
            ).map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        )}

        {/* Budget Filter */}
        <select value={budget} onChange={(e) => setBudget(e.target.value)} aria-label="Budget">
          <option value="">Any Budget</option>
          {budgets.map((b, i) => (
            <option key={b.label} value={i}>{b.label}</option>
          ))}
        </select>

        {/* Search Button */}
        <button className="btn btn-primary btn-search" type="submit">
          Search
        </button>
      </div>
    </form>
  )
}
