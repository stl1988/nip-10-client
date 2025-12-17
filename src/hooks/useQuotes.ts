import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";

/**
 * Hook to fetch quote posts for an event
 */
export function useQuotes(eventId: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['quotes', eventId],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      
      // Fetch kind 1 events with q tags referencing this event
      const quotes = await nostr.query(
        [{ kinds: [1], '#q': [eventId], limit: 200 }],
        { signal }
      );

      return quotes;
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to check if current user has quoted an event
 * Returns the quote event if found, null otherwise
 */
export function useUserQuote(eventId: string) {
  const { user } = useCurrentUser();
  const { data: quotes } = useQuotes(eventId);

  if (!user || !quotes) return null;

  return quotes.find(q => q.pubkey === user.pubkey) || null;
}

/**
 * Hook to delete a quote post
 */
export function useDeleteQuote() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      quoteEventId,
      originalEventId,
    }: { 
      quoteEventId: string;
      originalEventId: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to delete quote');
      }

      // Create a deletion request (kind 5)
      const event = await user.signer.signEvent({
        kind: 5,
        content: 'Deleting quote post',
        tags: [
          ['e', quoteEventId],
          ['k', '1'],
        ],
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(event, { signal: AbortSignal.timeout(5000) });
      return event;
    },
    onSuccess: (_, variables) => {
      // Invalidate queries to refresh
      queryClient.invalidateQueries({ queryKey: ['quotes', variables.originalEventId] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}
