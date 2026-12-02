/**
 * Celebration reactions: recognising "like / share / save / reply" buttons on
 * any website from their accessible labels — never by changing them. Labels
 * are what screen readers announce, so they are far more stable than CSS
 * classes and work on most sites without site-specific rules.
 */

export type ReactionKind = 'like' | 'share' | 'save' | 'comment';
export const REACTION_KINDS: ReactionKind[] = ['like', 'share', 'save', 'comment'];

// Whole-word-ish patterns in English, Turkish and a few common languages.
const PATTERNS: [ReactionKind, RegExp][] = [
  ['like', /(^|[^a-zçğıöşü])(like|liked|favou?rite|heart|love|up ?vote|kudos|clap|star(?![a-z])|beğen|beğeni|favori|j'aime|gefällt|me gusta|curtir|mi piace)/i],
  ['share', /(^|[^a-zçğıöşü])(share|repost|retweet|reblog|paylaş|yeniden paylaş|teilen|partager|compartir|condividi)/i],
  ['save', /(^|[^a-zçğıöşü])(save|bookmark|watch later|kaydet|yer imi|yer işareti|sonra izle|speichern|enregistrer|guardar|salva)/i],
  ['comment', /(^|[^a-zçğıöşü])(reply|comment|send|yanıtla|yorum|gönder|antworten|répondre|responder|rispondi)/i],
];

/** Taking a like back, removing a bookmark… — no celebration for those. */
const UNDO = /(unlike|un-like|remove|undo|unsave|unbookmark|vazgeç|kaldır|geri al|beğenmekten|entfernen|retirer|quitar)/i;

/**
 * Dislikes must never be celebrated. Turkish needs care: "beğen" is like, but
 * "beğenme" (YouTube's dislike) is its negative — while "beğenmek" is like again.
 */
const DISLIKE = /(dislike|down ?vote|beğenme(?!k)|beğenmedim|beğenmiyorum|je n'aime pas|no me gusta|gefällt mir nicht|non mi piace)/i;

/** Revealing things ("Show 9 more comments", "View replies") is browsing, not an action. */
const BROWSE = /(^|[^a-zçğıöşü])(show|expand|view|see|load|more|göster|gör|daha fazla|genişlet)([^a-zçğıöşü]|$)/i;

/** A link whose entire label is one action word (Hacker News "upvote", Ekşi "favorilere ekle") is an action, not navigation. */
const ACTION_WORD = /^(up ?vote|like|beğen|favou?rite|favori|favorilere ekle|clap|star|save|kaydet|share|paylaş)$/i;

/** data-testid values sites use for these buttons (e.g. X uses "like" / "unlike"). */
const TESTIDS: Record<string, ReactionKind | null> = {
  like: 'like',
  unlike: null,
  retweet: 'share',
  unretweet: null,
  bookmark: 'save',
  removebookmark: null,
  reply: 'comment',
};

export function classifyLabel(label: string): ReactionKind | null {
  const text = label.trim().toLowerCase();
  if (!text || text.length > 120 || UNDO.test(text) || DISLIKE.test(text) || BROWSE.test(text)) return null;
  for (const [kind, re] of PATTERNS) if (re.test(text)) return kind;
  return null;
}

const INTERACTIVE = 'button, a, [role="button"], [role="link"], [role="menuitem"], [role="switch"], [role="checkbox"], [tabindex]';

/** The accessible label of an element, from the cheapest reliable sources. */
function labelOf(el: Element): string {
  const parts = [el.getAttribute('aria-label'), el.getAttribute('title')];
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) for (const id of labelledBy.split(/\s+/)) parts.push(el.ownerDocument.getElementById(id)?.textContent ?? null);
  // Icon-only buttons (e.g. Instagram) often label the inner <svg> instead. Only look
  // inside small elements, so clicking a whole post card never counts as its Like.
  if (el.getElementsByTagName('*').length <= 20) {
    const inner = el.querySelector('svg[aria-label], [aria-label], [title]');
    parts.push(inner?.getAttribute('aria-label') ?? inner?.getAttribute('title') ?? null);
  }
  const text = (el as HTMLElement).innerText?.trim();
  if (text && text.length <= 24) parts.push(text);
  return parts.filter(Boolean).join(' · ');
}

/**
 * Walks the click's composed path (so it also sees inside sites' shadow DOM)
 * and returns the first interactive element we recognise, if any.
 */
export function recognize(path: EventTarget[]): { kind: ReactionKind; el: Element } | null {
  let hops = 0;
  for (const node of path) {
    if (!(node instanceof Element)) continue;
    if (++hops > 8) break;
    if (node.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return null;
    if (!node.matches(INTERACTIVE)) continue;
    // Pressing an already "on" toggle means taking it back.
    if (node.getAttribute('aria-pressed') === 'true' || node.getAttribute('aria-checked') === 'true') return null;
    const testid = node.getAttribute('data-testid')?.toLowerCase();
    if (testid && testid in TESTIDS) {
      const kind = TESTIDS[testid];
      return kind ? { kind, el: node } : null;
    }
    // A real navigation link ("Liked videos", "Saved posts") is not an action —
    // unless its whole label is a single action word.
    const label = labelOf(node);
    const href = node.getAttribute('href');
    const isNavLink = node.tagName === 'A' && href && !href.startsWith('#') && !/^javascript:/i.test(href) && node.getAttribute('role') !== 'button';
    if (isNavLink && !label.split(' · ').some((part) => ACTION_WORD.test(part.trim()))) return null;
    const kind = classifyLabel(label);
    if (kind) return { kind, el: node };
    // The nearest interactive ancestor decides; don't keep climbing into containers.
    return null;
  }
  return null;
}
