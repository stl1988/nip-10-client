import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";
import type { NostrEvent } from "@nostrify/nostrify";

/**
 * Hook to fetch reactions for an event
 */
export function useReactions(eventId: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['reactions', eventId],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      
      const reactions = await nostr.query(
        [{ kinds: [7], '#e': [eventId], limit: 500 }],
        { signal }
      );

      // Group reactions by type
      const grouped = {
        likes: reactions.filter(r => r.content === '+' || r.content === ''),
        dislikes: reactions.filter(r => r.content === '-'),
        custom: reactions.filter(r => r.content !== '+' && r.content !== '-' && r.content !== ''),
      };

      return {
        all: reactions,
        ...grouped,
      };
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to create or remove a reaction
 */
export function useReaction() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  const createReaction = useMutation({
    mutationFn: async ({ 
      eventId, 
      content, 
      eventAuthor,
      eventKind,
      relayHint,
    }: { 
      eventId: string; 
      content: string;
      eventAuthor: string;
      eventKind?: number;
      relayHint?: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to react');
      }

      const tags: string[][] = [
        ['e', eventId, relayHint || '', eventAuthor],
        ['p', eventAuthor, relayHint || ''],
      ];

      if (eventKind !== undefined) {
        tags.push(['k', String(eventKind)]);
      }

      const event = await user.signer.signEvent({
        kind: 7,
        content,
        tags,
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(event, { signal: AbortSignal.timeout(5000) });
      return event;
    },
    onSuccess: (_, variables) => {
      // Invalidate reactions query to refresh
      queryClient.invalidateQueries({ queryKey: ['reactions', variables.eventId] });
    },
  });

  const removeReaction = useMutation({
    mutationFn: async ({ 
      reactionEventId,
      targetEventId,
    }: { 
      reactionEventId: string;
      targetEventId: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to remove reaction');
      }

      // Create a deletion request (kind 5)
      const event = await user.signer.signEvent({
        kind: 5,
        content: 'Deleting reaction',
        tags: [['e', reactionEventId]],
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(event, { signal: AbortSignal.timeout(5000) });
      return event;
    },
    onSuccess: (_, variables) => {
      // Invalidate reactions query to refresh
      queryClient.invalidateQueries({ queryKey: ['reactions', variables.targetEventId] });
    },
  });

  return { createReaction, removeReaction };
}

/**
 * Hook to check if current user has reacted to an event
 */
export function useUserReaction(eventId: string, content: string) {
  const { user } = useCurrentUser();
  const { data: reactions } = useReactions(eventId);

  if (!user || !reactions) return null;

  return reactions.all.find(
    r => r.pubkey === user.pubkey && r.content === content
  );
}
