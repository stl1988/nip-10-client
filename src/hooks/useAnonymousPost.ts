import { useMutation } from "@tanstack/react-query";
import { useNostr } from "@nostrify/react";
import { generateSecretKey, getPublicKey, finalizeEvent } from 'nostr-tools';
import { nip19 } from 'nostr-tools';
import type { NostrEvent } from "@nostrify/nostrify";

export interface AnonymousPostResult {
  event: NostrEvent;
  keypair: {
    secretKey: Uint8Array;
    pubkey: string;
    nsec: string;
    npub: string;
  };
}

/**
 * Hook for publishing events anonymously with a newly generated keypair
 * Each call generates a new random keypair and returns it
 */
export function useAnonymousPost() {
  const { nostr } = useNostr();

  return useMutation({
    mutationFn: async (event: Omit<NostrEvent, 'id' | 'pubkey' | 'sig' | 'created_at'>): Promise<AnonymousPostResult> => {
      // Generate a new keypair for this anonymous post
      const secretKey = generateSecretKey();
      const pubkey = getPublicKey(secretKey);

      const tags = event.tags ?? [];

      // Add the client tag if it doesn't exist
      if (location.protocol === "https:" && !tags.some(([name]) => name === "client")) {
        tags.push(["client", location.hostname]);
      }

      // Create and sign the event
      const signedEvent = finalizeEvent({
        kind: event.kind,
        content: event.content ?? "",
        tags,
        created_at: Math.floor(Date.now() / 1000),
      }, secretKey);

      // Publish to relays
      await nostr.event(signedEvent, { signal: AbortSignal.timeout(5000) });

      // Return event and keypair
      return {
        event: signedEvent,
        keypair: {
          secretKey,
          pubkey,
          nsec: nip19.nsecEncode(secretKey),
          npub: nip19.npubEncode(pubkey),
        },
      };
    },
    onError: (error) => {
      console.error("Failed to publish anonymous event:", error);
    },
    onSuccess: (data) => {
      console.log("Anonymous event published successfully:", data.event);
    },
  });
}
