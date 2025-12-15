import { useState } from "react";
import { useNostr } from "@nostrify/react";
import { useCurrentUser } from "./useCurrentUser";
import { useAppContext } from "./useAppContext";
import type { NostrEvent } from "@nostrify/nostrify";

export interface RelayResponse {
  relay: string;
  status: 'pending' | 'connecting' | 'publishing' | 'success' | 'error';
  message?: string;
  timestamp: number;
}

export interface UploadProgress {
  server: string;
  status: 'pending' | 'uploading' | 'processing' | 'success' | 'error';
  progress: number;
  message?: string;
  url?: string;
  timestamp: number;
  fileSize?: number;
  uploadedSize?: number;
}

export interface PublishProgress {
  relays: RelayResponse[];
  uploads: UploadProgress[];
  isPublishing: boolean;
  isUploading: boolean;
  error: string | null;
  currentStep?: string;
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
      isUploading: false,
      error: null,
      currentStep: undefined,
    });
  };

  const updateRelayStatus = (relay: string, status: RelayResponse['status'], message?: string) => {
    setProgress(prev => ({
      ...prev,
      relays: prev.relays.map(r =>
        r.relay === relay
          ? { ...r, status, message, timestamp: Date.now() }
          : r
      ),
    }));
  };

  const updateUploadProgress = (server: string, updates: Partial<UploadProgress>) => {
    setProgress(prev => ({
      ...prev,
      uploads: prev.uploads.map(u =>
        u.server === server
          ? { ...u, ...updates, timestamp: Date.now() }
          : u
      ),
    }));
  };

  const publishEvent = async (event: Omit<NostrEvent, 'id' | 'pubkey' | 'sig' | 'created_at'>) => {
    if (!user) {
      throw new Error('Must be logged in to publish');
    }

    resetProgress();
    setProgress(prev => ({ ...prev, isPublishing: true, currentStep: 'Signing event...' }));

    try {
      const tags = event.tags ?? [];

      // Add the client tag if it doesn't exist
      if (location.protocol === "https:" && !tags.some(([name]) => name === "client")) {
        tags.push(["client", location.hostname]);
      }

      // Small delay to show signing step
      await new Promise(resolve => setTimeout(resolve, 100));

      const signedEvent = await user.signer.signEvent({
        kind: event.kind,
        content: event.content ?? "",
        tags,
        created_at: Math.floor(Date.now() / 1000),
      });

      setProgress(prev => ({ ...prev, currentStep: 'Publishing to relays...' }));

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
          updateRelayStatus(relayUrl, 'connecting', 'Connecting...');

          const relay = nostr.relay(relayUrl);

          updateRelayStatus(relayUrl, 'publishing', 'Publishing...');

          await relay.event(signedEvent, { signal: AbortSignal.timeout(10000) });

          updateRelayStatus(relayUrl, 'success', 'Published successfully');
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          updateRelayStatus(relayUrl, 'error', errorMessage);
        }
      });

      await Promise.allSettled(publishPromises);

      setProgress(prev => ({ ...prev, isPublishing: false, currentStep: 'Complete!' }));

      // Clear current step after a delay
      setTimeout(() => {
        setProgress(prev => ({ ...prev, currentStep: undefined }));
      }, 1000);

      return signedEvent;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setProgress(prev => ({
        ...prev,
        isPublishing: false,
        error: errorMessage,
        currentStep: 'Error occurred',
      }));
      throw error;
    }
  };

  const uploadFile = async (file: File, servers: string[]) => {
    if (!user) {
      throw new Error('Must be logged in to upload files');
    }

    setProgress(prev => ({ ...prev, isUploading: true, currentStep: 'Preparing uploads...' }));

    // Initialize upload progress
    setProgress(prev => ({
      ...prev,
      uploads: servers.map(server => ({
        server,
        status: 'pending' as const,
        progress: 0,
        timestamp: Date.now(),
        fileSize: file.size,
        uploadedSize: 0,
      })),
    }));

    const results: { server: string; url?: string; tags?: string[][]; error?: string }[] = [];

    for (const server of servers) {
      try {
        updateUploadProgress(server, {
          status: 'pending',
          progress: 0,
          message: 'Preparing authentication...',
        });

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

        updateUploadProgress(server, {
          status: 'uploading',
          progress: 5,
          message: 'Starting upload...',
        });

        const formData = new FormData();
        formData.append('file', file);

        // Use XMLHttpRequest for progress tracking
        const uploadPromise = new Promise<Response>((resolve, reject) => {
          const xhr = new XMLHttpRequest();

          xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
              const percentComplete = Math.round((e.loaded / e.total) * 90); // Reserve 10% for processing
              updateUploadProgress(server, {
                progress: percentComplete,
                uploadedSize: e.loaded,
                message: `Uploading... ${Math.round(e.loaded / 1024)}KB / ${Math.round(e.total / 1024)}KB`,
              });
            }
          });

          xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(new Response(xhr.responseText, {
                status: xhr.status,
                statusText: xhr.statusText,
              }));
            } else {
              reject(new Error(`Upload failed: ${xhr.statusText}`));
            }
          });

          xhr.addEventListener('error', () => {
            reject(new Error('Upload failed: Network error'));
          });

          xhr.addEventListener('abort', () => {
            reject(new Error('Upload cancelled'));
          });

          xhr.open('POST', server);
          xhr.setRequestHeader('Authorization', authHeader);
          xhr.send(formData);
        });

        const response = await uploadPromise;

        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`);
        }

        updateUploadProgress(server, {
          status: 'processing',
          progress: 95,
          message: 'Processing file...',
        });

        const data = await response.json();
        const url = data.nip94_event?.tags?.find(([name]: string[]) => name === 'url')?.[1];

        updateUploadProgress(server, {
          status: 'success',
          progress: 100,
          url,
          message: data.message || 'Upload successful',
        });

        results.push({
          server,
          url,
          tags: data.nip94_event?.tags,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        updateUploadProgress(server, {
          status: 'error',
          message: errorMessage,
        });

        results.push({
          server,
          error: errorMessage,
        });
      }
    }

    setProgress(prev => ({ ...prev, isUploading: false, currentStep: 'Uploads complete!' }));

    // Clear current step after a delay
    setTimeout(() => {
      setProgress(prev => ({ ...prev, currentStep: undefined }));
    }, 1000);

    return results;
  };

  return {
    progress,
    publishEvent,
    uploadFile,
    resetProgress,
  };
}
