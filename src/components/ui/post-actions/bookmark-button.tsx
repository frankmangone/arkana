import { Button } from "../button";
import { Bookmark } from "lucide-react";

interface BookmarkButtonProps {
  bookmarked: boolean;
  handleBookmark: () => void;
  disabled: boolean;
}

export function BookmarkButton(props: BookmarkButtonProps) {
  const { bookmarked, handleBookmark, disabled } = props;
  const label = bookmarked ? "Remove bookmark" : "Bookmark post";

  return (
    <Button
      variant="ghost"
      className={`h-auto !px-2.5 !py-2 rounded-[4px] cursor-pointer bg-transparent hover:bg-black/10 flex items-center gap-1.5 ${
        bookmarked
          ? "text-primary-700 hover:text-primary-900"
          : "text-white/70 hover:text-white"
      }`}
      aria-label={label}
      title={label}
      onClick={handleBookmark}
      disabled={disabled}
    >
      <Bookmark
        className="!size-5"
        fill={bookmarked ? "currentColor" : "none"}
        strokeWidth={2}
      />
    </Button>
  );
}
