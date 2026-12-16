'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Bell } from '@phosphor-icons/react';
import { cn } from '#/lib/utils';
import { resolveSocialLinkType, socialLinkIcon, type SocialLinkType } from '#/lib/social-links';
import { Button } from '#/components/ui/button';
import { formatCount } from '#/lib/format';
import { Avatar, AvatarImage, AvatarFallback } from '#/components/ui/avatar';
import { AmbientEmitter } from '#/components/ui/ambient-emitter';
import { BtlPlaceholder } from '#/components/ui/btl-placeholder';
import { Image } from '#/components/ui/image';
import { Badge } from '#/components/ui/badge';
import { VerifiedBadge } from '#/components/ui/verified-badge';
import { useTilt } from '#/hooks/use-tilt';

export interface SocialLink {
  type: SocialLinkType;
  url: string;
  label?: string;
}

interface ProfileHeroProps extends React.ComponentProps<'div'> {
  /** Banner/cover image URL */
  bannerUrl?: string;
  /** Profile avatar URL */
  avatarUrl?: string;
  /** Fallback initials */
  initials?: string;
  /** Display name */
  name: string;
  /** Handle (without @) */
  handle?: string;
  /** Verified status */
  verified?: boolean;
  /** Subscription tier (normalized: "PRO", "LINE_BREAKERS", "FREE", etc.) */
  tier?: string;
  /** Short one-liner tagline displayed under name */
  description?: string;
  /** Social links */
  socialLinks?: SocialLink[];
  /** Follower count */
  followers?: number;
  /** Following count */
  following?: number;
  /** Subscriber count */
  subscribers?: number;
  /** Member count — the squad analogue of the follower / subscriber counts */
  memberCount?: number;
  /** Follow button handler */
  onFollow?: () => void;
  /** Subscribe button handler */
  onSubscribe?: () => void;
  /** Whether the current user already has an active principal subscription */
  isSubscribed?: boolean;
  /** Whether the current user is following this profile */
  isFollowing?: boolean;
  /**
   * The follow bell: new pieces from this profile reach the follower's inbox
   * (and their phone, when push is on). Shown next to "Following" only while
   * `isFollowing` and `onNotifyToggle` are set.
   */
  isNotifying?: boolean;
  /** Bell button handler */
  onNotifyToggle?: () => void;
  /** Click handler for followers count */
  onFollowersClick?: () => void;
  /** Click handler for following count */
  onFollowingClick?: () => void;
  /** Click handler for the member count (squads) */
  onMemberCountClick?: () => void;
  /**
   * An active Breaking The Lines partnership. Shows a "Partner" badge next to
   * the name and the business as its own link line below the counts. The
   * link is never followed: `sponsored` when paid, `nofollow` otherwise.
   */
  partner?: ProfileHeroPartner;
}

interface ProfileHeroPartner {
  /** Business name, e.g. "Andy's Bet Club" */
  name: string;
  /** https URL of the business; without it the line is plain text */
  url?: string;
  /**
   * A paid partnership. The link is then disclosed as `sponsored noopener`;
   * an unpaid one is `nofollow noopener noreferrer`. Neither is followed.
   */
  paid?: boolean;
}

