import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Mic,
  MicOff,
  X,
  Clock,
  Package,
  Store,
  ShoppingBag,
  AlertTriangle,
  Wallet,
  Plus,
  LayoutDashboard,
  ChevronDown,
  ChevronUp,
  MoreVertical,
  Phone,
  MapPin,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi, clientApi } from '../../services/api/endpoints';
import { useDebounce } from '../../hooks/useDebounce';
import { useRecentSearches } from '../../hooks/useRecentSearches';
import { useAuth } from '../../context/AuthContext';
import { CACHE_KEYS, CACHE_TTL_MS } from '../../constants';
import { getCacheEntry, setCacheEntry } from '../../services/cache/cacheService';
import { BrandLogo, EntityImage, StatusBadge, EmptyState } from '../../components/common/UIComponents';
import { SuggestionSkeleton, ProductGridSkeleton } from '../../components/loaders/Skeletons';
import { formatCurrency } from '../../utils/format';

export function SearchPage() {
  const navigate = useNavigate();
  const { canViewAnalytics } = useAuth();
  const { searches, addSearch, removeSearch, clearSearches } = useRecentSearches();

  const [mode, setMode] = useState('products'); // products default!
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [isListening, setIsListening] = useState(false);

  const [suggestions, setSuggestions] = useState([]);
  const [sugLoading, setSugLoading] = useState(false);
  const [sugError, setSugError] = useState('');

  const [results, setResults] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [filterChip, setFilterChip] = useState('all');
  const [visibleCount, setVisibleCount] = useState(12);

  const debouncedQuery = useDebounce(query, 280);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowDropdown(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch dynamic suggestions (with cache-first fallback)
  useEffect(() => {
    if (!showDropdown) return;
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      return;
    }

    let cancelled = false;
    async function loadSuggestions() {
      // Instant local filter from cache if available
      const cacheKey = mode === 'products' ? CACHE_KEYS.PRODUCTS : CACHE_KEYS.CLIENTS;
      const cached = getCacheEntry(cacheKey);
      if (cached?.data && Array.isArray(cached.data)) {
        const qLower = trimmed.toLowerCase();
        const instant = cached.data
          .filter((item) => {
            if (mode === 'products') {
              return (
                String(item.product_name || '').toLowerCase().includes(qLower) ||
                String(item.product_code || '').toLowerCase().includes(qLower) ||
                String(item.brand_name || '').toLowerCase().includes(qLower) ||
                String(item.category || '').toLowerCase().includes(qLower)
              );
            }
            return (
              String(item.shop_name || '').toLowerCase().includes(qLower) ||
              String(item.owner_name || '').toLowerCase().includes(qLower) ||
              String(item.mobile_number || '').toLowerCase().includes(qLower) ||
              String(item.area || '').toLowerCase().includes(qLower)
            );
          })
          .slice(0, 8);
        setSuggestions(instant);
      } else {
        setSugLoading(true);
      }
      setSugError('');

      try {
        const res =
          mode === 'products'
            ? await productApi.search(trimmed, 8)
            : await clientApi.search(trimmed, 8);
        if (!cancelled) {
          setSuggestions(res?.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setSugError(err.message || 'Search temporarily unavailable');
        }
      } finally {
        if (!cancelled) setSugLoading(false);
      }
    }

    loadSuggestions();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, mode, showDropdown]);

  const executeSearch = async (searchText, searchMode = mode) => {
    const trimmed = String(searchText ?? query).trim();
    setShowDropdown(false);
    setSubmittedQuery(trimmed);
    setHasSearched(true);
    setResultsLoading(true);
    setVisibleCount(12);
    setFilterChip('all');
    if (trimmed) addSearch(trimmed, searchMode);

    try {
      const res =
        searchMode === 'products'
          ? await productApi.getAll({ query: trimmed, status: 'all' })
          : await clientApi.getAll({ query: trimmed, status: 'all' });
      const items = res?.data?.items || res?.data || [];
      setResults(items);
      if (!trimmed) {
        setCacheEntry(
          searchMode === 'products' ? CACHE_KEYS.PRODUCTS : CACHE_KEYS.CLIENTS,
          items,
          CACHE_TTL_MS.MEDIUM
        );
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load search results');
    } finally {
      setResultsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setShowDropdown(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeSearch(query, mode);
    }
  };

  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice search is not supported in this browser.');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      toast.error('Could not capture voice. Please try again.');
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuery(transcript);
        executeSearch(transcript, mode);
      }
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const recentForMode = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return searches
      .filter((s) => s.mode === mode)
      .filter((s) => !qLower || s.query.toLowerCase().includes(qLower))
      .slice(0, 4);
  }, [searches, mode, query]);

  const filteredResults = useMemo(() => {
    if (filterChip === 'all') return results;
    if (mode === 'products') {
      if (filterChip === 'low_stock') {
        return results.filter((p) => Number(p.stock_quantity) > 0 && Number(p.stock_quantity) <= Number(p.minimum_stock));
      }
      if (filterChip === 'out_of_stock') {
        return results.filter((p) => Number(p.stock_quantity) <= 0);
      }
      if (filterChip === 'in_stock') {
        return results.filter((p) => Number(p.stock_quantity) > Number(p.minimum_stock));
      }
    } else {
      if (filterChip === 'pending') return results.filter((c) => Number(c.pending_amount) > 0);
      if (filterChip === 'paid') return results.filter((c) => c.payment_status === 'Paid');
      if (filterChip === 'active') return results.filter((c) => Boolean(c.status));
    }
    return results;
  }, [results, filterChip, mode]);

  const displayedResults = filteredResults.slice(0, visibleCount);

  return (
    <div ref={containerRef} className={`transition-all ${hasSearched ? 'pt-2' : 'pt-6 sm:pt-14 md:pt-20'}`}>
      {/* Top Right Quick Menu */}
      <div className="flex items-center justify-end gap-2 mb-4 sm:mb-6">
        {canViewAnalytics && (
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-1.5 text-xs font-semibold text-sand-700 hover:bg-sand-100 transition dark:bg-[#1d1a17] dark:text-stone-300"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-brand-500" />
            Dashboard
          </Link>
        )}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="rounded-full border bg-white p-2 text-sand-700 hover:bg-sand-100 dark:bg-[#1d1a17] dark:text-stone-300"
            aria-label="More options"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-2xl border bg-white p-1.5 shadow-xl z-40 dark:bg-[#1d1a17]">
              <Link to="/clients" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]">
                Clients Master
              </Link>
              <Link to="/products" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]">
                Products Master
              </Link>
              <Link to="/orders" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]">
                Orders Master
              </Link>
              <Link to="/payments" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-[#2a2520]">
                Payment Ledger
              </Link>
              {searches.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearSearches();
                    setMenuOpen(false);
                    toast.success('Recent search history cleared');
                  }}
                  className="w-full text-left rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  Clear Recent Searches
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Centered Hero Search Section */}
      <div className={`mx-auto transition-all ${hasSearched ? 'max-w-4xl' : 'max-w-2xl text-center'}`}>
        {!hasSearched && (
          <div className="mb-6 flex flex-col items-center">
            <BrandLogo size="lg" />
            <p className="mt-2 text-sm text-sand-700/75 dark:text-stone-400">
              Search products, SKU codes, retail shops, owners & areas instantly
            </p>
          </div>
        )}

        {/* Search Mode Toggle */}
        <div className={`inline-flex rounded-full border bg-white p-1 shadow-xs mb-4 dark:bg-[#1d1a17] ${hasSearched ? '' : 'mx-auto'}`}>
          <button
            type="button"
            onClick={() => {
              setMode('products');
              setResults([]);
              setHasSearched(false);
              setExpandedId(null);
              inputRef.current?.focus();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              mode === 'products'
                ? 'bg-brand-500 text-white shadow-sm'
                : 'text-sand-700 hover:bg-sand-100 dark:text-stone-300 dark:hover:bg-[#2a2520]'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Products
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('clients');
              setResults([]);
              setHasSearched(false);
              setExpandedId(null);
              inputRef.current?.focus();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              mode === 'clients'
                ? 'bg-brand-500 text-white shadow-sm'
                : 'text-sand-700 hover:bg-sand-100 dark:text-stone-300 dark:hover:bg-[#2a2520]'
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            Clients
          </button>
        </div>

        {/* Search Bar + Autocomplete */}
        <div className="relative text-left">
          <div className="flex items-center rounded-full border-2 border-sand-200 bg-white px-4 py-2.5 sm:py-3 shadow-md shadow-sand-900/5 transition focus-within:border-brand-400 focus-within:shadow-lg focus-within:shadow-brand-500/10 dark:border-[#342e29] dark:bg-[#1d1a17]">
            <Search className="h-5 w-5 text-sand-700/60 dark:text-stone-400 shrink-0 mr-3" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setShowDropdown(true)}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                if (!next.trim()) {
                  setSuggestions([]);
                  setSugLoading(false);
                  setSugError('');
                }
                setShowDropdown(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder={
                mode === 'products'
                  ? 'Search toys, dolls, clay products, SKU or brand…'
                  : 'Search shop name, owner, mobile or area…'
              }
              className="flex-1 bg-transparent text-sm sm:text-base outline-none placeholder:text-sand-700/50 dark:placeholder:text-stone-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSuggestions([]);
                  inputRef.current?.focus();
                }}
                className="rounded-full p-1.5 text-sand-700/60 hover:bg-sand-100 dark:text-stone-400 dark:hover:bg-[#2a2520]"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleVoiceSearch}
              className={`ml-1 rounded-full p-2 transition ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'text-sand-700/70 hover:bg-sand-100 dark:text-stone-300 dark:hover:bg-[#2a2520]'
              }`}
              title="Voice Search"
              aria-label="Voice Search"
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => executeSearch(query, mode)}
              className="ml-1.5 hidden sm:inline-flex items-center rounded-full bg-brand-500 px-5 py-2 text-xs font-bold text-white hover:bg-brand-600 transition"
            >
              Search
            </button>
          </div>

          {/* Dynamic Autocomplete Dropdown */}
          {showDropdown && (recentForMode.length > 0 || query.trim()) && (
            <div className="absolute left-0 right-0 mt-2 overflow-hidden rounded-2xl border bg-white shadow-2xl z-30 dark:bg-[#1d1a17]">
              {/* Priority 1: Recent searches */}
              {recentForMode.length > 0 && (
                <div className="border-b">
                  <div className="flex items-center justify-between px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-sand-700/60 dark:text-stone-400">
                    <span>Recent {mode} searches</span>
                    <button
                      type="button"
                      onClick={clearSearches}
                      className="text-brand-500 hover:underline normal-case font-semibold"
                    >
                      Clear
                    </button>
                  </div>
                  {recentForMode.map((item) => (
                    <div
                      key={`${item.mode}-${item.query}`}
                      className="flex items-center justify-between px-4 py-2.5 hover:bg-sand-50 dark:hover:bg-[#26221e] cursor-pointer"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setQuery(item.query);
                          executeSearch(item.query, mode);
                        }}
                        className="flex flex-1 items-center gap-3 text-left text-sm"
                      >
                        <Clock className="h-4 w-4 text-sand-700/50 dark:text-stone-500 shrink-0" />
                        <span className="truncate font-medium">{item.query}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSearch(item.query, item.mode)}
                        className="p-1 text-sand-700/40 hover:text-rose-500"
                        aria-label="Remove recent search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Priority 2: Live DB Suggestions */}
              {query.trim() && (
                <div>
                  {sugLoading && suggestions.length === 0 ? (
                    <SuggestionSkeleton count={3} />
                  ) : sugError && suggestions.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-rose-600 dark:text-rose-400">{sugError}</div>
                  ) : suggestions.length > 0 ? (
                    <div className="divide-y divide-sand-100 dark:divide-[#2a2520]">
                      {suggestions.map((item) => {
                        const id = mode === 'products' ? item.product_id : item.client_id;
                        const isExpanded = expandedId === `${mode}-${id}`;
                        if (mode === 'products') {
                          const stock = Number(item.stock_quantity || 0);
                          const minStock = Number(item.minimum_stock || 0);
                          const stockStatus = stock <= 0 ? 'Out of Stock' : stock <= minStock ? 'Low Stock' : 'In Stock';
                          return (
                            <div key={id} className="hover:bg-sand-50 dark:hover:bg-[#26221e]">
                              <div className="flex items-center gap-3 px-4 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    addSearch(query, 'products');
                                    navigate(`/products/${id}`);
                                  }}
                                  className="flex flex-1 items-center gap-3 min-w-0 text-left"
                                >
                                  <EntityImage
                                    src={item.product_image}
                                    alt={item.product_name}
                                    type="product"
                                    className="h-10 w-10 rounded-xl shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm font-bold text-sand-900 dark:text-white">
                                      {item.product_name}
                                    </div>
                                    <div className="text-xs text-sand-700/75 dark:text-stone-400">
                                      {item.product_code} • {formatCurrency(item.selling_price)} • Stock: {stock}
                                    </div>
                                  </div>
                                  <StatusBadge status={stockStatus} className="hidden sm:inline-flex" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setExpandedId(isExpanded ? null : `${mode}-${id}`)}
                                  className="rounded-lg p-1.5 text-sand-700/60 hover:bg-sand-200/60 dark:hover:bg-[#332e29]"
                                  aria-label="Toggle product details"
                                >
                                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                </button>
                              </div>
                              {isExpanded && (
                                <div className="px-4 pb-3 pt-0 text-xs text-sand-700 dark:text-stone-300 flex flex-wrap gap-x-4 gap-y-1 bg-sand-50/70 dark:bg-[#221e1a]">
                                  <span>Category: <strong>{item.category || '—'}</strong></span>
                                  <span>Brand: <strong>{item.brand_name || '—'}</strong></span>
                                  <span>MRP: <strong>{formatCurrency(item.mrp)}</strong></span>
                                  <span>Unit: <strong>{item.unit}</strong></span>
                                </div>
                              )}
                            </div>
                          );
                        }

                        // Client suggestion
                        return (
                          <div key={id} className="hover:bg-sand-50 dark:hover:bg-[#26221e]">
                            <div className="flex items-center gap-3 px-4 py-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  addSearch(query, 'clients');
                                  navigate(`/clients/${id}`);
                                }}
                                className="flex flex-1 items-center gap-3 min-w-0 text-left"
                              >
                                <EntityImage
                                  src={item.shop_image}
                                  alt={item.shop_name}
                                  type="client"
                                  className="h-10 w-10 rounded-xl shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-bold text-sand-900 dark:text-white">
                                    {item.shop_name}
                                  </div>
                                  <div className="text-xs text-sand-700/75 dark:text-stone-400">
                                    {item.owner_name} • {item.area || item.city || '—'} • {item.mobile_number}
                                  </div>
                                </div>
                                <StatusBadge status={item.payment_status} className="hidden sm:inline-flex" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setExpandedId(isExpanded ? null : `${mode}-${id}`)}
                                className="rounded-lg p-1.5 text-sand-700/60 hover:bg-sand-200/60 dark:hover:bg-[#332e29]"
                                aria-label="Toggle client details"
                              >
                                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                              </button>
                            </div>
                            {isExpanded && (
                              <div className="px-4 pb-3 pt-0 text-xs text-sand-700 dark:text-stone-300 flex flex-wrap gap-x-4 gap-y-1 bg-sand-50/70 dark:bg-[#221e1a]">
                                <span>Lifetime: <strong>{formatCurrency(item.total_amount)}</strong></span>
                                <span className="text-rose-600 dark:text-rose-400">Pending: <strong>{formatCurrency(item.pending_amount)}</strong></span>
                                <span>City: <strong>{item.city || '—'}</strong></span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => executeSearch(query, mode)}
                        className="w-full px-4 py-2.5 text-center text-xs font-bold text-brand-600 hover:bg-brand-50/60 dark:text-brand-300 dark:hover:bg-brand-900/20"
                      >
                        View all results for “{query.trim()}”
                      </button>
                    </div>
                  ) : (
                    <div className="px-4 py-4 text-center text-xs text-sand-700/70 dark:text-stone-400">
                      No matching {mode} found for “{query.trim()}”. Press Enter to search all.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Action Chips */}
        <div className={`mt-5 flex flex-wrap gap-2 ${hasSearched ? '' : 'justify-center'}`}>
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-600 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            New Order
          </Link>
          <Link
            to="/clients/new"
            className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-2 text-xs font-semibold text-sand-700 hover:bg-sand-100 transition dark:bg-[#1d1a17] dark:text-stone-200"
          >
            <Store className="h-3.5 w-3.5 text-sage-500" />
            Add Client
          </Link>
          <Link
            to="/clients?pending=true"
            className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-2 text-xs font-semibold text-sand-700 hover:bg-sand-100 transition dark:bg-[#1d1a17] dark:text-stone-200"
          >
            <Wallet className="h-3.5 w-3.5 text-rose-500" />
            Pending Payments
          </Link>
          <Link
            to="/products?stock=low"
            className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-2 text-xs font-semibold text-sand-700 hover:bg-sand-100 transition dark:bg-[#1d1a17] dark:text-stone-200"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Low Stock Products
          </Link>
        </div>
      </div>

      {/* Full Search Results View */}
      {hasSearched && (
        <div className="mx-auto max-w-4xl mt-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div className="text-xs text-sand-700/80 dark:text-stone-400">
              Showing <strong className="text-sand-900 dark:text-white">{filteredResults.length}</strong>{' '}
              {mode} result{filteredResults.length !== 1 ? 's' : ''}
              {submittedQuery ? (
                <>
                  {' '}for “<strong className="text-sand-900 dark:text-white">{submittedQuery}</strong>”
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(mode === 'products'
                ? [
                    { key: 'all', label: 'All' },
                    { key: 'in_stock', label: 'In Stock' },
                    { key: 'low_stock', label: 'Low Stock' },
                    { key: 'out_of_stock', label: 'Out of Stock' },
                  ]
                : [
                    { key: 'all', label: 'All' },
                    { key: 'pending', label: 'Pending Dues' },
                    { key: 'paid', label: 'Paid' },
                    { key: 'active', label: 'Active' },
                  ]
              ).map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFilterChip(chip.key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    filterChip === chip.key
                      ? 'bg-sand-900 text-white dark:bg-brand-500'
                      : 'border bg-white text-sand-700 hover:bg-sand-100 dark:bg-[#1d1a17] dark:text-stone-300'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {resultsLoading ? (
            <ProductGridSkeleton count={6} />
          ) : displayedResults.length === 0 ? (
            <EmptyState
              icon={Search}
              title={`No ${mode} matched your search`}
              description="Try a different keyword, check your spelling, or clear the filters."
              action={
                <Link
                  to={mode === 'products' ? '/products/new' : '/clients/new'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New {mode === 'products' ? 'Product' : 'Client'}
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {displayedResults.map((item) => {
                  if (mode === 'products') {
                    const stock = Number(item.stock_quantity || 0);
                    const min = Number(item.minimum_stock || 0);
                    const stockLabel = stock <= 0 ? 'Out of Stock' : stock <= min ? 'Low Stock' : 'In Stock';
                    return (
                      <Link
                        key={item.product_id}
                        to={`/products/${item.product_id}`}
                        className="flex gap-3.5 rounded-2xl border bg-white p-3.5 hover:border-brand-300 hover:shadow-md transition dark:bg-[#1d1a17]"
                      >
                        <EntityImage
                          src={item.product_image}
                          alt={item.product_name}
                          type="product"
                          className="h-20 w-20 rounded-xl shrink-0"
                        />
                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="truncate text-sm font-bold text-sand-900 dark:text-white">
                                {item.product_name}
                              </h3>
                              <StatusBadge status={stockLabel} className="text-[10px] px-2 py-0" />
                            </div>
                            <div className="text-xs text-sand-700/70 dark:text-stone-400 mt-0.5">
                              {item.product_code} • {item.category || 'General'}
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-base font-extrabold text-brand-600 dark:text-brand-300">
                              {formatCurrency(item.selling_price)}
                            </span>
                            <span className="text-xs font-medium text-sand-700 dark:text-stone-300">
                              {stock} {item.unit || 'pcs'}
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  }

                  return (
                    <Link
                      key={item.client_id}
                      to={`/clients/${item.client_id}`}
                      className="flex gap-3.5 rounded-2xl border bg-white p-3.5 hover:border-brand-300 hover:shadow-md transition dark:bg-[#1d1a17]"
                    >
                      <EntityImage
                        src={item.shop_image}
                        alt={item.shop_name}
                        type="client"
                        className="h-16 w-16 rounded-xl shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-bold text-sand-900 dark:text-white">
                            {item.shop_name}
                          </h3>
                          <StatusBadge status={item.payment_status} className="text-[10px] px-2 py-0" />
                        </div>
                        <div className="text-xs text-sand-700/80 dark:text-stone-300 mt-0.5">
                          {item.owner_name}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-sand-700/70 dark:text-stone-400">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {item.mobile_number}
                          </span>
                          {item.area && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {item.area}
                            </span>
                          )}
                        </div>
                        {Number(item.pending_amount || 0) > 0 && (
                          <div className="mt-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                            Pending: {formatCurrency(item.pending_amount)}
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>

              {filteredResults.length > visibleCount && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 12)}
                    className="rounded-full border bg-white px-6 py-2 text-xs font-bold hover:bg-sand-100 dark:bg-[#1d1a17]"
                  >
                    Load More ({filteredResults.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Helpful bottom shortcut strip when landing empty */}
      {!hasSearched && (
        <div className="mx-auto max-w-2xl mt-12 grid grid-cols-3 gap-3 text-center">
          <Link to="/clients" className="rounded-2xl border bg-white/80 p-4 hover:border-brand-300 hover:shadow-sm transition dark:bg-[#1d1a17]">
            <Store className="h-5 w-5 mx-auto text-sage-500 mb-1.5" />
            <div className="text-xs font-bold">Clients</div>
          </Link>
          <Link to="/products" className="rounded-2xl border bg-white/80 p-4 hover:border-brand-300 hover:shadow-sm transition dark:bg-[#1d1a17]">
            <Package className="h-5 w-5 mx-auto text-amber-500 mb-1.5" />
            <div className="text-xs font-bold">Catalogue</div>
          </Link>
          <Link to="/orders" className="rounded-2xl border bg-white/80 p-4 hover:border-brand-300 hover:shadow-sm transition dark:bg-[#1d1a17]">
            <ShoppingBag className="h-5 w-5 mx-auto text-brand-500 mb-1.5" />
            <div className="text-xs font-bold">Orders</div>
          </Link>
        </div>
      )}
    </div>
  );
}
