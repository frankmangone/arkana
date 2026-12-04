"use client";

import { usePathname } from "next/navigation";
import { useSignIn } from "@/components/providers/sign-in-provider";
import { setPendingIntent } from "./pending-intent";
import type { PendingAction, PendingActionType } from "./pending-action-types";

export function useRequireAuth() {
  const pathname = usePathname();
  const { openSignIn } = useSignIn();

  return <T extends PendingActionType>(action?: PendingAction<T>) => {
    setPendingIntent({ returnTo: pathname, action });
    openSignIn();
  };
}
