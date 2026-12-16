'use client';

import * as React from 'react';
import { Gif, Image, Smiley, X, SpinnerGap } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import type { LexicalEditor } from 'lexical';

import { cn } from '#/lib/utils';
import { withEllipsis } from '#/lib/placeholder';
import { Avatar, AvatarImage, AvatarFallback } from '#/components/ui/avatar';
import { Button } from '#/components/ui/button';
import {
  MiniEditor,
  type MiniEditorHandle,
  type MiniEditorProps,
  type MentionItem,
} from '#/components/ui/mini-editor/index';
import { EmojiPicker } from '#/components/ui/emoji-picker';
import { GifPicker, type GifSelection, type GifItem } from '#/components/ui/gif-picker';

const MAX_CHARS = 500;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB client-side limit
const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/gif,image/avif';

type ActivePicker = 'gif' | 'emoji' | null;

/**
 * One toolbar control (Figma 3414:26818): a 20px Phosphor glyph, grey at rest,
 * white on hover, focus or while its menu is open. Controls sit 24px apart
 * (`gap-6`), a 44px step.
 *
 * The drawn size never changes. On a coarse pointer an `::after` grows the hit
 * area to 44px tall and the control's width plus the 24px gap, so each area
 * meets its neighbour's in the middle of the gap and none overlap (the
 * hand-sized case in `lib/hit-area`). The composer has no clipping ancestor
 * inside it, so the areas may run into its padding.
 */
const TOOLBAR_BUTTON_CLASS =
  'relative inline-flex size-5 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-[2px] text-grey-500 outline-none transition-colors hover:text-white focus-visible:text-white focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-white/40 data-[popup-open]:text-white disabled:pointer-events-none disabled:opacity-50 pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:h-11 pointer-coarse:after:w-[calc(100%+24px)] pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-[""]';

/**
 * A button styled as a composer toolbar control, for a host's
 * {@link ThoughtComposerProps.composerActions}. Pass a 20px glyph
 * (`className="size-5"`) as the child; anything else inside (a lock badge)
 * keeps its own size.
 * Works as a Popover trigger's `render` element.
 */
function ThoughtComposerToolbarButton({
  className,
  type = 'button',
  ...props
}: React.ComponentProps<'button'>) {
  return (
    <button
      type={type}
      data-slot="thought-composer-toolbar-button"
      className={cn(TOOLBAR_BUTTON_CLASS, className)}
      {...props}
    />
  );
}

interface ThoughtComposerMedia {
  gifUrl?: string;
  gifId?: string;
  gifPlatform?: 'klipy' | 'giphy';
  imageUrl?: string;
  /**
   * The full serialized Lexical editor state (`body_json`) of the composed
   * thought. Carries every inline MentionNode losslessly so the rendered
   * thought links its mentions via the shared {@link MentionFromNode} path
   * rather than the legacy `@word` regex. The plain-text `content` stays as the
   * fallback + the search/preview text.
   */
  bodyJson?: string;
  /** Ids of every `user`-kind mention (handy shorthand for the host). */
  mentionedUserIds?: string[];
  /**
   * Every inserted mention, in document order, across all kinds (user, squad,
   * and the football entities). The host derives whatever persistence it needs:
   * `user` mentions → `mentionedUserIds`, football kinds → structured subject
   * refs on the thought's context envelope. Provided so a posted thought can
   * round-trip the football subjects a `@` mention names, not just users.
   */
  mentions?: MentionItem[];
}

