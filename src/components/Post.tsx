import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { nip19 } from "nostr-tools";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Edit, MessageSquare, History, AlertTriangle, Send, CheckCircle, Trash2, Repeat2, Quote, MoreVertical, Copy, Check } from "lucide-react";
import { useAuthor } from "@/hooks/useAuthor";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useEditProposals, useCreateEdit, useAcceptEditProposal } from "@/hooks/useEditProposals";
import { useReplies } from "@/hooks/usePosts";
import { useDeletePost } from "@/hooks/useDeletePost";
import { useReposts, useRepost, useUserRepost, useDeleteRepost } from "@/hooks/useReposts";
import { useQuotes, useUserQuote, useDeleteQuote } from "@/hooks/useQuotes";
import { useQuote } from "@/hooks/useQuote";
import { getThreadInfo } from "@/hooks/usePosts";
import { ReactionButtons } from "@/components/ReactionButtons";
import { ParentPostPreview } from "@/components/ParentPostPreview";
import { NoteContent } from "@/components/NoteContent";
import { genUserName } from "@/lib/genUserName";
import { useToast } from "@/hooks/useToast";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { useAppContext } from "@/hooks/useAppContext";
import type { NostrEvent } from "@nostrify/nostrify";

interface PostProps {
  event: NostrEvent;
  showReplies?: boolean;
  onReply?: () => void;
}

interface ProposalItemProps {
  proposal: NostrEvent;
  summary?: string;
  onAccept: (content: string) => void;
}

