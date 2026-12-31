"use client";

import { X } from "lucide-react";
import { useComponent } from "./use-component";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  SubscribeCard,
  type SubscribeCardCopy,
} from "@/components/ui/subscribe-card";

// Shown until the dictionary has loaded.
const FALLBACK_COPY: SubscribeCardCopy = {
  title: "Never miss a post",
  description:
    "Subscribe to our newsletter to get an email every time we publish something new!",
  emailPlaceholder: "you@example.com",
  subscribe: "Subscribe",
  subscribing: "Subscribing...",
  checkEmailTitle: "Check your email",
  checkEmailDescription: "We've sent a confirmation link to your inbox.",
};

export function SubscribePromptModal() {
  const { dictionary, open, setOpen, isLoggedIn, ...form } = useComponent();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-md border-rule p-0"
      >
        <SubscribeCard
          layout="stacked"
          copy={dictionary?.subscribe.modal ?? FALLBACK_COPY}
          form={form}
          isLoggedIn={isLoggedIn}
          titleAs={DialogTitle}
          descriptionAs={DialogDescription}
        />
        {/* After the card, so the email field takes focus on open. */}
        <DialogClose asChild>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2"
            aria-label="Close"
          >
            <X />
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
