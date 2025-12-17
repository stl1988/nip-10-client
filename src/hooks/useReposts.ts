import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";
import type { NostrEvent } from "@nostrify/nostrify";

/**
 * Hook to fetch reposts for an event
 */
export function useReposts(eventId: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['reposts', eventId],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);

      // Fetch both kind 6 (text note reposts) and kind 16 (generic reposts)
      const reposts = await nostr.query(
        [{ kinds: [6, 16], '#e': [eventId], limit: 200 }],
        { signal }
      );

      return reposts;
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to create a repost
 */
export function useRepost() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      event,
      relayHint,
    }: {
      event: NostrEvent;
      relayHint?: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to repost');
      }

      // Determine repost kind based on original event kind
      const repostKind = event.kind === 1 ? 6 : 16;

      const tags: string[][] = [
        ['e', event.id, relayHint || '', event.pubkey],
        ['p', event.pubkey, relayHint || ''],
      ];

      // For generic reposts (kind 16), add k tag
      if (repostKind === 16) {
        tags.push(['k', String(event.kind)]);
      }

      // Content is the stringified JSON of the reposted event
      const content = JSON.stringify(event);

      const repostEvent = await user.signer.signEvent({
        kind: repostKind,
        content,
        tags,
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(repostEvent, { signal: AbortSignal.timeout(5000) });
      return repostEvent;
    },
    onSuccess: (_, variables) => {
      // Invalidate reposts query to refresh
      queryClient.invalidateQueries({ queryKey: ['reposts', variables.event.id] });
    },
  });
}

/**
 * Hook to check if current user has reposted an event
 * Returns the repost event if found, null otherwise
 */
export function useUserRepost(eventId: string) {
  const { user } = useCurrentUser();
  const { data: reposts } = useReposts(eventId);

  if (!user || !reposts) return null;

  return reposts.find(r => r.pubkey === user.pubkey) || null;
}

/**
 * Hook to check if current user has reposted an event (boolean)
 */
export function useHasReposted(eventId: string) {
  return useUserRepost(eventId) !== null;
}

/**
 * Hook to delete a repost
 */
export function useDeleteRepost() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      repostEventId,
      originalEventId,
    }: {
      repostEventId: string;
      originalEventId: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to delete repost');
      }

      // Create a deletion request (kind 5)
      const event = await user.signer.signEvent({
        kind: 5,
        content: 'Deleting repost',
        tags: [
          ['e', repostEventId],
          ['k', '6'], // Could be 6 or 16, but relays should handle both
        ],
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(event, { signal: AbortSignal.timeout(5000) });
      return event;
    },
    onSuccess: (_, variables) => {
      // Invalidate reposts query to refresh
      queryClient.invalidateQueries({ queryKey: ['reposts', variables.originalEventId] });
    },
  });
}