interface ThoughtComposerProps extends Omit<React.ComponentProps<'div'>, 'onSubmit' | 'onChange'> {
  avatarUrl?: string;
  initials?: string;
  /**
   * Renders the viewer's avatar in the header row. Defaults to `true`, which
   * is what every existing call site gets.
   *
   * Pass `false` where the avatar carries no information: a narrow surface
   * that always posts as the signed-in user, with no post-as choice to make,
   * spends around 40px of column on a picture of the person typing. When it
   * is off and no {@link displayName} or {@link handle} is given, the header
   * row goes with it rather than staying as an empty gap.
   *
   * Non-compact only. {@link compact} has never rendered an avatar.
   */
  showAvatar?: boolean;
  /**
   * The viewer's display name, shown in the composer header row next to the
   * avatar (non-compact only). When omitted the header shows the avatar alone.
   */
  displayName?: string;
  /**
   * The viewer's @handle, shown under {@link displayName} in the header
   * (non-compact only). Pass it WITHOUT a leading `@` — the composer renders
   * the `@`. Only shown when {@link displayName} is also present.
   */
  handle?: string;
  placeholder?: string;
  /**
   * Edit mode: the composer opens expanded and pre-filled from `initialBodyJson`
   * (a thought's serialized body, block nodes included, registered via
   * {@link extraNodes}) or `initialText`, labels its button `submitLabel`
   * (default "Save"), shows a Cancel button wired to `onCancel`, and does not
   * clear itself after submit. Media pickers stay as the host configures them:
   * leave `onImageUpload` and `gifs` off to keep attachments fixed.
   */
  editing?: boolean;
  initialBodyJson?: string;
  initialText?: string;
  submitLabel?: string;
  onCancel?: () => void;
  /** Called on post — text + optional media attachments */
  onSubmit?: (text: string, media?: ThoughtComposerMedia) => void;
  /** Upload handler — receives File, returns public URL. Replaces legacy onImageClick. */
  onImageUpload?: (file: File) => Promise<string>;
  /** Legacy: external image click handler (used when onImageUpload is not set) */
  onImageClick?: () => void;
  /** GIF items to display — enables built-in GIF picker when provided */
  gifs?: GifItem[];
  /** Whether GIFs are loading */
  gifsLoading?: boolean;
  /** Whether the GIF fetch errored */
  gifsError?: boolean;
  /** Called when the GIF search query changes */
  onGifSearch?: (query: string) => void;
  /** Called when the user wants to retry after a GIF error */
  onGifRetry?: () => void;
  /** Legacy: external GIF click handler (used when gifs prop is not set) */
  onGifClick?: () => void;
  /**
   * Polymorphic @mention search — enables the single `@` autocomplete when
   * provided. The host wires its federated lane returning {@link MentionItem}s
   * across people and football entities; the dropdown groups them by kind and a
   * pick inserts a typed mention node. Inserted mentions surface back on submit
   * via {@link ThoughtComposerMedia.mentions}.
   */
  onMentionSearch?: (query: string) => Promise<MentionItem[]>;
  /** Enables built-in emoji picker */
  emojiEnabled?: boolean;
  /** Legacy: external emoji click handler (used when emojiEnabled is not set) */
  onEmojiClick?: () => void;
  userId?: string;
  disabled?: boolean;
  /**
   * Compact mode (Wave 6.4.10): the composer is always expanded, the avatar +
   * prompt chrome shrinks, and the internal Post button is hidden — the host
   * owns submission via its own button + the {@link onChange} callback. Built
   * for the grade-submission sheet (the modal's "Submit grade" CTA is the
   * canonical submit; the composer is just the input surface). Defaults to
   * `false` so existing consumers keep the click-to-expand behaviour.
   */
  compact?: boolean;
  /**
   * Continuous change callback (Wave 6.4.10): fires on every text change with
   * the plain text + the current mention list. Use this in compact mode where
   * the host owns the submit button — read the latest text + mentions here
   * and pass them into the host's submit handler. The legacy {@link onSubmit}
   * still fires when the user presses Cmd+Enter (or the internal button in
   * non-compact mode). Independent of the existing `onChange` MiniEditor wire
   * — this one bundles the mentions AND the serialized `bodyJson` so the host
   * can persist inline mentions (e.g. a tagged player in a grade note) without
   * plumbing an editorRef in. `bodyJson` is the same lossless Lexical state
   * {@link onSubmit} delivers via {@link ThoughtComposerMedia.bodyJson}.
   */
  onChange?: (text: string, mentions: MentionItem[], bodyJson?: string) => void;
  /**
   * Extra Lexical node classes to register on the inner editor beyond
   * MentionNode — forwarded to {@link MiniEditor}. A host passes its own
   * block/decorator node classes so their inserted blocks round-trip through
   * the composer without design-system depending on them.
   */
  extraNodes?: MiniEditorProps['extraNodes'];
  /**
   * Slot for additional Lexical plugins on the inner editor — forwarded to
   * {@link MiniEditor}. A host wires its insert-command plugin here to drive
   * the block nodes it registers via {@link extraNodes}.
   */
  plugins?: React.ReactNode;
  /**
   * Slot rendered in the composer's action/toolbar row, after the built-in
   * media controls and a hairline. Lets a host add its own action buttons (e.g.
   * a tier-gated game blocks menu) without design-system knowing about them.
   * Build them with {@link ThoughtComposerToolbarButton} so they share the
   * glyph size, gap and touch area. A slot that renders nothing takes the
   * hairline with it.
   *
   * Accepts either a plain node or a render function that receives the inner
   * {@link LexicalEditor} (or `null` before it mounts) plus an `expand`
   * callback. Use the function form to dispatch commands / insert nodes into
   * the composer's editor from a host-provided toolbar button (e.g. a
   * game-blocks menu next to the emoji button).
   *
   * This toolbar row (unlike the editable surface itself) renders regardless
   * of {@link expanded} — the collapsed prompt state never mounts
   * {@link MiniEditor} at all, so `editor` is `null` until something expands
   * the composer first. A host whose action doesn't itself expand (a picker
   * MENU, as opposed to the built-in image/GIF/emoji buttons, which already
   * call `togglePicker`/`handleImageButtonClick` — those expand as part of
   * opening) needs `expand()` to bring the editor into existence before (or
   * queued until) it dispatches anything — see `GameBlockToolbar` in platform
   * for the queue-until-`editor`-exists pattern this exists for.
   *
   * `submit` does what the composer's own Post button does (and is a no-op
   * whenever that button is disabled), for a block with its own Post, such as
   * the lineup builder (Figma 3414:27382).
   */
  composerActions?:
    | React.ReactNode
    | ((editor: LexicalEditor | null, expand: () => void, submit: () => void) => React.ReactNode);
  /**
   * A card attached under the text (an `IssueCard`, for a shared First Touch
   * issue). It counts as content, so Post is enabled with no text, and while it
   * is attached the image and GIF controls are hidden (emoji stays): the card
   * is the Thought's one attachment. It cannot be removed from inside the
   * composer; the host closes the surface to drop it. The host posts it with the
   * Thought; the composer only shows it.
   */
  attachment?: React.ReactNode;
}

