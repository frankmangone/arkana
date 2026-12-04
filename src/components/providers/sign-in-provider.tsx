"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { SignInWash } from "@/features/auth/login/components/sign-in-wash";
import { SignInPanel } from "@/features/auth/login/components/sign-in-panel";
import { useDictionary } from "@/lib/hooks/use-dictionary";

interface SignInContextValue {
  openSignIn: () => void;
}

const SignInContext = createContext<SignInContextValue | null>(null);

export function useSignIn(): SignInContextValue {
  const context = useContext(SignInContext);
  if (!context) {
    throw new Error("useSignIn must be used within a SignInProvider");
  }
  return context;
}

export function SignInProvider({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const lang = (params?.lang as string) || "en";
  const dictionary = useDictionary(lang);
  const [open, setOpen] = useState(false);

  const value = useMemo(() => ({ openSignIn: () => setOpen(true) }), []);

  return (
    <SignInContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-11">
          <SignInWash />
          {dictionary && (
            <SignInPanel
              lang={lang}
              dictionary={dictionary.auth}
              TitleComponent={DialogTitle}
              DescriptionComponent={DialogDescription}
            />
          )}
        </DialogContent>
      </Dialog>
    </SignInContext.Provider>
  );
}
