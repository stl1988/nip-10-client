import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";
import type { NostrEvent } from "@nostrify/nostrify";

/**
 * Hook to create a quote post (kind 1 with q tags)
 */
export function useQuote() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      event,
      quoteContent,
      relayHint,
    }: { 
      event: NostrEvent;
      quoteContent: string;
      relayHint?: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to quote');
      }

      const tags: string[][] = [
        ['q', event.id, relayHint || '', event.pubkey],
        ['p', event.pubkey, relayHint || ''],
        ['k', String(event.kind)],
      ];

      // Add client tag
      if (location.protocol === "https:") {
        tags.push(["client", location.hostname]);
      }

      const quoteEvent = await user.signer.signEvent({
        kind: 1,
        content: quoteContent,
        tags,
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(quoteEvent, { signal: AbortSignal.timeout(5000) });
      return quoteEvent;
    },
    onSuccess: () => {
      // Invalidate posts query to refresh
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}
