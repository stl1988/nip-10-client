import { useState } from 'react';
import { useToast } from '@/hooks/useToast';

export function useCopyToClipboard() {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const { toast } = useToast();

  const copy = async (text: string, successMessage?: string) => {
    if (!navigator?.clipboard) {
      toast({
        variant: 'destructive',
        title: 'Copy failed',
        description: 'Clipboard not available',
      });
      return false;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      toast({
        title: 'Copied!',
        description: successMessage || 'Copied to clipboard',
      });
      
      // Reset copied text after 2 seconds
      setTimeout(() => setCopiedText(null), 2000);
      
      return true;
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Copy failed',
        description: 'Failed to copy to clipboard',
      });
      return false;
    }
  };

  return { copy, copiedText };
}
