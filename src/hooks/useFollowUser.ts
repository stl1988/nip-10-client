import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from './useCurrentUser';
import { useCurrentUserFollows } from './useFollows';
import { useNostrPublish } from './useNostrPublish';

export function useFollowUser() {
  const { user } = useCurrentUser();
  const { data: currentFollows } = useCurrentUserFollows();
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ pubkey, follow }: { pubkey: string; follow: boolean }) => {
      if (!user || !currentFollows) {
        throw new Error('User not logged in or follows not loaded');
      }

      // Create new follow list
      let newFollows: string[];
      
      if (follow) {
        // Add to follows if not already following
        if (currentFollows.includes(pubkey)) {
          return; // Already following
        }
        newFollows = [...currentFollows, pubkey];
      } else {
        // Remove from follows
        newFollows = currentFollows.filter(p => p !== pubkey);
      }

      // Create kind 3 event with p tags for each followed pubkey
      const tags = newFollows.map(p => ['p', p]);

      await publishEvent({
        kind: 3,
        content: '', // Kind 3 content is typically empty or JSON metadata
        tags,
      });
    },
    onSuccess: (_, variables) => {
      // Invalidate follows queries to refetch
      queryClient.invalidateQueries({ queryKey: ['follows', user?.pubkey] });
      queryClient.invalidateQueries({ queryKey: ['follows'] });
    },
  });
}

export function useIsFollowing(targetPubkey: string | undefined) {
  const { data: follows } = useCurrentUserFollows();
  
  if (!targetPubkey || !follows) return false;
  
  return follows.includes(targetPubkey);
}
