"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Clock,
  Layers,
  Tag,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import Image from "next/image";
import { useGetEventBySlug } from "@/lib/api/gen/hooks/eventsController/useGetEventBySlug";
import { useSearch } from "@/lib/api/gen/hooks/searchController/useSearch";
import { cn } from "@/lib/utils";

const TRENDING_PILLS = [
  "Trump",
  "Bitcoin",
  "Super Bowl",
  "Fed Rate",
  "Election",
  "Ethereum",
  "World Cup",
  "AI Stocks",
];
const RECENTS_KEY = "vezta-recent-searches";
const MAX_RECENTS = 5;

function getStoredRecents(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(RECENTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveRecent(term: string) {
  const recents = getStoredRecents().filter((t) => t !== term);
  recents.unshift(term);
  localStorage.setItem(
    RECENTS_KEY,
    JSON.stringify(recents.slice(0, MAX_RECENTS)),
  );
}

function removeRecent(term: string) {
  const recents = getStoredRecents().filter((t) => t !== term);
  localStorage.setItem(RECENTS_KEY, JSON.stringify(recents));
}

type SearchResult = {
  type: string;
  id: string;
  slug?: string;
  title: string;
  category?: string;
  source?: string;
  yesPrice?: number;
  volume24h?: number;
  imageUrl?: string;
  marketCount?: number;
  nickname?: string;
  relevanceScore?: number;
};

function MarketItem({
  market,
  query,
  navigateTo,
}: {
  market: SearchResult;
  query: string;
  navigateTo: (href: string, term?: string) => void;
}) {
  return (
    <button
      onClick={() => navigateTo(`/market/${market.slug}`, query)}
      className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary transition-all group border border-transparent hover:border-border text-left w-full"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {market.imageUrl ? (
          <Image
            src={market.imageUrl}
            alt={market.title}
            width={24}
            height={24}
            className="rounded-full shrink-0 object-cover w-6 h-6"
            unoptimized
          />
        ) : (
          <div className="w-6 h-6 rounded-full bg-muted shrink-0 flex items-center justify-center">
            <Layers className="h-3 w-3 text-muted-foreground" />
          </div>
        )}
        <span className="text-[15px] font-medium text-foreground truncate group-hover:text-primary transition-colors">
          {market.title}
        </span>
        {market.category && (
          <div className="px-2 py-0.5 rounded-md bg-secondary text-[10px] font-bold text-muted-foreground uppercase tracking-[0.5px] shrink-0">
            {market.category}
          </div>
        )}
        {market.source === "polymarket" ? (
          <div className="w-4 h-4 rounded-[3px] overflow-hidden shrink-0">
            <Image
              src="/polymarket/logos/icon-blue.svg"
              alt="PM"
              width={16}
              height={16}
              className="object-cover"
            />
          </div>
        ) : market.source === "kalshi" ? (
          <div className="w-4 h-4 rounded-[3px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center shrink-0 overflow-hidden">
            <Image
              src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
              alt="KL"
              width={10}
              height={7}
              className="object-contain"
            />
          </div>
        ) : null}
      </div>
      <span className="text-sm font-bold font-mono text-success ml-4 shrink-0">
        {((market.yesPrice ?? 0.5) * 100).toFixed(0)}%
      </span>
    </button>
  );
}

