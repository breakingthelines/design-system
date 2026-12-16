import preview from '#.storybook/preview';
import { ProfileHero } from './profile-hero';

const meta = preview.meta({
  title: 'UI/ProfileHero',
  component: ProfileHero,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
});

export const Default = meta.story({
  args: {
    bannerUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1200&h=400&fit=crop',
    avatarUrl: 'https://i.pravatar.cc/300?u=zach',
    name: 'Zach Lowy',
    handle: 'zachlowy',
    verified: true,
    description:
      'Co-creator of @btlvid . Words for @theScore, @NICETYo, @90minUSV, @iraqgoalsports, @ReissxMUFC and @BBCWorld.',
    socialLinks: [
      { type: 'x', url: 'https://x.com/zachlowy' },
      { type: 'bluesky', url: 'https://bsky.app/profile/zachlowy' },
      { type: 'youtube', url: 'https://youtube.com/@btlvid' },
      { type: 'instagram', url: 'https://instagram.com/zachlowy' },
      { type: 'tiktok', url: 'https://tiktok.com/@zachlowy' },
      { type: 'linkedin', url: 'https://linkedin.com/in/zachlowy' },
      { type: 'website', url: 'https://breakingthelines.com' },
    ],
    followers: 65200,
    subscribers: 102,
    onFollow: () => {},
    onSubscribe: () => {},
  },
});

export const Following = meta.story({
  args: {
    bannerUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1200&h=400&fit=crop',
    avatarUrl: 'https://i.pravatar.cc/300?u=zach',
    name: 'Zach Lowy',
    handle: 'zachlowy',
    verified: true,
    description: 'Co-creator of @btlvid . Words for @theScore.',
    followers: 65200,
    subscribers: 102,
    onFollow: () => {},
    onSubscribe: () => {},
    isFollowing: true,
    onNotifyToggle: () => {},
  },
});

export const FollowingWithBellOn = meta.story({
  args: {
    bannerUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1200&h=400&fit=crop',
    avatarUrl: 'https://i.pravatar.cc/300?u=zach',
    name: 'Zach Lowy',
    handle: 'zachlowy',
    verified: true,
    followers: 65200,
    subscribers: 102,
    onFollow: () => {},
    onSubscribe: () => {},
    isFollowing: true,
    isNotifying: true,
    onNotifyToggle: () => {},
  },
});

export const Partner = meta.story({
  args: {
    name: 'Andy Robson',
    initials: 'AR',
    handle: 'andyrobson',
    verified: true,
    tier: 'PRO',
    followers: 111,
    following: 0,
    partner: { name: "Andy's Bet Club", url: 'https://andysbetclub.co.uk' },
    onFollow: () => {},
    onSubscribe: () => {},
  },
});

export const Minimal = meta.story({
  args: {
    name: 'New Creator',
    initials: 'NC',
    handle: 'newcreator',
    description: 'Just getting started with football analytics.',
    followers: 12,
    onFollow: () => {},
  },
});
