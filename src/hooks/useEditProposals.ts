import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";
import type { NostrEvent } from "@nostrify/nostrify";

/**
 * Hook to fetch edit proposals and edits for a kind:1 event
 */
export function useEditProposals(eventId: string, originalAuthor: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['edits', eventId],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      
      const edits = await nostr.query(
        [{ kinds: [1010], '#e': [eventId], limit: 100 }],
        { signal }
      );

      // Separate by author edits vs proposals
      const authorEdits = edits
        .filter(e => e.pubkey === originalAuthor)
        .sort((a, b) => b.created_at - a.created_at);

      const proposals = edits
        .filter(e => e.pubkey !== originalAuthor)
        .sort((a, b) => b.created_at - a.created_at);

      return {
        all: edits,
        authorEdits,
        proposals,
        latestEdit: authorEdits[0] || null,
      };
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to create an edit or edit proposal
 */
export function useCreateEdit() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      eventId,
      eventAuthor,
      newContent,
      summary,
      relayHint,
    }: { 
      eventId: string;
      eventAuthor: string;
      newContent: string;
      summary?: string;
      relayHint?: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to edit');
      }

      const isAuthor = user.pubkey === eventAuthor;
      const tags: string[][] = [
        ['e', eventId, relayHint || ''],
      ];

      // If not the author, this is a proposal - add p tag and optional summary
      if (!isAuthor) {
        tags.push(['p', eventAuthor, relayHint || '']);
        if (summary) {
          tags.push(['summary', summary]);
        }
      }

      const event = await user.signer.signEvent({
        kind: 1010,
        content: newContent,
        tags,
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(event, { signal: AbortSignal.timeout(5000) });
      return event;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['edits', variables.eventId] });
    },
  });
}

/**
 * Hook to accept an edit proposal (author only)
 */
export function useAcceptEditProposal() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      eventId,
      proposalContent,
      relayHint,
    }: { 
      eventId: string;
      proposalContent: string;
      relayHint?: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to accept proposal');
      }

      // Create a new kind:1010 with the proposal content
      const event = await user.signer.signEvent({
        kind: 1010,
        content: proposalContent,
        tags: [
          ['e', eventId, relayHint || ''],
        ],
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(event, { signal: AbortSignal.timeout(5000) });
      return event;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['edits', variables.eventId] });
    },
  });
}
