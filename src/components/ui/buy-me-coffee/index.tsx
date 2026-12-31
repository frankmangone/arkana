"use client";

import { useComponent } from "./use-component";
import { GlyphMosaic } from "@/components/ui/glyph-mosaic";
import { TextContent, FormElements, SendButton } from "./components";

interface TippingWidgetProps {
  authorName: string;
  walletAddress: string;
  dictionary: {
    title: string;
    description: string;
    sending: string;
    buyCoffee: string;
    thankYou: string;
  };
}

export default function BuyMeCoffeeWidget({
  authorName,
  walletAddress,
  dictionary,
}: TippingWidgetProps) {
  const {
    amount,
    setAmount,
    selectedChainId,
    setSelectedChainId,
    selectedNetwork,
    isPending,
    handleSendTransaction,
  } = useComponent(walletAddress);

  return (
    <div
      id="buy-me-coffee"
      className="rounded-md p-px [--ring-grad:linear-gradient(to_right,#bc3f7e,#f5745b,#ffd270)] md:[--ring-grad:linear-gradient(to_bottom,#bc3f7e,#f5745b,#ffd270)] bg-[image:var(--ring-grad)] shadow-[0_4px_40px_-8px_rgba(245,116,91,0.25)] lg:-mx-32"
    >
      <div className="overflow-hidden flex md:flex-row flex-col rounded-[5px] bg-[hsl(5,50%,11%)]">
        <div className="relative z-10 aspect-[5/2] w-full pointer-events-none md:aspect-auto md:w-72">
          <GlyphMosaic className="h-full w-full" />
        </div>

        <div className="px-8 pb-10 pt-4 md:pl-12 md:pr-14 md:py-16 flex-1 flex flex-col gap-4">
          <TextContent
            title={dictionary.title}
            description={dictionary.description}
            authorName={authorName}
          />

          <FormElements
            amount={amount}
            setAmount={setAmount}
            selectedChainId={selectedChainId}
            setSelectedChainId={setSelectedChainId}
            symbol={selectedNetwork?.symbol}
          />

          <SendButton
            isPending={isPending}
            amount={amount}
            symbol={selectedNetwork?.symbol}
            dictionary={dictionary}
            onClick={handleSendTransaction}
          />
        </div>
      </div>
    </div>
  );
}
