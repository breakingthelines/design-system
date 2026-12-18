import * as React from 'react';

import preview from '#.storybook/preview';
import { ReadingBar, type ReadingBarFontSize, type ReadingBarPlayer } from './reading-bar';

const meta = preview.meta({
  title: 'UI/ReadingBar',
  component: ReadingBar,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    backgrounds: { default: 'dark' },
  },
});

const noop = () => {};

function Frame({ width, children }: { width: number; children: React.ReactNode }) {
  return <div style={{ width, maxWidth: '100%' }}>{children}</div>;
}

function Demo({
  player,
  startFocused = true,
  width = 692,
}: {
  player: ReadingBarPlayer;
  startFocused?: boolean;
  width?: number;
}) {
  const [focused, setFocused] = React.useState(startFocused);
  const [fontSize, setFontSize] = React.useState<ReadingBarFontSize>('md');
  return (
    <Frame width={width}>
      <ReadingBar
        focused={focused}
        onFocusedChange={setFocused}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
        player={player}
      />
    </Frame>
  );
}

const ready = (playing: boolean): ReadingBarPlayer => ({
  state: 'ready',
  playing,
  currentTime: 12,
  duration: 589,
  speed: 1,
  onToggle: noop,
  onSkip: noop,
  onSeek: noop,
  onCycleSpeed: noop,
});

const locked: ReadingBarPlayer = {
  state: 'locked',
  durationSeconds: 589,
  onUnlock: noop,
  unlockLabel: 'Upgrade to Pro to listen',
};

export const ReadyPaused = meta.story({
  render: () => <Demo player={ready(false)} />,
});
export const ReadyPlaying = meta.story({
  render: () => <Demo player={ready(true)} />,
});
export const Locked = meta.story({ render: () => <Demo player={locked} /> });
export const NoPlayer = meta.story({
  render: () => <Demo player={{ state: 'none' }} />,
});
export const FocusedOff = meta.story({
  render: () => <Demo player={ready(false)} startFocused={false} />,
});

export const FocusedOffPhone = meta.story({
  name: 'Phone 390, Focused Reading off',
  render: () => <Demo player={ready(false)} startFocused={false} width={358} />,
});
export const Width390 = meta.story({
  name: 'Phone 390, ready',
  render: () => <Demo player={ready(false)} width={358} />,
});
export const Width360 = meta.story({
  name: 'Phone 360, ready',
  render: () => <Demo player={ready(false)} width={328} />,
});
export const LockedPhone = meta.story({
  name: 'Phone 360, locked',
  render: () => <Demo player={locked} width={328} />,
});