function ProfileHero({
  className,
  bannerUrl,
  avatarUrl,
  initials,
  name,
  handle,
  verified,
  tier,
  description,
  socialLinks,
  followers,
  following,
  subscribers,
  memberCount,
  onFollow,
  onSubscribe,
  isSubscribed,
  isFollowing,
  isNotifying,
  onNotifyToggle,
  onFollowersClick,
  onFollowingClick,
  onMemberCountClick,
  partner,
  ...props
}: ProfileHeroProps) {
  const { rotateX, rotateY, onMouseMove, onMouseLeave } = useTilt(4);

  const showBell = !!(onFollow && isFollowing && onNotifyToggle);
  const bell = (placement: string) => (
    <Button
      data-slot="profile-hero-bell"
      variant="outline"
      size="icon-lg"
      onClick={onNotifyToggle}
      aria-pressed={!!isNotifying}
      aria-label={isNotifying ? 'Stop notifying me' : 'Notify me about new pieces'}
      className={cn(
        "shrink-0 rounded-[4px] bg-grey-200 border-grey-300 backdrop-blur-[15px] hover:bg-grey-200 hover:border-[#807c7c] pointer-fine:after:absolute pointer-fine:after:-inset-1 pointer-fine:after:content-['']",
        placement
      )}
    >
      <Bell aria-hidden weight={isNotifying ? 'fill' : 'regular'} className="size-[18px]" />
    </Button>
  );

  return (
    <div
      data-slot="profile-hero"
      className={cn('relative mx-auto w-full max-w-[1144px] overflow-visible px-4', className)}
      {...props}
    >
      {/* Banner with ambient glow */}
      <div className="relative">
        <div className="pointer-events-none absolute -inset-x-8 -top-12 -bottom-14 sm:-inset-x-10 sm:-top-16 sm:-bottom-16">
          <AmbientEmitter
            src={bannerUrl}
            color={bannerUrl ? undefined : 'rgb(141, 32, 32)'}
            size="md"
            position="center"
            scale={1.35}
            opacity={0.34}
          />
        </div>

        {/* Banner image with 3D tilt */}
        <motion.div
          className="relative z-10 h-[180px] w-full overflow-hidden rounded-lg bg-grey-300 sm:h-[220px]"
          style={{
            rotateX,
            rotateY,
            transformPerspective: 800,
            transformStyle: 'preserve-3d',
          }}
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
        >
          <Image
            src={bannerUrl}
            alt=""
            loading="eager"
            className="size-full"
            fallback={<BtlPlaceholder className="rounded-[inherit]" framed={false} />}
          />
        </motion.div>
        {/* Phone: the bell sits on the banner's bottom-right edge, half over it,
            aligned with the content column. From sm up it ends the action row.
            One is display:none at each width, so there is one focus stop. */}
        {showBell && bell('absolute right-0 bottom-0 z-30 translate-y-1/2 sm:hidden')}
      </div>

      {/* Profile content — avatar overlaps banner bottom */}
      <div className="relative z-20">
        {/* Avatar — overlaps the banner by half */}
        <div className="-mt-12 mb-4 sm:-mt-[82px]">
          <Avatar size="xxl" borderColor="default" className="!size-[100px] sm:!size-[164px]">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
            <AvatarFallback branded>{initials ?? name.charAt(0)}</AvatarFallback>
          </Avatar>
        </div>

        {/* Profile Main Content: stacked on mobile, side-by-side on desktop */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          {/* Profile Info */}
          <div className="flex flex-col gap-5">
            {/* Name + handle + bio + followers */}
            <div className="flex flex-col gap-3">
              {/* Name + handle */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-xl font-bold leading-normal text-foreground sm:text-[28px]">
                    {name}
                  </h1>
                  {verified && <VerifiedBadge className="size-6 sm:size-8" />}
                  {tier === 'PRO' && (
                    <Badge variant="secondary" className="text-[10px]">
                      Pro
                    </Badge>
                  )}
                  {tier === 'LINE_BREAKERS' && (
                    <Badge variant="tintedBrand" className="text-[10px]">
                      Line Breaker
                    </Badge>
                  )}
                  {partner && (
                    <Badge
                      variant="secondary"
                      className="text-[10px]"
                      data-slot="profile-hero-partner-badge"
                    >
                      Partner
                    </Badge>
                  )}
                </div>
                {handle && (
                  <p className="text-xs leading-6 text-foreground opacity-50">@{handle}</p>
                )}
              </div>

              {/* Description */}
              {description && (
                <p className="max-w-[509px] font-serif text-sm leading-[18px] text-foreground">
                  {description}
                </p>
              )}

              {/* Member / Follower / Following / Subscriber counts */}
              {(memberCount !== undefined ||
                followers !== undefined ||
                following !== undefined ||
                subscribers !== undefined) && (
                <div className="flex items-baseline gap-8 leading-6 text-foreground">
                  {memberCount !== undefined &&
                    (onMemberCountClick ? (
                      <button
                        type="button"
                        onClick={onMemberCountClick}
                        className="flex cursor-pointer items-baseline gap-2 transition-opacity hover:opacity-70"
                      >
                        <span className="text-sm font-medium tracking-tight">
                          {formatCount(memberCount)}
                        </span>
                        <span className="text-xs opacity-50">
                          {memberCount === 1 ? 'Member' : 'Members'}
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium tracking-tight">
                          {formatCount(memberCount)}
                        </span>
                        <span className="text-xs opacity-50">
                          {memberCount === 1 ? 'Member' : 'Members'}
                        </span>
                      </div>
                    ))}
                  {followers !== undefined &&
                    (onFollowersClick ? (
                      <button
                        type="button"
                        onClick={onFollowersClick}
                        className="flex cursor-pointer items-baseline gap-2 transition-opacity hover:opacity-70"
                      >
                        <span className="text-sm font-medium tracking-tight">
                          {formatCount(followers)}
                        </span>
                        <span className="text-xs opacity-50">Followers</span>
                      </button>
                    ) : (
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium tracking-tight">
                          {formatCount(followers)}
                        </span>
                        <span className="text-xs opacity-50">Followers</span>
                      </div>
                    ))}
                  {following !== undefined &&
                    (onFollowingClick ? (
                      <button
                        type="button"
                        onClick={onFollowingClick}
                        className="flex cursor-pointer items-baseline gap-2 transition-opacity hover:opacity-70"
                      >
                        <span className="text-sm font-medium tracking-tight">
                          {formatCount(following)}
                        </span>
                        <span className="text-xs opacity-50">Following</span>
                      </button>
                    ) : (
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium tracking-tight">
                          {formatCount(following)}
                        </span>
                        <span className="text-xs opacity-50">Following</span>
                      </div>
                    ))}
                  {subscribers !== undefined && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-medium tracking-tight">
                        {formatCount(subscribers)}
                      </span>
                      <span className="text-xs opacity-50">Subscribers</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Partner business: its own line below the counts, never followed */}
            {partner &&
              (partner.url ? (
                <a
                  href={partner.url}
                  target="_blank"
                  rel={partner.paid ? 'sponsored noopener' : 'nofollow noopener noreferrer'}
                  data-slot="profile-hero-partner-link"
                  className="inline-flex w-fit items-center gap-1 text-sm text-foreground/70 transition-colors hover:text-foreground"
                >
                  {partner.name}
                  <ArrowUpRight weight="regular" className="size-3.5" aria-hidden="true" />
                </a>
              ) : (
                <p data-slot="profile-hero-partner-link" className="text-sm text-foreground/70">
                  {partner.name}
                </p>
              ))}

            {/* Social links */}
            {socialLinks && socialLinks.length > 0 && (
              <div className="flex items-center gap-5">
                {socialLinks.map((link) => {
                  // The stored platform is not trustworthy — user-service does
                  // not validate the enum, and most stored links claim X
                  // regardless of where they point. Resolve from the URL.
                  const platform = resolveSocialLinkType(link.url, link.type);
                  const SocialIcon = socialLinkIcon(platform);
                  return (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      // A profile link is a self-declared URL, never editorial:
                      // any account can point one anywhere, so it is `ugc
                      // nofollow` for everyone with no authorised exception.
                      rel="ugc nofollow noopener noreferrer"
                      data-slot="profile-hero-social-link"
                      data-platform={platform}
                      className="text-red-100 transition-opacity hover:opacity-80"
                      aria-label={link.label ?? platform}
                    >
                      <SocialIcon weight="regular" className="size-5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {(onFollow || onSubscribe) && (
            <div className="flex shrink-0 items-start gap-3">
              {onFollow && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={onFollow}
                  className="flex-1 sm:w-[130px] sm:flex-none rounded-[4px] bg-grey-200 border-grey-300 backdrop-blur-[15px] hover:bg-grey-200 hover:border-[#807c7c]"
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </Button>
              )}
              {onSubscribe && (
                <Button
                  variant={isSubscribed ? 'outline' : 'default'}
                  size="lg"
                  onClick={onSubscribe}
                  className="flex-1 sm:w-[130px] sm:flex-none"
                >
                  {isSubscribed ? 'Subscribed' : 'Subscribe'}
                </Button>
              )}
              {showBell && bell('hidden sm:inline-flex')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { ProfileHero, type ProfileHeroProps, type ProfileHeroPartner };
