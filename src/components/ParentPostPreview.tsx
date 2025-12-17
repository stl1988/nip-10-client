import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { CornerDownRight } from "lucide-react";
import { usePost } from "@/hooks/usePosts";
import { useAuthor } from "@/hooks/useAuthor";
import { genUserName } from "@/lib/genUserName";
import { useNavigate } from "react-router-dom";

interface ParentPostPreviewProps {
  parentId: string;
  label?: string;
}

export function ParentPostPreview({ parentId, label = "Replying to" }: ParentPostPreviewProps) {
  const navigate = useNavigate();
  const { data: parentPost, isLoading } = usePost(parentId);
  const author = useAuthor(parentPost?.pubkey);
  
  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(parentPost?.pubkey || '');
  const avatar = metadata?.picture;

  if (isLoading) {
    return (
      <Card className="bg-muted/30 border-l-4 border-l-purple-500">
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-2 mb-2">
            <CornerDownRight className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
          <div className="flex items-start gap-3">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!parentPost) {
    return (
      <Card className="bg-muted/30 border-l-4 border-l-purple-500">
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-2">
            <CornerDownRight className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              {label} (post not found)
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      className="bg-muted/30 border-l-4 border-l-purple-500 cursor-pointer hover:bg-muted/50 transition-colors"
      onClick={() => navigate(`/thread/${parentPost.id}`)}
    >
      <CardContent className="py-3 px-4">
        <div className="flex items-center gap-2 mb-2">
          <CornerDownRight className="h-3 w-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
        
        <div className="flex items-start gap-3">
          <Avatar 
            className="h-8 w-8 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/p/${parentPost.pubkey}`);
            }}
          >
            <AvatarImage src={avatar} alt={displayName} />
            <AvatarFallback>{displayName[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span 
                className="text-sm font-medium hover:underline cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/p/${parentPost.pubkey}`);
                }}
              >
                {displayName}
              </span>
              <Badge variant="outline" className="text-xs">
                {new Date(parentPost.created_at * 1000).toLocaleDateString()}
              </Badge>
            </div>
            
            <p className="text-sm text-muted-foreground line-clamp-2">
              {parentPost.content}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
