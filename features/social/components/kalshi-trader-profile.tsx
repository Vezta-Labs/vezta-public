'use client';

import { useGetKalshiProfile } from '@/lib/api/gen/hooks/leaderboardController/useGetKalshiProfile';
import { cn, formatUsd, formatUsdExact } from '@/lib/utils';
import { kalshiAvatarUrl, avatarColorForNickname } from '@/lib/kalshi-avatar';
import { KalshiBadge } from './kalshi-badge';
import { Calendar, ExternalLink, Lock, TrendingUp, Users, Activity, Wallet } from 'lucide-react';
import { SharePnlButton } from '@/components/pnl-card/share-pnl-button';
import { useAuth } from '@/providers/auth-provider';

interface KalshiTraderProfileProps {
  nickname: string;
}

export function KalshiTraderProfile({ nickname }: KalshiTraderProfileProps) {
  const { user } = useAuth()
  const shareCardDefaultNickname = user?.displayName?.trim() || undefined
  const { data, isLoading, error } = useGetKalshiProfile(nickname, {
    query: { enabled: !!nickname },
  });

  if (isLoading) return <KalshiProfileSkeleton />;

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-2 text-muted-foreground">
        <div className="h-9 w-9 rounded-full bg-secondary/60 flex items-center justify-center">
          <ExternalLink className="h-4 w-4" />
        </div>
        <p className="text-sm">Profile not available on Kalshi</p>
      </div>
    );
  }

  // Several fields are typed as `object` in the generated DTO because Kubb inferred
  // nullable/union fields conservatively. Cast to the actual runtime types here.
  const profileImagePath = data.profileImagePath != null ? (data.profileImagePath as unknown as string) : null;
  const volume = data.volume != null ? (data.volume as unknown as number) : null;
  const numMarketsTraded = data.numMarketsTraded != null ? (data.numMarketsTraded as unknown as number) : null;
  const pnl = data.pnl != null ? (data.pnl as unknown as number) : null;
  const openInterest = data.openInterest != null ? (data.openInterest as unknown as number) : null;
  const bio = data.bio != null ? (data.bio as unknown as string) : null;
  const joinedAt = data.joinedAt != null ? (data.joinedAt as unknown as string) : null;

  const bioParts = bio ? parseBio(bio) : null;

  const sortedMetrics = [...(data.categoryMetrics ?? [])].sort((a, b) => b.value - a.value);
  const totalCategoryVolume = sortedMetrics.reduce((sum, m) => sum + m.value, 0);
  const maxMetricVal = sortedMetrics[0]?.value || 1;

  const hasPositions = !!data.holdingsVisible && (data.activePositions?.length ?? 0) > 0;
  const hasClosedPositions = !!data.holdingsVisible && (data.closedPositions?.length ?? 0) > 0;

  const avatarUrl = kalshiAvatarUrl(profileImagePath);
  const avatarColor = avatarColorForNickname(nickname);

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      {/* ── Identity ── */}
      <section className="flex items-start gap-4">
        <div
          className="h-16 w-16 rounded-full overflow-hidden flex items-center justify-center text-2xl font-bold shrink-0 ring-2 ring-border/40 relative"
          style={avatarUrl ? undefined : { backgroundColor: avatarColor.bg, color: avatarColor.fg }}
        >
          <span aria-hidden={!!avatarUrl}>{nickname.charAt(0).toUpperCase()}</span>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => {
                const el = e.currentTarget as HTMLImageElement;
                el.style.display = 'none';
                el.parentElement?.style.setProperty('background-color', avatarColor.bg);
                el.parentElement?.style.setProperty('color', avatarColor.fg);
              }}
            />
          ) : null}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base lg:text-lg font-bold text-foreground">@{data.nickname}</h2>
            {bioParts?.links.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border transition-colors',
                  link.type === 'x' && 'border-foreground/30 text-foreground hover:bg-foreground hover:text-background',
                  link.type === 'substack' && 'border-orange-500/40 text-orange-400 hover:bg-orange-500 hover:text-black',
                  link.type === 'web' && 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/40',
                )}
                title={link.url}
              >
                {link.type === 'x' && <XIcon className="h-2.5 w-2.5" />}
                {link.type === 'substack' && <SubstackIcon className="h-2.5 w-2.5" />}
                {link.type === 'web' && <ExternalLink className="h-2.5 w-2.5" />}
                {link.label}
              </a>
            ))}
          </div>

          {bioParts?.text && (
            <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed line-clamp-3">
              {bioParts.text}
            </p>
          )}

          <div className="flex items-center gap-x-4 gap-y-1 flex-wrap mt-2 text-[11px] text-muted-foreground">
            {joinedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Joined {formatJoinedDate(joinedAt)}
              </span>
            )}
            {data.followerCount != null && (
              <span>
                <span className="font-semibold text-foreground font-mono">
                  {data.followerCount.toLocaleString()}
                </span>{' '}
                followers
              </span>
            )}
            {data.followingCount != null && (
              <span>
                <span className="font-semibold text-foreground font-mono">
                  {data.followingCount.toLocaleString()}
                </span>{' '}
                following
              </span>
            )}
            {data.postsCount != null && data.postsCount > 0 && (
              <span>
                <span className="font-semibold text-foreground font-mono">
                  {data.postsCount.toLocaleString()}
                </span>{' '}
                posts
              </span>
            )}
          </div>
        </div>
      </section>

      {/* ── Badges ── */}
      {data.badges && data.badges.length > 0 && (
        <section className="flex flex-wrap gap-1.5">
          {data.badges.map((badge) => (
            <KalshiBadge
              key={badge.badgeId}
              displayName={badge.displayName}
              description={badge.description}
              badgePath={badge.badgePath}
              colorHex={badge.colorHex}
              userRank={badge.userRank}
            />
          ))}
        </section>
      )}

      {/* ── Stats grid ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-md overflow-hidden border border-border">
        <StatTile
          icon={<Wallet className="h-3.5 w-3.5" />}
          label="Volume"
          value={volume != null ? formatUsdExact(volume / 100) : '—'}
          compact={volume != null && volume / 100 >= 1_000_000 ? formatUsd(volume / 100) : undefined}
        />
        <StatTile
          icon={<Activity className="h-3.5 w-3.5" />}
          label="Markets"
          value={numMarketsTraded != null ? numMarketsTraded.toLocaleString() : '—'}
        />
        <StatTile
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          label="PnL"
          value={pnl != null ? `${pnl >= 0 ? '+' : ''}${formatUsdExact(pnl / 100)}` : 'Private'}
          valueClassName={
            pnl == null ? 'text-muted-foreground' : pnl >= 0 ? 'text-success' : 'text-destructive'
          }
        />
        <StatTile
          icon={<Users className="h-3.5 w-3.5" />}
          label="Open Interest"
          value={openInterest != null ? openInterest.toLocaleString() : 'Private'}
          valueClassName={openInterest == null ? 'text-muted-foreground' : undefined}
        />
      </section>

      {/* ── Volume by category ── */}
      {sortedMetrics.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[11px] font-bold text-muted-foreground tracking-[2px] uppercase">
              Volume by Category
            </h3>
            <span className="text-[11px] text-muted-foreground font-mono">
              {sortedMetrics.length} {sortedMetrics.length === 1 ? 'category' : 'categories'}
            </span>
          </div>
          <div className="space-y-1.5">
            {sortedMetrics.map((cm, i) => {
              const pct = (cm.value / maxMetricVal) * 100;
              const sharePct = totalCategoryVolume > 0 ? (cm.value / totalCategoryVolume) * 100 : 0;
              const isTop = i < 3;
              return (
                <div key={cm.category} className="flex items-center gap-3 group">
                  <span
                    className={cn(
                      'text-[12px] w-28 truncate shrink-0',
                      isTop ? 'text-foreground font-medium' : 'text-muted-foreground',
                    )}
                    title={cm.category}
                  >
                    {cm.category}
                  </span>
                  <div className="flex-1 h-2 bg-secondary/60 rounded-sm overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-sm transition-all',
                        isTop ? 'bg-primary' : 'bg-muted-foreground/40',
                      )}
                      style={{ width: `${Math.max(pct, 0.5)}%` }}
                    />
                  </div>
                  <div className="text-right shrink-0 w-28">
                    <span className="text-[12px] font-mono font-semibold text-foreground">
                      {formatUsd(cm.value / 100)}
                    </span>
                    {sharePct >= 0.1 && (
                      <span className="text-[10px] font-mono text-muted-foreground ml-1.5">
                        {sharePct.toFixed(1)}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Holdings ── */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[11px] font-bold text-muted-foreground tracking-[2px] uppercase">
            Holdings
          </h3>
          {hasPositions && (
            <span className="text-[11px] text-muted-foreground font-mono">
              {data.activePositions.length} active
              {hasClosedPositions ? ` · ${data.closedPositions.length} closed` : ''}
            </span>
          )}
        </div>

        {!data.holdingsVisible ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 px-4 rounded-md border border-dashed border-border bg-secondary/20">
            <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center">
              <Lock className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-[13px] font-medium text-foreground">Holdings are private</p>
            <p className="text-[11px] text-muted-foreground text-center max-w-xs">
              This Kalshi trader has chosen not to publicly share their positions.
            </p>
          </div>
        ) : !hasPositions ? (
          <div className="text-[12px] text-muted-foreground text-center py-8">
            No active positions
          </div>
        ) : (
          <div className="rounded-md border border-border overflow-hidden divide-y divide-border">
            {data.activePositions.map((pos) => (
              <div key={pos.eventTicker} className="px-3 py-2.5 hover:bg-secondary/30 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold text-foreground truncate font-mono">
                    {pos.eventTicker}
                  </p>
                  <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                    {pos.totalPosition.toLocaleString()} contracts
                  </span>
                </div>
                {pos.marketHoldings.length > 0 && (
                  <div className="space-y-0.5 mt-1.5">
                    {pos.marketHoldings.map((mh) => (
                      <div
                        key={mh.marketTicker}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span className="text-muted-foreground font-mono truncate">{mh.marketTicker}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <SharePnlButton
                            type="POSITION"
                            kalshiNickname={nickname}
                            positionId={mh.marketTicker}
                            defaultNickname={shareCardDefaultNickname}
                            className="text-muted-foreground hover:text-foreground h-7 w-7 shrink-0 p-0"
                            title="Share position"
                            iconOnly
                          />
                          <span className="font-mono text-foreground">{mh.position.toLocaleString()}</span>
                          {mh.pnl != null && (
                            <span
                              className={cn(
                                'font-mono font-semibold w-20 text-right',
                                mh.pnl >= 0 ? 'text-success' : 'text-destructive',
                              )}
                            >
                              {mh.pnl >= 0 ? '+' : ''}
                              {formatUsdExact(mh.pnl / 100)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ─── Small components ─── */

function StatTile({
  icon,
  label,
  value,
  compact,
  valueClassName,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  compact?: string;
  valueClassName?: string;
}) {
  return (
    <div className="bg-card px-3 py-2.5 flex flex-col gap-1">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <div className={cn('text-base lg:text-[17px] font-mono font-bold text-foreground', valueClassName)}>
        {compact ?? value}
      </div>
      {compact && value !== compact && (
        <div className="text-[10px] font-mono text-muted-foreground -mt-0.5">{value}</div>
      )}
    </div>
  );
}

function KalshiProfileSkeleton() {
  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6 animate-pulse">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 rounded-full bg-secondary/60 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-32 bg-secondary/60 rounded" />
          <div className="h-3 w-3/4 bg-secondary/40 rounded" />
          <div className="h-3 w-2/3 bg-secondary/40 rounded" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-md overflow-hidden border border-border">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-card px-3 py-3 space-y-2">
            <div className="h-2 w-12 bg-secondary/60 rounded" />
            <div className="h-4 w-20 bg-secondary/60 rounded" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-3 w-24 bg-secondary/40 rounded shrink-0" />
            <div className="flex-1 h-2 bg-secondary/40 rounded-sm" />
            <div className="h-3 w-16 bg-secondary/40 rounded shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Bio parsing helpers ─── */

const URL_RE = /https?:\/\/[^\s]+/gi;

type BioLink = { type: 'x' | 'substack' | 'web'; url: string; label: string };

function parseBio(bio: string): { text: string; links: BioLink[] } {
  const links: BioLink[] = [];
  const urls = bio.match(URL_RE) ?? [];
  for (const raw of urls) {
    const url = raw.replace(/[)\].,;:!?]+$/, ''); // strip trailing punctuation
    let host = '';
    try {
      host = new URL(url).hostname.replace(/^www\./, '');
    } catch {
      continue;
    }
    if (host === 'x.com' || host === 'twitter.com') {
      links.push({ type: 'x', url, label: 'X' });
    } else if (host.endsWith('substack.com')) {
      links.push({ type: 'substack', url, label: 'Substack' });
    } else {
      // Use hostname as label, trimmed
      links.push({ type: 'web', url, label: host });
    }
  }
  // Strip URLs and obvious "label:" prefixes from the displayed bio text
  const text = bio
    .replace(URL_RE, '')
    .replace(/\b(?:Follow for trades|Substack|Twitter|X|Website|Site|Blog)\s*[:：]\s*/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s*[,.;|·]+\s*$/g, '')
    .trim();
  // Dedup links by URL
  const seen = new Set<string>();
  const uniqueLinks = links.filter((l) => {
    if (seen.has(l.url)) return false;
    seen.add(l.url);
    return true;
  });
  return { text, links: uniqueLinks };
}

function formatJoinedDate(value: string): string {
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/* ─── Brand icons (lucide doesn't ship X / Substack glyphs) ─── */

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

function SubstackIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 4h18v2.5H3V4Zm0 4.5h18V11H3V8.5ZM3 13h18v8.25l-9-4.5-9 4.5V13Z" />
    </svg>
  );
}