function ProposalItem({ proposal, summary, onAccept }: ProposalItemProps) {
  const proposalAuthor = useAuthor(proposal.pubkey);
  const proposalMetadata = proposalAuthor.data?.metadata;
  const proposalName = proposalMetadata?.display_name || proposalMetadata?.name || genUserName(proposal.pubkey);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  return (
    <div className="p-4 border rounded-lg space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6">
            <AvatarImage src={proposalMetadata?.picture} />
            <AvatarFallback>{proposalName[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium">{proposalName}</span>
        </div>
        <span className="text-xs text-muted-foreground">
          {formatDate(proposal.created_at)}
        </span>
      </div>

      {summary && (
        <p className="text-sm text-muted-foreground italic">
          "{summary}"
        </p>
      )}

      <div className="p-3 bg-muted rounded-lg">
        <p className="text-sm whitespace-pre-wrap break-words">
          {proposal.content}
        </p>
      </div>

      <Button
        size="sm"
        onClick={() => onAccept(proposal.content)}
      >
        <CheckCircle className="h-4 w-4 mr-2" />
        Accept Proposal
      </Button>
    </div>
  );
}

export function Post({ event, showReplies = false, onReply }: PostProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { copy, copiedText } = useCopyToClipboard();
  const { config } = useAppContext();
  const { user } = useCurrentUser();
  const author = useAuthor(event.pubkey);
  const { data: edits } = useEditProposals(event.id, event.pubkey);
  const { data: replies } = useReplies(event.id);
  const { data: reposts } = useReposts(event.id);
  const { data: quotes } = useQuotes(event.id);
  const { mutateAsync: createEdit } = useCreateEdit();
  const { mutateAsync: acceptProposal } = useAcceptEditProposal();
  const { mutateAsync: deletePost } = useDeletePost();
  const { mutateAsync: createRepost } = useRepost();
  const { mutateAsync: createQuote } = useQuote();
  const { mutateAsync: deleteRepost } = useDeleteRepost();
  const { mutateAsync: deleteQuote } = useDeleteQuote();
  const userRepost = useUserRepost(event.id);
  const userQuote = useUserQuote(event.id);

  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showProposalsDialog, setShowProposalsDialog] = useState(false);
  const [showQuoteDialog, setShowQuoteDialog] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [proposalSummary, setProposalSummary] = useState('');
  const [quoteContent, setQuoteContent] = useState('');

  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(event.pubkey);
  const avatar = metadata?.picture;

  const isAuthor = user?.pubkey === event.pubkey;
  const hasContentWarning = event.tags.some(([name]) => name === 'content-warning');
  const warningReason = event.tags.find(([name]) => name === 'content-warning')?.[1] || 'Sensitive Content';

  // Determine the content to display (latest edit or original)
  const displayContent = edits?.latestEdit?.content || event.content;
  const hasEdits = (edits?.authorEdits.length || 0) > 0;
  const hasProposals = (edits?.proposals.length || 0) > 0;

  // Check if this is a reply and get parent info
  const threadInfo = getThreadInfo(event);
  const parentId = threadInfo.replyId || threadInfo.rootId;

  const [showContent, setShowContent] = useState(!hasContentWarning);

  const handleEdit = async () => {
    if (!editContent.trim()) return;

    try {
      await createEdit({
        eventId: event.id,
        eventAuthor: event.pubkey,
        newContent: editContent,
        summary: isAuthor ? undefined : proposalSummary,
      });

      toast({
        title: "Success",
        description: isAuthor ? "Edit published" : "Edit proposal submitted",
      });

      setEditContent('');
      setProposalSummary('');
      setShowEditDialog(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit edit",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deletePost({
        eventId: event.id,
        eventKind: event.kind,
        reason: 'Post deleted by author',
      });

      toast({
        title: "Post Deleted",
        description: "Your post has been deleted. It may take a moment to disappear from all relays.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete post",
        variant: "destructive",
      });
    }
  };

  const handleRepost = async () => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "You must be logged in to repost",
        variant: "destructive",
      });
      return;
    }

    // If user has already reposted, delete it
    if (userRepost) {
      try {
        await deleteRepost({
          repostEventId: userRepost.id,
          originalEventId: event.id,
        });

        toast({
          title: "Repost Removed",
          description: "Your repost has been removed",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to remove repost",
          variant: "destructive",
        });
      }
      return;
    }

    // Create new repost
    try {
      await createRepost({
        event,
      });

      toast({
        title: "Reposted",
        description: "Post has been reposted to your followers",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to repost",
        variant: "destructive",
      });
    }
  };

  const handleQuote = async () => {
    if (!quoteContent.trim()) return;

    try {
      await createQuote({
        event,
        quoteContent: quoteContent.trim(),
      });

      toast({
        title: "Quote Posted",
        description: "Your quote post has been published",
      });

      setQuoteContent('');
      setShowQuoteDialog(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to post quote",
        variant: "destructive",
      });
    }
  };

  const handleDeleteQuote = async () => {
    if (!userQuote) return;

    try {
      await deleteQuote({
        quoteEventId: userQuote.id,
        originalEventId: event.id,
      });

      toast({
        title: "Quote Deleted",
        description: "Your quote post has been deleted",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete quote",
        variant: "destructive",
      });
    }
  };

  const handleAcceptProposal = async (proposalContent: string) => {
    try {
      await acceptProposal({
        eventId: event.id,
        proposalContent,
      });

      toast({
        title: "Success",
        description: "Edit proposal accepted",
      });

      setShowProposalsDialog(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to accept proposal",
        variant: "destructive",
      });
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <Avatar
            className="cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => navigate(`/p/${event.pubkey}`)}
          >
            <AvatarImage src={avatar} alt={displayName} />
            <AvatarFallback>{displayName[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="font-semibold truncate cursor-pointer hover:underline"
                onClick={() => navigate(`/p/${event.pubkey}`)}
              >
                {displayName}
              </span>
              <span
                className="text-xs text-muted-foreground truncate cursor-pointer hover:underline"
                onClick={() => navigate(`/thread/${event.id}`)}
              >
                {formatDate(event.created_at)}
              </span>
              {hasEdits && (
                <Badge variant="outline" className="text-xs">
                  Edited
                </Badge>
              )}
              {hasProposals && isAuthor && (
                <Badge variant="secondary" className="text-xs">
                  {hasProposals} proposal{hasProposals > 1 ? 's' : ''}
                </Badge>
              )}
            </div>
          </div>

          {/* Copy dropdown menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Copy Identifier</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  const note = nip19.noteEncode(event.id);
                  copy(note, 'Copied note ID to clipboard');
                }}
              >
                {copiedText?.startsWith('note1') ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <Copy className="mr-2 h-4 w-4" />
                )}
                Copy note ID
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  // Get relay URLs from config
                  const relays = config.relayMetadata.relays
                    .filter(r => r.read)
                    .map(r => r.url);

                  const nevent = nip19.neventEncode({
                    id: event.id,
                    author: event.pubkey,
                    relays: relays.slice(0, 3), // Include up to 3 relays
                  });
                  copy(nevent, 'Copied nevent to clipboard');
                }}
              >
                {copiedText?.startsWith('nevent1') ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <Copy className="mr-2 h-4 w-4" />
                )}
                Copy nevent
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  copy(event.id, 'Copied event ID (hex) to clipboard');
                }}
              >
                {copiedText === event.id ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <Copy className="mr-2 h-4 w-4" />
                )}
                Copy event ID (hex)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="pb-3 space-y-3">
        {/* Show parent post if this is a reply */}
        {parentId && (
          <ParentPostPreview
            parentId={parentId}
            label={threadInfo.isTopLevelReply ? "Replying to thread" : "Replying to"}
          />
        )}

        {hasContentWarning && !showContent && (
          <div className="p-4 border rounded-lg bg-muted/50 space-y-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-medium">Content Warning: {warningReason}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowContent(true)}
            >
              Show Content
            </Button>
          </div>
        )}

        {showContent && (
          <div className="whitespace-pre-wrap break-words">
            <NoteContent event={{ ...event, content: displayContent }} className="text-sm" />
          </div>
        )}
      </CardContent>

      <CardFooter className="flex-col gap-3 items-stretch">
        <ReactionButtons event={event} />

        <div className="flex gap-2 flex-wrap">
          {onReply && (
            <Button variant="outline" size="sm" onClick={onReply}>
              <MessageSquare className="h-4 w-4 mr-2" />
              Reply
              {showReplies && replies && replies.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {replies.length}
                </Badge>
              )}
            </Button>
          )}

          {/* Repost Button */}
          <Button
            variant={userRepost ? "default" : "outline"}
            size="sm"
            onClick={handleRepost}
            disabled={!user}
          >
            <Repeat2 className="h-4 w-4 mr-2" />
            {userRepost ? 'Unrepost' : 'Repost'}
            {reposts && reposts.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {reposts.length}
              </Badge>
            )}
          </Button>

          {/* Quote Button */}
          {user && !userQuote && (
            <Dialog open={showQuoteDialog} onOpenChange={setShowQuoteDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Quote className="h-4 w-4 mr-2" />
                  Quote
                  {quotes && quotes.length > 0 && (
                    <Badge variant="secondary" className="ml-2">
                      {quotes.length}
                    </Badge>
                  )}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Quote Post</DialogTitle>
                  <DialogDescription>
                    Add your own commentary to this post
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Your Commentary</Label>
                    <Textarea
                      value={quoteContent}
                      onChange={(e) => setQuoteContent(e.target.value)}
                      className="min-h-32"
                      placeholder="Add your thoughts about this post..."
                    />
                  </div>

                  <div className="p-4 border rounded-lg bg-muted/50">
                    <p className="text-sm font-medium mb-2">Quoting:</p>
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={avatar} />
                        <AvatarFallback>{displayName[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{displayName}</span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {displayContent}
                    </p>
                  </div>

                  <Button onClick={handleQuote} disabled={!quoteContent.trim()}>
                    <Send className="h-4 w-4 mr-2" />
                    Post Quote
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {/* Delete Quote Button - if user has quoted */}
          {userQuote && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Quote className="h-4 w-4 mr-2" />
                  Delete Quote
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Quote Post</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete your quote post? This will remove your commentary.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteQuote}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete Quote
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {user && (
            <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditContent(displayContent)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  {isAuthor ? 'Edit' : 'Propose Edit'}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {isAuthor ? 'Edit Post' : 'Propose Edit'}
                  </DialogTitle>
                  <DialogDescription>
                    {isAuthor
                      ? 'Make changes to your post. The edit history will be preserved.'
                      : 'Suggest an edit to this post. The author will be notified.'}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Content</Label>
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="min-h-32"
                      placeholder="Edit the content..."
                    />
                  </div>

                  {!isAuthor && (
                    <div className="space-y-2">
                      <Label>Message to Author (optional)</Label>
                      <Input
                        value={proposalSummary}
                        onChange={(e) => setProposalSummary(e.target.value)}
                        placeholder="Explain your proposed changes..."
                      />
                    </div>
                  )}

                  <Button onClick={handleEdit} disabled={!editContent.trim()}>
                    <Send className="h-4 w-4 mr-2" />
                    {isAuthor ? 'Publish Edit' : 'Submit Proposal'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {hasEdits && (
            <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <History className="h-4 w-4 mr-2" />
                  History
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit History</DialogTitle>
                  <DialogDescription>
                    View all changes made to this post
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-96">
                  <div className="space-y-4 pr-4">
                    {edits?.authorEdits.map((edit, index) => (
                      <div key={edit.id} className="p-4 border rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge variant={index === 0 ? "default" : "outline"}>
                            {index === 0 ? 'Current' : `Version ${edits.authorEdits.length - index}`}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(edit.created_at)}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {edit.content}
                        </p>
                      </div>
                    ))}
                    <div className="p-4 border rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">Original</Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(event.created_at)}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap break-words">
                        {event.content}
                      </p>
                    </div>
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )}

          {hasProposals && isAuthor && (
            <Dialog open={showProposalsDialog} onOpenChange={setShowProposalsDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Edit className="h-4 w-4 mr-2" />
                  Proposals ({hasProposals})
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Proposals</DialogTitle>
                  <DialogDescription>
                    Review and accept edit suggestions from other users
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-96">
                  <div className="space-y-4 pr-4">
                    {edits?.proposals.map((proposal) => {
                      const summary = proposal.tags.find(([name]) => name === 'summary')?.[1];

                      return (
                        <ProposalItem
                          key={proposal.id}
                          proposal={proposal}
                          summary={summary}
                          onAccept={handleAcceptProposal}
                        />
                      );
                    })}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )}

          {/* Delete Button - Only for author */}
          {isAuthor && user && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Post</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this post? This will broadcast a deletion request to all relays.
                    Note that deletion is not guaranteed - some relays or clients may choose to keep the post.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete Post
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
