import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";

/**
 * Hook to delete a post using NIP-09 deletion request
 */
export function useDeletePost() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      eventId, 
      eventKind,
      reason,
    }: { 
      eventId: string;
      eventKind: number;
      reason?: string;
    }) => {
      if (!user) {
        throw new Error('Must be logged in to delete posts');
      }

      // Create a deletion request (kind 5)
      const event = await user.signer.signEvent({
        kind: 5,
        content: reason || 'Deleted',
        tags: [
          ['e', eventId],
          ['k', String(eventKind)],
        ],
        created_at: Math.floor(Date.now() / 1000),
      });

      await nostr.event(event, { signal: AbortSignal.timeout(5000) });
      return event;
    },
    onSuccess: () => {
      // Invalidate all post queries to refresh the feed
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['user-posts'] });
      queryClient.invalidateQueries({ queryKey: ['thread'] });
    },
  });
}
