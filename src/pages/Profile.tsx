import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSeoMeta } from '@unhead/react';
import { nip19 } from 'nostr-tools';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowLeft, ExternalLink, Copy, MoreVertical, Check, UserPlus, UserMinus, Zap } from 'lucide-react';
import { useAuthor } from '@/hooks/useAuthor';
import { useUserPosts, getThreadInfo } from '@/hooks/usePosts';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useFollowUser, useIsFollowing } from '@/hooks/useFollowUser';
import { Post } from '@/components/Post';
import { CreatePostForm } from '@/components/CreatePostForm';
import { ZapDialog } from '@/components/ZapDialog';
import { genUserName } from '@/lib/genUserName';
import { LoginArea } from '@/components/auth/LoginArea';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useAppContext } from '@/hooks/useAppContext';
import { useToast } from '@/hooks/useToast';

export default function Profile() {
  const { npub } = useParams<{ npub: string }>();
  const navigate = useNavigate();
  const [showReplyForm, setShowReplyForm] = useState<string | null>(null);
  const { copy, copiedText } = useCopyToClipboard();
  const { config } = useAppContext();
  const { user } = useCurrentUser();
  const { toast } = useToast();

  // npub parameter can be either hex pubkey or npub
  let pubkey: string | undefined;
  try {
    if (npub?.startsWith('npub1')) {
      const decoded = nip19.decode(npub);
      pubkey = decoded.type === 'npub' ? decoded.data : undefined;
    } else {
      pubkey = npub;
    }
  } catch {
    pubkey = npub;
  }

  const isFollowing = useIsFollowing(pubkey);
  const { mutate: followUser, isPending: isFollowPending } = useFollowUser();
  const isOwnProfile = user?.pubkey === pubkey;

  const author = useAuthor(pubkey);
  const { data: posts, isLoading: postsLoading, refetch } = useUserPosts(pubkey, 50);

  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(pubkey || '');
  const avatar = metadata?.picture;
  const about = metadata?.about;
  const banner = metadata?.banner;
  const website = metadata?.website;
  const nip05 = metadata?.nip05;

  // Separate posts and replies
  const rootPosts = posts?.filter(post => !getThreadInfo(post).isReply) || [];
  const replies = posts?.filter(post => getThreadInfo(post).isReply) || [];

  useSeoMeta({
    title: `${displayName} - NIP-10 Client`,
    description: about || `Profile of ${displayName}`,
  });

  if (!pubkey) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Invalid profile</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-xl dark:bg-slate-950/80">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-xl font-bold">Profile</h1>
              </div>
            </div>
            <LoginArea className="max-w-60" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Profile Header */}
          <Card className="overflow-hidden">
            {/* Banner */}
            {banner && (
              <div
                className="h-48 bg-cover bg-center"
                style={{ backgroundImage: `url(${banner})` }}
              />
            )}

            <CardHeader className="space-y-4">
              <div className="flex items-start gap-4">
                <Avatar className="h-24 w-24 border-4 border-background -mt-12">
                  <AvatarImage src={avatar} alt={displayName} />
                  <AvatarFallback className="text-2xl">
                    {displayName[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 pt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold">{displayName}</h2>
                      {nip05 && (
                        <Badge variant="secondary" className="mt-1">
                          {nip05}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Follow/Unfollow Button */}
                      {user && !isOwnProfile && (
                        <Button
                          variant={isFollowing ? "outline" : "default"}
                          size="sm"
                          onClick={() => {
                            followUser(
                              { pubkey: pubkey!, follow: !isFollowing },
                              {
                                onSuccess: () => {
                                  toast({
                                    title: isFollowing ? 'Unfollowed' : 'Following',
                                    description: isFollowing
                                      ? `Unfollowed ${displayName}`
                                      : `Now following ${displayName}`,
                                  });
                                },
                                onError: (error) => {
                                  toast({
                                    title: 'Error',
                                    description: error instanceof Error ? error.message : 'Failed to update follow status',
                                    variant: 'destructive',
                                  });
                                },
                              }
                            );
                          }}
                          disabled={isFollowPending}
                        >
                          {isFollowing ? (
                            <>
                              <UserMinus className="h-4 w-4 mr-2" />
                              Unfollow
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-4 w-4 mr-2" />
                              Follow
                            </>
                          )}
                        </Button>
                      )}

                      {/* Zap Button */}
                      {user && !isOwnProfile && (metadata?.lud16 || metadata?.lud06) && (
                        <ZapDialog
                          target={{
                            kind: 0,
                            pubkey: pubkey!,
                            created_at: Math.floor(Date.now() / 1000),
                            id: '',
                            sig: '',
                            tags: [],
                            content: '',
                          } as any}
                        >
                          <Button variant="outline" size="sm">
                            <Zap className="h-4 w-4 mr-2" />
                            Zap
                          </Button>
                        </ZapDialog>
                      )}

                      <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-5 w-5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel>Copy Identifier</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => {
                            if (pubkey) {
                              const npubEncoded = nip19.npubEncode(pubkey);
                              copy(npubEncoded, 'Copied npub to clipboard');
                            }
                          }}
                        >
                          {copiedText?.startsWith('npub1') ? (
                            <Check className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          Copy npub
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            if (pubkey) {
                              // Get relay URLs from config
                              const relays = config.relayMetadata.relays
                                .filter(r => r.read)
                                .map(r => r.url);

                              const nprofile = nip19.nprofileEncode({
                                pubkey,
                                relays: relays.slice(0, 3), // Include up to 3 relays
                              });
                              copy(nprofile, 'Copied nprofile to clipboard');
                            }
                          }}
                        >
                          {copiedText?.startsWith('nprofile1') ? (
                            <Check className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          Copy nprofile
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            if (pubkey) {
                              copy(pubkey, 'Copied pubkey (hex) to clipboard');
                            }
                          }}
                        >
                          {copiedText === pubkey ? (
                            <Check className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          Copy pubkey (hex)
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    </div>
                  </div>
                </div>
              </div>

              {about && (
                <p className="text-muted-foreground">{about}</p>
              )}

              {website && (
                <a
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  {website}
                </a>
              )}

              <div className="flex gap-2 text-sm text-muted-foreground">
                <span className="truncate max-w-xs" title={pubkey}>
                  {pubkey?.slice(0, 8)}...{pubkey?.slice(-8)}
                </span>
              </div>
            </CardHeader>
          </Card>

          {/* Posts Tabs */}
          <Tabs defaultValue="posts" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="posts">
                Posts ({rootPosts.length})
              </TabsTrigger>
              <TabsTrigger value="replies">
                Replies ({replies.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="posts" className="space-y-4 mt-6">
              {postsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i}>
                      <CardContent className="pt-6 space-y-3">
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-10 w-10 rounded-full" />
                          <div className="space-y-2 flex-1">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                        </div>
                        <Skeleton className="h-20 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : rootPosts.length > 0 ? (
                <div className="space-y-4">
                  {rootPosts.map((post) => (
                    <div key={post.id} className="space-y-4">
                      <Post
                        event={post}
                        showReplies={true}
                        onReply={() => setShowReplyForm(showReplyForm === post.id ? null : post.id)}
                      />

                      {showReplyForm === post.id && (
                        <div className="ml-8 border-l-2 border-purple-200 dark:border-purple-800 pl-4">
                          <CreatePostForm
                            replyTo={{
                              id: post.id,
                              author: post.pubkey,
                            }}
                            onSuccess={() => {
                              setShowReplyForm(null);
                              refetch();
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No posts yet</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="replies" className="space-y-4 mt-6">
              {postsLoading ? (
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <Card key={i}>
                      <CardContent className="pt-6 space-y-3">
                        <Skeleton className="h-20 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : replies.length > 0 ? (
                <div className="space-y-4">
                  {replies.map((post) => (
                    <Post
                      key={post.id}
                      event={post}
                      showReplies={false}
                    />
                  ))}
                </div>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No replies yet</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
