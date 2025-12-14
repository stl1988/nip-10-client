import { useState } from "react";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";
import { useAppContext } from "./useAppContext";
import type { NostrEvent } from "@nostrify/nostrify";

export interface RelayResponse {
  relay: string;
  status: 'pending' | 'success' | 'error';
  message?: string;
  timestamp: number;
}

export interface UploadProgress {
  server: string;
  status: 'uploading' | 'success' | 'error';
  progress?: number;
  message?: string;
  url?: string;
  timestamp: number;
}

export interface PublishProgress {
  relays: RelayResponse[];
  uploads: UploadProgress[];
  isPublishing: boolean;
  error: string | null;
}

/**
 * Hook to publish events with detailed progress tracking for relays and file uploads
 */
export function usePublishWithProgress() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const { config } = useAppContext();
  const [progress, setProgress] = useState<PublishProgress>({
    relays: [],
    uploads: [],
    isPublishing: false,
    error: null,
  });

  const resetProgress = () => {
    setProgress({
      relays: [],
      uploads: [],
      isPublishing: false,
      error: null,
    });
  };

  const publishEvent = async (event: Omit<NostrEvent, 'id' | 'pubkey' | 'sig' | 'created_at'>) => {
    if (!user) {
      throw new Error('Must be logged in to publish');
    }

    resetProgress();
    setProgress(prev => ({ ...prev, isPublishing: true }));

    try {
      const tags = event.tags ?? [];

      // Add the client tag if it doesn't exist
      if (location.protocol === "https:" && !tags.some(([name]) => name === "client")) {
        tags.push(["client", location.hostname]);
      }

      const signedEvent = await user.signer.signEvent({
        kind: event.kind,
        content: event.content ?? "",
        tags,
        created_at: Math.floor(Date.now() / 1000),
      });

      // Get write relays
      const writeRelays = config.relayMetadata.relays
        .filter(r => r.write)
        .map(r => r.url);

      // Initialize relay responses
      setProgress(prev => ({
        ...prev,
        relays: writeRelays.map(relay => ({
          relay,
          status: 'pending' as const,
          timestamp: Date.now(),
        })),
      }));

      // Publish to each relay individually to track responses
      const publishPromises = writeRelays.map(async (relayUrl) => {
        try {
          const relay = nostr.relay(relayUrl);
          await relay.event(signedEvent, { signal: AbortSignal.timeout(10000) });
          
          setProgress(prev => ({
            ...prev,
            relays: prev.relays.map(r => 
              r.relay === relayUrl 
                ? { ...r, status: 'success' as const, message: 'Published', timestamp: Date.now() }
                : r
            ),
          }));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          setProgress(prev => ({
            ...prev,
            relays: prev.relays.map(r => 
              r.relay === relayUrl 
                ? { ...r, status: 'error' as const, message: errorMessage, timestamp: Date.now() }
                : r
            ),
          }));
        }
      });

      await Promise.allSettled(publishPromises);

      setProgress(prev => ({ ...prev, isPublishing: false }));
      return signedEvent;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setProgress(prev => ({
        ...prev,
        isPublishing: false,
        error: errorMessage,
      }));
      throw error;
    }
  };

  const uploadFile = async (file: File, servers: string[]) => {
    if (!user) {
      throw new Error('Must be logged in to upload files');
    }

    // Initialize upload progress
    setProgress(prev => ({
      ...prev,
      uploads: servers.map(server => ({
        server,
        status: 'uploading' as const,
        progress: 0,
        timestamp: Date.now(),
      })),
    }));

    const results: { server: string; url?: string; tags?: string[][]; error?: string }[] = [];

    for (const server of servers) {
      try {
        // Update progress
        setProgress(prev => ({
          ...prev,
          uploads: prev.uploads.map(u => 
            u.server === server 
              ? { ...u, progress: 50 }
              : u
          ),
        }));

        const formData = new FormData();
        formData.append('file', file);

        // Create NIP-98 auth header
        const authEvent = await user.signer.signEvent({
          kind: 27235,
          content: '',
          tags: [
            ['u', server],
            ['method', 'POST'],
          ],
          created_at: Math.floor(Date.now() / 1000),
        });

        const authHeader = `Nostr ${btoa(JSON.stringify(authEvent))}`;

        const response = await fetch(server, {
          method: 'POST',
          headers: {
            'Authorization': authHeader,
          },
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`);
        }

        const data = await response.json();
        const url = data.nip94_event?.tags?.find(([name]: string[]) => name === 'url')?.[1];

        setProgress(prev => ({
          ...prev,
          uploads: prev.uploads.map(u => 
            u.server === server 
              ? { 
                  ...u, 
                  status: 'success' as const, 
                  progress: 100, 
                  url,
                  message: data.message,
                  timestamp: Date.now(),
                }
              : u
          ),
        }));

        results.push({
          server,
          url,
          tags: data.nip94_event?.tags,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        
        setProgress(prev => ({
          ...prev,
          uploads: prev.uploads.map(u => 
            u.server === server 
              ? { 
                  ...u, 
                  status: 'error' as const, 
                  message: errorMessage,
                  timestamp: Date.now(),
                }
              : u
          ),
        }));

        results.push({
          server,
          error: errorMessage,
        });
      }
    }

    return results;
  };

  return {
    progress,
    publishEvent,
    uploadFile,
    resetProgress,
  };
}
