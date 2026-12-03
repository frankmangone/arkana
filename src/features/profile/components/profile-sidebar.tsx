"use client";

import { User as UserIcon } from "lucide-react";
import type { User } from "@/lib/api/types/user";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";

export type ProfileTab = "lists" | "bookmarks";

interface ProfileSidebarProps {
  user: User;
  lang: string;
  dictionary: Dictionary;
  activeTab: ProfileTab;
  onSelectTab: (tab: ProfileTab) => void;
  listCount: number;
  bookmarkCount: number;
}

export function ProfileSidebar(props: ProfileSidebarProps) {
  const {
    user,
    lang,
    dictionary,
    activeTab,
    onSelectTab,
    listCount,
    bookmarkCount,
  } = props;

  const displayName = user.username || user.email;
  const memberSince = new Date(user.created_at).toLocaleDateString(lang, {
    month: "long",
    year: "numeric",
  });

  const tabs: { id: ProfileTab; label: string; count: number }[] = [
    {
      id: "lists",
      label: dictionary.profile.readingLists,
      count: listCount,
    },
    {
      id: "bookmarks",
      label: dictionary.profile.bookmarks,
      count: bookmarkCount,
    },
  ];

  return (
    <aside>
      <div className="mb-5 rounded-md border border-rule p-4">
        {user.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatar_url}
            alt={displayName}
            className="mb-3 h-11 w-11 rounded-full"
          />
        ) : (
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-700 text-ink-on-brand">
            <UserIcon className="h-5 w-5" />
          </div>
        )}
        <div className="truncate text-base font-semibold text-ink-heading">
          {displayName}
        </div>
        <div className="text-xs text-ink-faint">
          {dictionary.profile.memberSince.replace("{date}", memberSince)}
        </div>
      </div>

      <nav
        role="tablist"
        aria-orientation="vertical"
        aria-label={dictionary.profile.sections}
        className="flex overflow-x-auto border-b border-rule md:flex-col md:overflow-visible md:border-b-0"
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelectTab(tab.id)}
              className={cn(
                "eyebrow cursor-pointer whitespace-nowrap border-b-2 px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:border-b-0 md:border-l-2",
                selected
                  ? "border-primary-700 bg-primary-50 text-ink-heading"
                  : "border-transparent hover:text-ink-heading"
              )}
            >
              {tab.label}
              <span className="ml-2 text-ink-faint">{tab.count}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