function ThoughtComposer({
  className,
  avatarUrl,
  initials,
  showAvatar = true,
  displayName,
  handle,
  placeholder = 'Share your thoughts',
  editing = false,
  initialBodyJson,
  initialText,
  submitLabel = 'Save',
  onCancel,
  onSubmit,
  onImageUpload,
  onImageClick,
  gifs,
  gifsLoading,
  gifsError,
  onGifSearch,
  onGifRetry,
  onGifClick,
  onMentionSearch,
  emojiEnabled = false,
  onEmojiClick,
  userId: _userId,
  attachment,
  disabled = false,
  compact = false,
  onChange,
  extraNodes,
  plugins,
  composerActions,
  ...props
}: ThoughtComposerProps) {
  const editorRef = React.useRef<MiniEditorHandle>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  // The underlying Lexical editor, captured once it mounts. Handed to a
  // render-function `composerActions` so a host toolbar button can dispatch
  // insert commands into the composer's editor. Only one MiniEditor mounts at
  // a time (compact vs. non-compact), and both feed this shared state.
  const [editor, setEditor] = React.useState<LexicalEditor | null>(null);
  // In compact mode the composer is always expanded — there's no avatar/prompt
  // intermediary because the host (e.g. the grade-submit sheet) already has
  // its own context header. The internal Post button is also suppressed; the
  // host owns submit via the bundled `onChange(text, mentions)` callback.
  // A composer opened with a card attached starts expanded: Post is live from the first paint.
  const [expanded, setExpanded] = React.useState(compact || editing || attachment != null);
  const [remaining, setRemaining] = React.useState(MAX_CHARS);
  const [hasText, setHasText] = React.useState(!!initialText);
  // Distinct from `hasText`: true when the editor holds ANY postable content —
  // typed text OR a host-inserted block (Lineup / Game Stats / StatsBomb) —
  // fed by MiniEditor's `isEmpty` (see `onChange` below). `hasText` stays
  // text-length-only (it also drives the remaining-chars counter's
  // visibility, which a card-only, zero-character post shouldn't trigger);
  // `hasEditorContent` is what submit-gating actually needs, so a lineup
  // dropped in with no caption still enables Post.
  const [hasEditorContent, setHasEditorContent] = React.useState(
    !!(initialBodyJson || initialText)
  );
  const [activePicker, setActivePicker] = React.useState<ActivePicker>(null);
  const [selectedGif, setSelectedGif] = React.useState<GifSelection | null>(null);

  // Image upload state
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [imageUploading, setImageUploading] = React.useState(false);
  const [imageError, setImageError] = React.useState<string | null>(null);

  const isOverLimit = remaining < 0;
  const hasContent =
    hasEditorContent || selectedGif !== null || imageUrl !== null || attachment != null;
  const canSubmit = hasContent && !isOverLimit && !disabled && !imageUploading;

  const hasAttachment = attachment != null;
  const showImageButton = !hasAttachment && (!!onImageUpload || !!onImageClick);
  const useBuiltInGif = gifs !== undefined;
  const useBuiltInEmoji = emojiEnabled;
  const showGifButton = !hasAttachment && (useBuiltInGif || !!onGifClick);
  const showEmojiButton = useBuiltInEmoji || !!onEmojiClick;

  function clearImage() {
    setImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setImageUrl(null);
    setImageUploading(false);
    setImageError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !onImageUpload) return;

    // Validate size
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Image must be under 10MB');
      return;
    }

    // Clear any existing GIF (mutual exclusivity)
    setSelectedGif(null);
    setImageError(null);

    // Show local preview immediately
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setImageUploading(true);

    // Expand if not already
    if (!expanded) {
      setExpanded(true);
      requestAnimationFrame(() => editorRef.current?.focus());
    }

    try {
      const publicUrl = await onImageUpload(file);
      setImageUrl(publicUrl);
    } catch {
      setImageError('Upload failed');
      setImagePreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } finally {
      setImageUploading(false);
    }
  }

  function handleSubmit(text: string) {
    if (!canSubmit) return;

    const mentions = editorRef.current?.getMentions() ?? [];
    const mentionedUserIds = editorRef.current?.getMentionedUserIds() ?? [];
    const bodyJson = editorRef.current?.getBodyJson();

    let media: ThoughtComposerMedia | undefined;
    if (selectedGif) {
      media = { gifUrl: selectedGif.url, gifId: selectedGif.id, gifPlatform: 'klipy' };
    } else if (imageUrl) {
      media = { imageUrl };
    }

    // Carry the serialized Lexical state so the rendered thought keeps its
    // inline mentions structured (shared MentionFromNode path), not flattened.
    if (bodyJson) {
      media = { ...media, bodyJson };
    }

    // Surface every inserted mention so the host can persist both the user
    // mentions and the football subjects an `@` named.
    if (mentions.length > 0) {
      media = { ...media, mentions };
    }
    if (mentionedUserIds.length > 0) {
      media = { ...media, mentionedUserIds };
    }

    onSubmit?.(text, media);
    // An edit leaves the editor as it is: the host closes the dialog or keeps it
    // open on an error, and clearing here would lose the author's text.
    if (editing) return;
    editorRef.current?.clear();
    editorRef.current?.blur();
    setHasText(false);
    setSelectedGif(null);
    clearImage();
    setActivePicker(null);
    // A composer with a card attached stays open: Post is the only way on from it.
    setExpanded(attachment != null);
  }

  function handleExpand() {
    if (disabled || expanded) return;
    setExpanded(true);
    requestAnimationFrame(() => editorRef.current?.focus());
  }

  function togglePicker(picker: ActivePicker) {
    if (!expanded) {
      setExpanded(true);
      requestAnimationFrame(() => editorRef.current?.focus());
    }
    setActivePicker((prev) => (prev === picker ? null : picker));
  }

  function handleGifSelect(gif: GifSelection) {
    // Clear any image (mutual exclusivity)
    clearImage();
    setSelectedGif(gif);
    setActivePicker(null);
  }

  function handleEmojiSelect(emoji: string) {
    editorRef.current?.insertText(emoji);
    setHasText(true);
  }

  function handleImageButtonClick() {
    if (onImageUpload) {
      fileInputRef.current?.click();
    } else {
      onImageClick?.();
    }
  }

  // Preview for both GIF and image
  const hasMediaPreview = selectedGif || imagePreview;
  const actions =
    typeof composerActions === 'function'
      ? composerActions(editor, handleExpand, () =>
          handleSubmit(editorRef.current?.getText() ?? '')
        )
      : composerActions;

  return (
    <div
      data-slot="thought-composer"
      data-compact={compact || undefined}
      className={cn(
        'flex flex-col rounded-[4px] border border-white/[0.05] bg-[#151515]/90 shadow-[0_18px_60px_rgba(0,0,0,0.24)] backdrop-blur-[18px]',
        // Phone padding is 16px so five controls and Create share one line at 390px.
        compact ? 'min-h-[120px] gap-3 px-4 py-3' : 'min-h-[168px] gap-6 px-4 py-5 sm:px-7 sm:py-7',
        disabled && 'opacity-50',
        className
      )}
      {...props}
    >
      {/* Hidden file input for image uploads */}
      {onImageUpload && (
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          className="hidden"
          onChange={handleFileSelect}
        />
      )}

      {/* Prompt row — compact mode drops the avatar + click-to-expand wrapper */}
      {compact ? (
        <div className="flex-1 min-w-0">
          <MiniEditor
            placeholder={`${placeholder}`}
            initialBodyJson={initialBodyJson}
            initialText={initialText}
            submitOn="mod-enter"
            maxLength={MAX_CHARS}
            multiline
            disabled={disabled}
            editorRef={editorRef}
            onSubmit={handleSubmit}
            onChange={(text, isEmpty) => {
              setHasText(text.length > 0);
              setHasEditorContent(!isEmpty);
              if (onChange) {
                const mentions = editorRef.current?.getMentions() ?? [];
                onChange(text, mentions, editorRef.current?.getBodyJson());
              }
            }}
            onRemainingChange={setRemaining}
            onMentionSearch={onMentionSearch}
            extraNodes={extraNodes}
            plugins={plugins}
            onEditorReady={setEditor}
            // text-base (16px) below `sm`, THEN down to the compact 14px
            // desktop size — MiniEditor's own ContentEditable already defaults
            // to this exact responsive pair, but a plain `text-sm` here (no
            // breakpoint) clobbers it back to a flat 14px at every width via
            // the class merge, which is under iOS Safari's 16px auto-zoom-on-
            // focus threshold. Same fix as game-block.tsx's inputs.
            className="min-h-[60px] text-base font-medium leading-6 text-foreground sm:text-sm"
            placeholderClassName="text-base font-medium leading-6 text-white/45 sm:text-sm"
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {/* Header row: avatar + name/handle, left-aligned. The avatar no
              longer gutters the content — it sits ABOVE a full-width input so
              blocks inserted into the editor (lineup / game cards) get the
              whole composer width instead of a narrow right column. When no
              name/handle is supplied the header is the avatar alone.

              With `showAvatar` off and nothing else to put in it, the row is
              not rendered at all. Keeping an empty header would keep its
              gap-3.5 too, which is the space the caller turned the avatar off
              to get back. */}
          {(showAvatar || displayName || handle) && (
            <div data-slot="thought-composer-header" className="flex items-center gap-3">
              {showAvatar && (
                <Avatar className="size-9 shrink-0">
                  {avatarUrl && <AvatarImage src={avatarUrl} alt="Your avatar" />}
                  <AvatarFallback>{initials ?? '?'}</AvatarFallback>
                </Avatar>
              )}
              {(displayName || handle) && (
                <div className="flex min-w-0 flex-col leading-tight">
                  {displayName && (
                    <span className="truncate text-sm font-semibold text-foreground">
                      {displayName}
                    </span>
                  )}
                  {handle && <span className="truncate text-xs text-white/45">@{handle}</span>}
                </div>
              )}
            </div>
          )}

          {/* Full-width content: the editable surface (and any blocks inserted
              into it) spans the whole composer. Click-to-expand lives here. */}
          <div className="cursor-text" onClick={handleExpand}>
            {expanded ? (
              <MiniEditor
                placeholder={withEllipsis(placeholder)}
                initialBodyJson={initialBodyJson}
                initialText={initialText}
                submitOn="mod-enter"
                maxLength={MAX_CHARS}
                multiline
                disabled={disabled}
                editorRef={editorRef}
                onSubmit={handleSubmit}
                onChange={(text, isEmpty) => {
                  setHasText(text.length > 0);
                  setHasEditorContent(!isEmpty);
                  if (onChange) {
                    const mentions = editorRef.current?.getMentions() ?? [];
                    onChange(text, mentions);
                  }
                }}
                onRemainingChange={setRemaining}
                onMentionSearch={onMentionSearch}
                extraNodes={extraNodes}
                plugins={plugins}
                onEditorReady={setEditor}
                // See the compact MiniEditor above: text-base below `sm` so
                // focusing this on a touch device doesn't auto-zoom.
                className="min-h-[34px] text-base font-medium leading-6 text-foreground sm:text-sm"
                placeholderClassName="text-base font-medium leading-6 text-white/45 sm:text-sm"
              />
            ) : (
              // Matches the MiniEditor placeholder's size above so nothing
              // visibly resizes the instant this collapsed prompt is clicked
              // into the real (auto-zoom-safe) editable placeholder.
              <span className="text-base font-medium leading-6 text-white/45 select-none sm:text-sm">
                {withEllipsis(placeholder)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Attached card (an Issue card): sits under the text, above the actions */}
      {hasAttachment && <div data-slot="thought-composer-attachment">{attachment}</div>}

      {/* Media preview (GIF or image — mutually exclusive) */}
      <AnimatePresence>
        {hasMediaPreview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="relative inline-block max-w-[240px] overflow-hidden rounded-[6px] border border-white/[0.06]">
              <img
                src={selectedGif ? selectedGif.previewUrl : (imagePreview ?? undefined)}
                alt={selectedGif ? selectedGif.title : 'Image preview'}
                className="block max-h-[180px] w-full object-cover"
              />
              {/* Upload spinner overlay */}
              {imageUploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <SpinnerGap weight="bold" className="size-6 animate-spin text-white" />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (selectedGif) setSelectedGif(null);
                  else clearImage();
                }}
                className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-black/70 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/90 hover:text-white"
                aria-label={selectedGif ? 'Remove GIF' : 'Remove image'}
              >
                <X weight="bold" className="size-2.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image error message */}
      {imageError && <p className="text-xs text-red-100">{imageError}</p>}

      {/* Bottom row: the toolbar on the text column (left), count and Create
          (right), on one line. `flex-wrap` stays only as an overflow guard for
          a very narrow host; at 390px the full toolbar and Create fit. Compact
          mode (the grade-submission sheet) keeps its full-width
          `justify-between` split. */}
      <div
        className={cn('mt-auto flex items-center gap-4', compact ? 'justify-between' : 'flex-wrap')}
      >
        <div data-slot="thought-composer-toolbar" className="flex items-center gap-6">
          {showImageButton && (
            <ThoughtComposerToolbarButton
              aria-label="Add image"
              onClick={handleImageButtonClick}
              disabled={disabled || imageUploading}
            >
              <Image weight="regular" className="size-5" />
            </ThoughtComposerToolbarButton>
          )}
          {showGifButton && (
            <ThoughtComposerToolbarButton
              aria-label="Add GIF"
              className={cn(activePicker === 'gif' && 'text-white')}
              onClick={() => {
                if (useBuiltInGif) togglePicker('gif');
                else onGifClick?.();
              }}
              disabled={disabled}
            >
              <Gif weight="regular" className="size-5" />
            </ThoughtComposerToolbarButton>
          )}
          {showEmojiButton && (
            <ThoughtComposerToolbarButton
              aria-label="Add emoji"
              className={cn(activePicker === 'emoji' && 'text-white')}
              onClick={() => {
                if (useBuiltInEmoji) togglePicker('emoji');
                else onEmojiClick?.();
              }}
              disabled={disabled}
            >
              <Smiley weight="regular" className="size-5" />
            </ThoughtComposerToolbarButton>
          )}
          {/* Host-provided actions (e.g. the game blocks menu). The hairline is
              this wrapper's ::before, 1 by 16px, pulled into the middle of the
              24px gap so the rhythm holds; `empty:hidden` drops both when the
              host renders nothing. The render-function form receives the inner
              editor, `expand` (the toolbar renders before MiniEditor mounts)
              and `submit`. */}
          {actions != null && actions !== false && (
            <div
              data-slot="thought-composer-actions"
              className="flex items-center gap-6 before:-mx-3 before:h-4 before:w-px before:shrink-0 before:bg-white/10 before:content-[''] empty:hidden"
            >
              {actions}
            </div>
          )}
        </div>

        {expanded && !compact && (
          <div className="ml-auto flex items-center gap-3">
            {hasText && (
              <span
                data-slot="thought-composer-remaining"
                className={cn(
                  'text-xs tabular-nums',
                  isOverLimit
                    ? 'text-red-100'
                    : remaining <= 50
                      ? 'text-yellow-500'
                      : 'text-muted-foreground'
                )}
              >
                {remaining}
              </span>
            )}
            {editing && onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="rounded-[4px] px-6 py-2"
              >
                Cancel
              </Button>
            )}
            <Button
              variant={canSubmit ? 'default' : 'outline'}
              data-shimmer="slow"
              disabled={!canSubmit}
              onClick={() => {
                const text = editorRef.current?.getText() ?? '';
                handleSubmit(text);
              }}
              className={cn(
                'w-[100px] rounded-[4px] px-6 py-2 backdrop-blur-[15px]',
                canSubmit
                  ? 'bg-red-300 border-red-100 hover:bg-red-100'
                  : 'bg-grey-200 border-grey-300 hover:bg-grey-200 hover:border-[#807c7c]'
              )}
            >
              {editing ? submitLabel : 'Create'}
            </Button>
          </div>
        )}

        {/* Compact mode: just show the remaining-chars counter — submit owned by host */}
        {compact && hasText && (
          <span
            data-slot="thought-composer-remaining"
            className={cn(
              'text-xs tabular-nums',
              isOverLimit
                ? 'text-red-100'
                : remaining <= 50
                  ? 'text-yellow-500'
                  : 'text-muted-foreground'
            )}
          >
            {remaining}
          </span>
        )}
      </div>

      {/* Picker panel */}
      <AnimatePresence>
        {activePicker && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {activePicker === 'gif' && gifs !== undefined && (
              <GifPicker
                gifs={gifs}
                loading={gifsLoading}
                error={gifsError}
                onSearch={onGifSearch}
                onRetry={onGifRetry}
                onGifSelect={handleGifSelect}
                className="w-full border-0 shadow-none"
              />
            )}
            {activePicker === 'emoji' && (
              <EmojiPicker
                onEmojiSelect={handleEmojiSelect}
                className="w-full border-0 shadow-none"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export {
  ThoughtComposer,
  ThoughtComposerToolbarButton,
  type ThoughtComposerProps,
  type ThoughtComposerMedia,
};
