import { useQuery } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import type { NostrEvent } from "@nostrify/nostrify";

/**
 * Extract thread information from NIP-10 tags
 */
export function getThreadInfo(event: NostrEvent) {
  const eTags = event.tags.filter(([name]) => name === 'e');

  let rootId: string | null = null;
  let replyId: string | null = null;

  // Check for marked tags (preferred)
  const rootTag = eTags.find(([_, __, ___, marker]) => marker === 'root');
  const replyTag = eTags.find(([_, __, ___, marker]) => marker === 'reply');

  if (rootTag) {
    rootId = rootTag[1];
  }

  if (replyTag) {
    replyId = replyTag[1];
  }

  // Fallback to positional tags if no marked tags
  if (!rootId && !replyId && eTags.length > 0) {
    if (eTags.length === 1) {
      // Single e tag is the reply target
      replyId = eTags[0][1];
    } else if (eTags.length >= 2) {
      // First is root, last is reply
      rootId = eTags[0][1];
      replyId = eTags[eTags.length - 1][1];
    }
  }

  return {
    rootId,
    replyId,
    isReply: !!replyId || !!rootId,
    isTopLevelReply: !!rootId && !replyId,
  };
}

/**
 * Hook to fetch recent posts (kind:1)
 */
export function usePosts(limit: number = 50, authors?: string[]) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['posts', limit, authors],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);

      const filter: Record<string, unknown> = { kinds: [1], limit };
      if (authors && authors.length > 0) {
        filter.authors = authors;
      }

      const events = await nostr.query(
        [filter],
        { signal }
      );

      return events.sort((a, b) => b.created_at - a.created_at);
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to fetch a single post by ID
 */
export function usePost(eventId: string | undefined) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['post', eventId],
    queryFn: async (c) => {
      if (!eventId) return null;

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);

      const events = await nostr.query(
        [{ kinds: [1], ids: [eventId] }],
        { signal }
      );

      return events[0] || null;
    },
    enabled: !!eventId,
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook to fetch replies to a post
 */
export function useReplies(eventId: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['replies', eventId],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);

      const events = await nostr.query(
        [{ kinds: [1], '#e': [eventId], limit: 200 }],
        { signal }
      );

      // Filter to only include actual replies (events that reference this as reply or root)
      const replies = events.filter(event => {
        const { rootId, replyId } = getThreadInfo(event);
        return rootId === eventId || replyId === eventId;
      });

      return replies.sort((a, b) => a.created_at - b.created_at);
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to fetch thread context (root post and all replies)
 */
export function useThread(eventId: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['thread', eventId],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);

      // First, get the event itself
      const [event] = await nostr.query(
        [{ kinds: [1], ids: [eventId] }],
        { signal }
      );

      if (!event) return null;

      const { rootId } = getThreadInfo(event);

      // If this is a reply, fetch the root
      let rootEvent = event;
      if (rootId) {
        const [root] = await nostr.query(
          [{ kinds: [1], ids: [rootId] }],
          { signal }
        );
        if (root) rootEvent = root;
      }

      // Fetch all replies to the root
      const replies = await nostr.query(
        [{ kinds: [1], '#e': [rootEvent.id], limit: 500 }],
        { signal }
      );

      return {
        root: rootEvent,
        replies: replies.sort((a, b) => a.created_at - b.created_at),
        currentEvent: event,
      };
    },
    staleTime: 30000,
  });
}

/**
 * Hook to fetch posts by a specific author
 */
export function useUserPosts(pubkey: string | undefined, limit: number = 50) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['user-posts', pubkey, limit],
    queryFn: async (c) => {
      if (!pubkey) return [];

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);

      const events = await nostr.query(
        [{ kinds: [1], authors: [pubkey], limit }],
        { signal }
      );

      return events.sort((a, b) => b.created_at - a.created_at);
    },
    enabled: !!pubkey,
    staleTime: 30000,
  });
}
