"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Dictionary } from "@/lib/dictionaries";
import {
  useSubscribeGuest,
  useSubscribeAuthenticated,
} from "@/lib/api/hooks/useSubscriptions";

type View = "form" | "checkEmail";

interface UseSubscribeFormParams {
  dictionary: Dictionary | null;
  markGuestSubscribed: () => void;
  /** Called once a logged-in reader is subscribed. */
  onSubscribed?: () => void;
}

export function useSubscribeForm(params: UseSubscribeFormParams) {
  const { dictionary, markGuestSubscribed, onSubscribed } = params;

  const [view, setView] = useState<View>("form");
  const [email, setEmail] = useState("");

  const guestSubscribe = useSubscribeGuest();
  const authenticatedSubscribe = useSubscribeAuthenticated();

  const showError = () => {
    toast.error(
      dictionary?.subscribe.modal.errorToast ||
        "Something went wrong. Please try again."
    );
  };

  const handleGuestSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await guestSubscribe.mutateAsync(email);
      markGuestSubscribed();
      setView("checkEmail");
    } catch {
      showError();
    }
  };

  const handleAuthenticatedSubscribe = async () => {
    try {
      await authenticatedSubscribe.mutateAsync();
      onSubscribed?.();
      toast.success(
        dictionary?.subscribe.modal.subscribedToast || "You're subscribed!"
      );
    } catch {
      showError();
    }
  };

  return {
    view,
    email,
    setEmail,
    isGuestSubmitting: guestSubscribe.isPending,
    isAuthenticatedSubmitting: authenticatedSubscribe.isPending,
    handleGuestSubmit,
    handleAuthenticatedSubscribe,
  };
}
