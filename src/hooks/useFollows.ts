import { useQuery } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";

/**
 * Hook to fetch the follow list (kind 3) for a user
 */
export function useFollows(pubkey: string | undefined) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['follows', pubkey],
    queryFn: async (c) => {
      if (!pubkey) return [];

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      
      const events = await nostr.query(
        [{ kinds: [3], authors: [pubkey], limit: 1 }],
        { signal }
      );

      if (events.length === 0) return [];

      // Extract p tags (followed pubkeys)
      const followedPubkeys = events[0].tags
        .filter(([name]) => name === 'p')
        .map(([_, pubkey]) => pubkey);

      return followedPubkeys;
    },
    enabled: !!pubkey,
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook to get current user's follows
 */
export function useCurrentUserFollows() {
  const { user } = useCurrentUser();
  return useFollows(user?.pubkey);
}

/**
 * Hook to check if current user follows a specific pubkey
 */
export function useIsFollowing(targetPubkey: string | undefined) {
  const { data: follows } = useCurrentUserFollows();
  
  if (!targetPubkey || !follows) return false;
  
  return follows.includes(targetPubkey);
}
