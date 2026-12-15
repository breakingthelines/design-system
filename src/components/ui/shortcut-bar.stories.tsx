import preview from '#.storybook/preview';
import { ChatCenteredDots, Hammer, Microphone, Strategy, Television } from '@phosphor-icons/react';
import { ShortcutBar, ShortcutLink } from './shortcut-bar';

const meta = preview.meta({
  title: 'UI/ShortcutBar',
  component: ShortcutBar,
  tags: ['autodocs'],
});

export const Arena = meta.story({
  render: () => (
    <ShortcutBar>
      <ShortcutLink href="/thoughts?compose=thought" icon={<ChatCenteredDots size={16} />}>
        Drop a Thought
      </ShortcutLink>
      <ShortcutLink href="/thoughts?compose=lineup" icon={<Strategy size={16} />}>
        Create Line-up
      </ShortcutLink>
      <ShortcutLink href="https://studio.example/compose/new" external icon={<Hammer size={16} />}>
        Content
      </ShortcutLink>
      <ShortcutLink href="/tv" icon={<Television size={16} />}>
        BTL TV
      </ShortcutLink>
      <ShortcutLink href="/podcasts" icon={<Microphone size={16} />}>
        Podcasts
      </ShortcutLink>
    </ShortcutBar>
  ),
});