function EventItem({
  event,
  query,
  navigateTo,
}: {
  event: SearchResult;
  query: string;
  navigateTo: (href: string, term?: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { data: eventDetail, isLoading } = useGetEventBySlug(event.slug!, {
    query: { enabled: isExpanded && !!event.slug },
  });

  return (
    <div className="flex flex-col gap-0.5">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={cn(
          "flex items-center justify-between p-3 rounded-lg hover:bg-secondary transition-all group border text-left w-full",
          isExpanded
            ? "bg-secondary/50 border-border"
            : "border-transparent hover:border-border",
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {event.imageUrl ? (
            <Image
              src={event.imageUrl}
              alt={event.title}
              width={24}
              height={24}
              className="rounded-full shrink-0 object-cover w-6 h-6"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-muted shrink-0 flex items-center justify-center">
              <Layers className="h-3 w-3 text-muted-foreground" />
            </div>
          )}
          <span className="text-[15px] font-medium text-foreground truncate group-hover:text-primary transition-colors">
            {event.title}
          </span>
          {event.category && (
            <div className="px-2 py-0.5 rounded-md bg-secondary text-[10px] font-bold text-muted-foreground uppercase tracking-[0.5px] shrink-0">
              {event.category}
            </div>
          )}
          {event.source === "polymarket" ? (
            <div className="w-4 h-4 rounded-[3px] overflow-hidden shrink-0">
              <Image
                src="/polymarket/logos/icon-blue.svg"
                alt="PM"
                width={16}
                height={16}
                className="object-cover"
              />
            </div>
          ) : event.source === "kalshi" ? (
            <div className="w-4 h-4 rounded-[3px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center shrink-0 overflow-hidden">
              <Image
                src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                alt="KL"
                width={10}
                height={7}
                className="object-contain"
              />
            </div>
          ) : null}
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-4">
          {event.marketCount != null && (
            <span className="text-xs font-mono text-muted-foreground">
              {event.marketCount} market{event.marketCount !== 1 ? "s" : ""}
            </span>
          )}
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="pl-[52px] pr-3 py-2 flex flex-col gap-1">
          {isLoading && (
            <div className="p-3 text-xs font-medium text-muted-foreground animate-pulse">
              Loading markets...
            </div>
          )}
          {eventDetail?.markets?.map((market) => (
            <button
              key={market.id}
              onClick={() => navigateTo(`/market/${market.slug}`, query)}
              className="flex items-center justify-between p-2.5 rounded-md hover:bg-secondary transition-all group border border-transparent hover:border-border w-full text-left"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {market.imageUrl && (
                  <Image
                    src={market.imageUrl}
                    alt={market.title}
                    width={20}
                    height={20}
                    className="rounded-full shrink-0 object-cover w-5 h-5 opacity-70 group-hover:opacity-100 transition-opacity"
                  />
                )}
                <span className="text-[13px] font-medium text-muted-foreground group-hover:text-foreground truncate flex-1 transition-colors">
                  {market.title}
                </span>
                {market.source === "polymarket" ? (
                  <div className="w-3.5 h-3.5 rounded-[2px] overflow-hidden shrink-0 opacity-50 group-hover:opacity-100 transition-opacity">
                    <Image
                      src="/polymarket/logos/icon-blue.svg"
                      alt="PM"
                      width={14}
                      height={14}
                      className="object-cover"
                    />
                  </div>
                ) : market.source === "kalshi" ? (
                  <div className="w-3.5 h-3.5 rounded-[2px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center shrink-0 opacity-50 group-hover:opacity-100 transition-opacity overflow-hidden">
                    <Image
                      src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                      alt="KL"
                      width={8}
                      height={6}
                      className="object-contain"
                    />
                  </div>
                ) : null}
              </div>
              <span className="text-sm font-bold font-mono text-success ml-4 shrink-0">
                {((market.yesPrice ?? 0.5) * 100).toFixed(0)}%
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// 150ms debounce keeps the typing experience snappy without firing a backend
// query on every keystroke. Tuned in sync with the spec for item 14.
const SEARCH_DEBOUNCE_MS = 150;

export function SearchOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  // Debounced mirror of `query` — this is what we send to the backend so we
  // don't hammer the API while the user is still typing.
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [recents, setRecents] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [query]);

  const trimmedDebounced = debouncedQuery.trim();
  const trimmedLive = query.trim();

  const { data: searchData, isFetching } = useSearch(
    { q: trimmedDebounced },
    { query: { enabled: trimmedDebounced.length >= 2 } },
  );
  const isSearching = trimmedDebounced.length >= 2 && isFetching && !searchData;

  const grouped = useMemo(() => {
    if (!trimmedDebounced || !searchData?.results) return null;
    const results = searchData.results as SearchResult[];
    const markets = results.filter((r) => r.type === "market");
    const events = results.filter((r) => r.type === "event");
    const categories = results.filter((r) => r.type === "category");
    const traders = results.filter((r) => r.type === "trader");
    if (
      markets.length === 0 &&
      events.length === 0 &&
      categories.length === 0 &&
      traders.length === 0
    )
      return null;
    return { markets, events, categories, traders };
  }, [trimmedDebounced, searchData]);

  const hasResults = grouped !== null;

  useEffect(() => {
    if (open) {
      setRecents(getStoredRecents());
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery("");
      setDebouncedQuery("");
    }
  }, [open]);

  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  const navigateTo = useCallback(
    (href: string, searchTerm?: string) => {
      if (searchTerm) {
        saveRecent(searchTerm);
      }
      router.push(href);
      onClose();
    },
    [router, onClose],
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      />
      <div className="relative w-[680px] bg-card border border-border rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col">
        {/* Search input */}
        <div className="flex items-center gap-4 px-5 h-[60px] border-b border-border bg-background/50">
          <Search className="h-5 w-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search markets, events, categories..."
            className="flex-1 bg-transparent text-lg font-medium outline-none placeholder:text-muted-foreground/50"
          />
          <div className="flex items-center gap-3">
            <div className="px-2 py-1 rounded-md bg-secondary border border-border">
              <span className="text-[10px] font-bold font-mono text-muted-foreground">
                ⌘K
              </span>
            </div>
            {query && (
              <button
                onClick={() => setQuery("")}
                className="p-1 hover:bg-secondary rounded-full transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[60vh] p-6 space-y-6">
          {/* Skeleton rows while the first fetch for this query is in-flight */}
          {isSearching && (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-1 animate-pulse">
                  <div className="w-8 h-8 rounded bg-muted shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 bg-muted rounded w-3/4" />
                    <div className="h-2.5 bg-muted rounded w-1/3" />
                  </div>
                  <div className="h-4 w-10 bg-muted rounded shrink-0" />
                </div>
              ))}
            </div>
          )}

          {/* No results — wait until the debounced query catches up so we
              don't flash "No results" while the user is still typing. */}
          {trimmedDebounced.length >= 2 && !hasResults && !isSearching && (
            <div className="text-center py-12">
              <Search className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-base font-bold text-foreground">
                No Results Found
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Try a different search term
              </p>
            </div>
          )}

          {/* Grouped results */}
          {hasResults && grouped && (
            <>
              {/* Markets */}
              {grouped.markets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[1.5px]">
                    Markets ({grouped.markets.length})
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {grouped.markets.map((market) => (
                      <MarketItem
                        key={market.id}
                        market={market}
                        query={query.trim()}
                        navigateTo={navigateTo}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Events */}
              {grouped.events.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[1.5px]">
                    Events ({grouped.events.length})
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {grouped.events.map((event) => (
                      <EventItem
                        key={event.id}
                        event={event}
                        query={query.trim()}
                        navigateTo={navigateTo}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Categories */}
              {grouped.categories.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[1.5px]">
                    Categories ({grouped.categories.length})
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {grouped.categories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() =>
                          navigateTo(
                            `/discover?category=${cat.slug}`,
                            query.trim(),
                          )
                        }
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary transition-all group border border-transparent hover:border-border text-left w-full"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Tag className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                          <span className="text-[15px] font-medium text-foreground group-hover:text-primary transition-colors">
                            {cat.title}
                          </span>
                        </div>
                        {cat.marketCount != null && (
                          <span className="text-xs font-mono text-muted-foreground ml-4 shrink-0">
                            {cat.marketCount} market
                            {cat.marketCount !== 1 ? "s" : ""}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Traders */}
              {grouped.traders.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[1.5px] px-2">
                    Traders ({grouped.traders.length})
                  </p>
                  {grouped.traders.map((trader) => (
                    <button
                      key={trader.id}
                      className="w-full flex items-center gap-3 px-2 py-1.5 rounded-md hover:bg-secondary/50 transition-colors text-left"
                      onClick={() => {
                        onClose?.();
                      }}
                    >
                      <div className="h-7 w-7 rounded-full bg-gradient-to-br from-lime-400 to-emerald-600 flex items-center justify-center text-[10px] font-bold text-black shrink-0">
                        {trader.nickname?.charAt(0).toUpperCase() ?? "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          @{trader.nickname}
                        </p>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        Kalshi
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {/* View all results — exits the dropdown into the full markets list
              with the current term applied. Item 14 (frontend half). */}
          {trimmedLive.length >= 2 && (
            <div className="pt-2 border-t border-border/60">
              <button
                onClick={() =>
                  navigateTo(
                    `/terminal?q=${encodeURIComponent(trimmedLive)}`,
                    trimmedLive,
                  )
                }
                className="w-full flex items-center justify-center gap-2 p-3 rounded-md text-sm font-semibold text-primary hover:bg-primary/10 transition-colors"
              >
                <Search className="h-4 w-4" />
                View all results for &ldquo;{trimmedLive}&rdquo;
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Empty state: trending + recents */}
          {!trimmedLive && (
            <>
              {/* Trending */}
              <div className="space-y-4">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[1.5px]">
                  Trending
                </p>
                <div className="flex flex-wrap gap-2">
                  {TRENDING_PILLS.map((pill, i) => (
                    <button
                      key={pill}
                      onClick={() => setQuery(pill)}
                      className={cn(
                        "px-4 py-2 rounded-full text-sm font-bold border transition-all",
                        i === 0
                          ? "bg-primary-tint-20 text-primary border-primary shadow-[0_0_15px_rgba(212,255,43,0.1)]"
                          : "bg-secondary text-muted-foreground border-border hover:border-muted-foreground hover:text-foreground",
                      )}
                    >
                      {pill}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent searches from localStorage */}
              {recents.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[1.5px]">
                    Recent Searches
                  </p>
                  <div className="flex flex-col gap-1">
                    {recents.map((term) => (
                      <div
                        key={term}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary transition-all cursor-pointer group border border-transparent hover:border-border"
                        onClick={() => setQuery(term)}
                      >
                        <Clock className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        <span className="text-[15px] font-medium text-foreground flex-1">
                          {term}
                        </span>
                        <button
                          className="p-1 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeRecent(term);
                            setRecents((prev) =>
                              prev.filter((t) => t !== term),
                            );
                          }}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border bg-background/80 flex items-center justify-center gap-8">
          <div className="flex items-center gap-2">
            <div className="px-1.5 py-0.5 rounded bg-secondary text-[10px] font-bold font-mono text-muted-foreground">
              ESC
            </div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.5px]">
              to close
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-1.5 py-0.5 rounded bg-secondary text-[10px] font-bold font-mono text-muted-foreground">
              ↑↓
            </div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.5px]">
              to navigate
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-1.5 py-0.5 rounded bg-secondary text-[10px] font-bold font-mono text-muted-foreground">
              ENTER
            </div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.5px]">
              to select
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
