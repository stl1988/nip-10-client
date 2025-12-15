import { useState } from "react";
import { useNostr } from "@nostrify/react";
import { BlossomUploader } from '@nostrify/nostrify/uploaders';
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

  const uploadFiles = async (files: File[], servers: string[]) => {
    if (!user) {
      throw new Error('Must be logged in to upload files');
    }

    if (files.length === 0) {
      return [];
    }

    setProgress(prev => ({ ...prev, isUploading: true, currentStep: 'Preparing uploads...' }));

    const allResults: { file: string; server: string; url?: string; tags?: string[][]; error?: string }[] = [];

    // Upload each file
    for (const file of files) {
      // Initialize upload progress for this file
      setProgress(prev => ({
        ...prev,
        uploads: [
          ...prev.uploads,
          {
            server: `${file.name}`,
            status: 'pending' as const,
            progress: 0,
            timestamp: Date.now(),
            fileSize: file.size,
            uploadedSize: 0,
          },
        ],
      }));

      let progressInterval: NodeJS.Timeout | undefined;

      try {
        updateUploadProgress(file.name, {
          status: 'pending',
          progress: 0,
          message: 'Preparing upload...',
        });

        updateUploadProgress(file.name, {
          status: 'uploading',
          progress: 5,
          message: 'Starting upload...',
        });

        // Simulate progress updates
        progressInterval = setInterval(() => {
          setProgress(prev => ({
            ...prev,
            uploads: prev.uploads.map(u => {
              if (u.server === file.name && u.status === 'uploading' && u.progress < 90) {
                const newProgress = Math.min(u.progress + 10, 90);
                return {
                  ...u,
                  progress: newProgress,
                  uploadedSize: Math.round((file.size * newProgress) / 100),
                  message: `Uploading... ${formatFileSize(Math.round((file.size * newProgress) / 100))} / ${formatFileSize(file.size)}`,
                };
              }
              return u;
            }),
          }));
        }, 300);

        // Use Blossom uploader from Nostrify
        const uploader = new BlossomUploader({
          servers: servers,
          signer: user.signer,
        });

        const tags = await uploader.upload(file);

        if (progressInterval) {
          clearInterval(progressInterval);
        }

        // Extract URL from tags
        const url = tags.find(([name]) => name === 'url')?.[1];

        updateUploadProgress(file.name, {
          status: 'success',
          progress: 100,
          url,
          uploadedSize: file.size,
          message: 'Upload successful',
        });

        allResults.push({
          file: file.name,
          server: servers[0],
          url,
          tags,
        });
      } catch (error) {
        if (progressInterval) {
          clearInterval(progressInterval);
        }

        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        // Check if it's a CORS error and provide helpful message
        const isCorsError = errorMessage.includes('CORS') || errorMessage.includes('Access-Control');
        const friendlyMessage = isCorsError
          ? 'CORS error: Server may not support browser uploads. Try a different server.'
          : errorMessage;

        updateUploadProgress(file.name, {
          status: 'error',
          message: friendlyMessage,
        });

        allResults.push({
          file: file.name,
          server: servers[0],
          error: friendlyMessage,
        });
      }
    }

    setProgress(prev => ({ ...prev, isUploading: false, currentStep: 'Uploads complete!' }));

    // Clear current step after a delay
    setTimeout(() => {
      setProgress(prev => ({ ...prev, currentStep: undefined }));
    }, 1000);

    return allResults;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  return {
    progress,
    publishEvent,
    uploadFiles,
    resetProgress,
  };
}
