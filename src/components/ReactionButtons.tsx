import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ThumbsUp, ThumbsDown, Smile } from "lucide-react";
import { useReactions, useReaction, useUserReaction } from "@/hooks/useReactions";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useToast } from "@/hooks/useToast";
import { ZapButton } from "@/components/ZapButton";
import type { NostrEvent } from "@nostrify/nostrify";

interface ReactionButtonsProps {
  event: NostrEvent;
  relayHint?: string;
}

export function ReactionButtons({ event, relayHint }: ReactionButtonsProps) {
  const { user } = useCurrentUser();
  const { data: reactions } = useReactions(event.id);
  const { createReaction, removeReaction } = useReaction();
  const { toast } = useToast();
  const [customEmoji, setCustomEmoji] = useState('');
  const [showCustomDialog, setShowCustomDialog] = useState(false);

  const userLike = useUserReaction(event.id, '+');
  const userDislike = useUserReaction(event.id, '-');

  const handleReaction = async (content: string) => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "You must be logged in to react to posts",
        variant: "destructive",
      });
      return;
    }

    try {
      // Check if user already reacted with this content
      const existingReaction = reactions?.all.find(
        r => r.pubkey === user.pubkey && r.content === content
      );

      if (existingReaction) {
        // Remove the reaction
        await removeReaction.mutateAsync({
          reactionEventId: existingReaction.id,
          targetEventId: event.id,
        });

        toast({
          title: "Reaction Removed",
          description: "Your reaction has been removed",
        });
      } else {
        // Create new reaction
        await createReaction.mutateAsync({
          eventId: event.id,
          content,
          eventAuthor: event.pubkey,
          eventKind: event.kind,
          relayHint,
        });

        toast({
          title: "Reaction Added",
          description: `You reacted with ${content === '+' ? 'like' : content === '-' ? 'dislike' : content}`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to react",
        variant: "destructive",
      });
    }
  };

  const handleCustomReaction = async () => {
    if (!customEmoji.trim()) return;

    await handleReaction(customEmoji.trim());
    setCustomEmoji('');
    setShowCustomDialog(false);
  };

  const likesCount = reactions?.likes.length || 0;
  const dislikesCount = reactions?.dislikes.length || 0;
  const customCount = reactions?.custom.length || 0;

  // Get custom reactions grouped by content
  const customReactions = reactions?.custom.reduce((acc, r) => {
    acc[r.content] = (acc[r.content] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Like Button */}
      <Button
        variant={userLike ? "default" : "outline"}
        size="sm"
        onClick={() => handleReaction('+')}
        disabled={!user || createReaction.isPending || removeReaction.isPending}
        className="gap-1.5"
      >
        <ThumbsUp className="h-4 w-4" />
        {likesCount > 0 && <span>{likesCount}</span>}
      </Button>

      {/* Dislike Button */}
      <Button
        variant={userDislike ? "default" : "outline"}
        size="sm"
        onClick={() => handleReaction('-')}
        disabled={!user || createReaction.isPending || removeReaction.isPending}
        className="gap-1.5"
      >
        <ThumbsDown className="h-4 w-4" />
        {dislikesCount > 0 && <span>{dislikesCount}</span>}
      </Button>

      {/* Zap Button */}
      <Button variant="outline" size="sm" asChild className="gap-1.5">
        <ZapButton target={event as any} showCount={true} />
      </Button>

      {/* Custom Reaction Dialog */}
      <Dialog open={showCustomDialog} onOpenChange={setShowCustomDialog}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            disabled={!user}
            className="gap-1.5"
          >
            <Smile className="h-4 w-4" />
            {customCount > 0 && <span>{customCount}</span>}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Custom Reaction</DialogTitle>
            <DialogDescription>
              Enter an emoji or custom text to react with
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Type emoji or text..."
                value={customEmoji}
                onChange={(e) => setCustomEmoji(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleCustomReaction();
                  }
                }}
                maxLength={20}
              />
              <Button onClick={handleCustomReaction} disabled={!customEmoji.trim()}>
                React
              </Button>
            </div>

            {/* Show existing custom reactions */}
            {Object.entries(customReactions).length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Existing reactions:</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(customReactions).map(([content, count]) => (
                    <Badge
                      key={content}
                      variant="outline"
                      className="cursor-pointer hover:bg-accent"
                      onClick={() => {
                        setCustomEmoji(content);
                        handleCustomReaction();
                      }}
                    >
                      {content} {count > 1 && `× ${count}`}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Display custom reactions as badges */}
      {Object.entries(customReactions).slice(0, 3).map(([content, count]) => (
        <Badge
          key={content}
          variant="secondary"
          className="cursor-pointer"
          onClick={() => user && handleReaction(content)}
        >
          {content} {count > 1 && `× ${count}`}
        </Badge>
      ))}
    </div>
  );
}
