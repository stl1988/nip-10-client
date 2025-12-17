import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ImagePlus, X, Send, User, Copy, Check } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useAnonymousPost } from "@/hooks/useAnonymousPost";
import { usePublishWithProgress } from "@/hooks/usePublishWithProgress";
import { PublishProgressDialog } from "@/components/PublishProgressDialog";
import { useToast } from "@/hooks/useToast";

interface CreatePostFormProps {
  replyTo?: {
    id: string;
    author: string;
    rootId?: string;
  };
  onSuccess?: () => void;
}

export function CreatePostForm({ replyTo, onSuccess }: CreatePostFormProps) {
  const { user } = useCurrentUser();
  const { mutateAsync: publishAnonymously } = useAnonymousPost();
  const { progress, publishEvent, uploadFiles, resetProgress } = usePublishWithProgress();
  const { toast } = useToast();

  const [content, setContent] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [contentWarning, setContentWarning] = useState(false);
  const [warningReason, setWarningReason] = useState('');
  const [uploadServers, setUploadServers] = useState<string[]>(['https://blossom.primal.net']);
  const [showProgress, setShowProgress] = useState(false);
  const [showKeypairDialog, setShowKeypairDialog] = useState(false);
  const [generatedKeypair, setGeneratedKeypair] = useState<{
    nsec: string;
    npub: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    if (!content.trim() && selectedFiles.length === 0) {
      toast({
        title: "Empty Post",
        description: "Please add some content or attach files",
        variant: "destructive",
      });
      return;
    }

    try {
      setShowProgress(true);
      let finalContent = content;
      const tags: string[][] = [];

      // Upload files if any
      if (selectedFiles.length > 0 && user) {
        const uploadResults = await uploadFiles(selectedFiles, uploadServers);

        // Add successful uploads to content and tags
        for (const result of uploadResults) {
          if (result.url) {
            finalContent += `\n${result.url}`;

            // Add imeta tags for NIP-92
            if (result.tags) {
              const imetaValues = result.tags
                .filter(([name]) => name !== 'url')
                .map(([name, value]) => `${name} ${value}`)
                .join(' ');

              if (imetaValues) {
                tags.push(['imeta', `url ${result.url}`, imetaValues]);
              }
            }
          }
        }
      }

      // Add reply tags if this is a reply
      if (replyTo) {
        if (replyTo.rootId) {
          // This is a reply in a thread
          tags.push(['e', replyTo.rootId, '', 'root']);
          tags.push(['e', replyTo.id, '', 'reply', replyTo.author]);
        } else {
          // This is a direct reply to root
          tags.push(['e', replyTo.id, '', 'root']);
        }
        tags.push(['p', replyTo.author]);
      }

      // Add content warning tags if enabled
      if (contentWarning) {
        tags.push(['content-warning', warningReason]);
        tags.push(['L', 'content-warning']);
        if (warningReason) {
          tags.push(['l', warningReason, 'content-warning']);
        }
      }

      // Publish (anonymous or authenticated)
      if (user) {
        await publishEvent({
          kind: 1,
          content: finalContent.trim(),
          tags,
        });

        toast({
          title: "Success",
          description: "Your post has been published",
        });
      } else {
        const result = await publishAnonymously({
          kind: 1,
          content: finalContent.trim(),
          tags,
        });

        // Show the generated keypair
        setGeneratedKeypair({
          nsec: result.keypair.nsec,
          npub: result.keypair.npub,
        });
        setShowKeypairDialog(true);

        toast({
          title: "Success",
          description: "Your anonymous post has been published",
        });
      }

      // Reset form
      setContent('');
      setSelectedFiles([]);
      setContentWarning(false);
      setWarningReason('');

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to publish post",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {user ? (
              <span>Create Post</span>
            ) : (
              <>
                <User className="h-5 w-5" />
                <span>Post Anonymously</span>
              </>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!user && (
            <div className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
              You're not logged in. Posts will be published with a new anonymous keypair.
            </div>
          )}

          {replyTo && (
            <Badge variant="outline">
              Replying to post
            </Badge>
          )}

          <div className="space-y-2">
            <Textarea
              placeholder={replyTo ? "Write your reply..." : "What's on your mind?"}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-32 resize-y"
            />
          </div>

          {/* File Attachments */}
          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              <Label>Attachments</Label>
              <div className="flex flex-wrap gap-2">
                {selectedFiles.map((file, index) => (
                  <Badge key={index} variant="secondary" className="gap-2 pr-1">
                    <span className="truncate max-w-32">{file.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0"
                      onClick={() => removeFile(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Content Warning */}
          <div className="flex items-center justify-between">
            <Label htmlFor="content-warning" className="cursor-pointer">
              Content Warning
            </Label>
            <Switch
              id="content-warning"
              checked={contentWarning}
              onCheckedChange={setContentWarning}
            />
          </div>

          {contentWarning && (
            <Input
              placeholder="Reason for content warning (optional)"
              value={warningReason}
              onChange={(e) => setWarningReason(e.target.value)}
            />
          )}

          {/* Upload Server (only show when logged in) */}
          {user && (
            <div className="space-y-2">
              <Label>Upload Server (Blossom)</Label>
              <div className="space-y-1">
                <Input
                  placeholder="https://blossom.primal.net"
                  value={uploadServers[0] || ''}
                  onChange={(e) => setUploadServers([e.target.value])}
                />
                <p className="text-xs text-muted-foreground">
                  Recommended servers: blossom.primal.net, nostr.download
                </p>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            className="hidden"
            onChange={handleFileSelect}
          />

          <div className="flex gap-2">
            {user && (
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4 mr-2" />
                Add Files
              </Button>
            )}

            <Button onClick={handleSubmit} className="ml-auto">
              <Send className="h-4 w-4 mr-2" />
              {user ? 'Publish' : 'Post Anonymously'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <PublishProgressDialog
        open={showProgress}
        onOpenChange={setShowProgress}
        progress={progress}
      />

      {/* Keypair Display Dialog */}
      <Dialog open={showKeypairDialog} onOpenChange={setShowKeypairDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Anonymous Post Published!</DialogTitle>
            <DialogDescription>
              Your post was published with a new anonymous keypair. Save these keys if you want to manage this post later.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                ⚠️ Important: Save these keys now! They won't be shown again.
              </p>
            </div>

            <div className="space-y-4">
              {/* Private Key */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Private Key (nsec)</Label>
                <div className="flex gap-2">
                  <Input
                    value={generatedKeypair?.nsec || ''}
                    readOnly
                    className="font-mono text-xs"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(generatedKeypair?.nsec || '', 'nsec')}
                  >
                    {copiedField === 'nsec' ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Keep this private! Use it to sign in and manage this post.
                </p>
              </div>

              {/* Public Key */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Public Key (npub)</Label>
                <div className="flex gap-2">
                  <Input
                    value={generatedKeypair?.npub || ''}
                    readOnly
                    className="font-mono text-xs"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(generatedKeypair?.npub || '', 'npub')}
                  >
                    {copiedField === 'npub' ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  This is your public identity for this post.
                </p>
              </div>
            </div>

            <Button
              onClick={() => setShowKeypairDialog(false)}
              className="w-full"
            >
              I've Saved My Keys
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
