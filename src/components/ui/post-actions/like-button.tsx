import { Button } from "../button";
import { UseMutationResult } from "@tanstack/react-query";
import { ToggleLikeResponse } from "@/lib/api/services/posts";
import { UseLikeParams } from "@/lib/api";
import { Heart } from "lucide-react";

interface LikeButtonProps {
  liked: boolean;
  likeCount: number;
  handleLike: () => void;
  likeMutation: UseMutationResult<ToggleLikeResponse, Error, UseLikeParams>;
  likeLabel: string;
  unlikeLabel: string;
}

export function LikeButton(props: LikeButtonProps) {
  const { liked, likeCount, handleLike, likeMutation, likeLabel, unlikeLabel } =
    props;
  const label = liked ? unlikeLabel : likeLabel;

  return (
    <Button
      variant="ghost"
      className={`h-auto !px-2.5 !py-2 rounded-[4px] cursor-pointer bg-transparent hover:bg-black/10 flex items-center gap-1.5 ${
        liked
          ? "text-primary-700 hover:text-primary-900"
          : "text-white/70 hover:text-white"
      }`}
      aria-label={label}
      title={label}
      onClick={handleLike}
      disabled={likeMutation.isPending}
    >
      <Heart
        className="!size-5"
        fill={liked ? "currentColor" : "none"}
        strokeWidth={2}
      />
      {likeCount > 0 && <span className="text-sm">{likeCount}</span>}
    </Button>
  );
}
