"use client";

import * as React from "react";
import { cn } from "cn";
import { Dialog as SheetPrimitive } from "radix-ui";

import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        // A flat navy-ink scrim (no blur): the station dims, it doesn't fog.
        // Fades in step with the panel's slide.
        "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-[oklch(0.16_0.04_262/0.32)] data-closed:duration-200 data-open:duration-300",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Where a panel lives and the edge it slides from. "adaptive" is the app's
 * own: a bottom sheet on phones (thumb reach), a right-hand panel from
 * `sm` up. Each slides the full distance from its edge; nothing fades but
 * the scrim.
 */
const SIDES = {
  right:
    "inset-y-0 right-0 h-full w-full max-w-md border-l data-open:slide-in-from-right data-closed:slide-out-to-right",
  left: "inset-y-0 left-0 h-full w-full max-w-md border-r data-open:slide-in-from-left data-closed:slide-out-to-left",
  top: "inset-x-0 top-0 max-h-[calc(100dvh-2.5rem)] rounded-b-[4px] border-b data-open:slide-in-from-top data-closed:slide-out-to-top",
  bottom:
    "inset-x-0 bottom-0 max-h-[calc(100dvh-2.5rem)] rounded-t-[4px] border-t data-open:slide-in-from-bottom data-closed:slide-out-to-bottom",
  adaptive:
    "max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[calc(100dvh-2.5rem)] max-sm:rounded-t-[4px] max-sm:border-t max-sm:data-open:slide-in-from-bottom max-sm:data-closed:slide-out-to-bottom sm:inset-y-0 sm:right-0 sm:h-full sm:w-full sm:max-w-md sm:border-l sm:data-open:slide-in-from-right sm:data-closed:slide-out-to-right",
} as const;

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: keyof typeof SIDES;
  showCloseButton?: boolean;
}) {
  // Panels here open from app state, not a SheetTrigger, so Radix has no
  // trigger to give focus back to and would leave it on <body>. Remember
  // what had focus as the panel opened and return there on close.
  const opener = React.useRef<HTMLElement | null>(null);
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        onOpenAutoFocus={(event) => {
          opener.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
          onOpenAutoFocus?.(event);
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          if (event.defaultPrevented) return;
          const target = opener.current;
          if (target?.isConnected) {
            event.preventDefault();
            target.focus({ preventScroll: true });
          }
        }}
        className={cn(
          // Flat: a 1px seam on the open edge, no shadow. Enter decelerates
          // into place (300ms), exit accelerates away (200ms).
          "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out fixed z-50 flex flex-col gap-4 overflow-hidden text-sm outline-none data-closed:duration-200 data-closed:ease-[cubic-bezier(0.3,0,0.8,0.15)] data-open:duration-300 data-open:ease-[cubic-bezier(0.05,0.7,0.1,1)]",
          SIDES[side],
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button
              variant="ghost"
              // Sits on the header band: band ink, a 44px target on phones.
              className="text-band-foreground hover:text-band-foreground focus-visible:ring-band-foreground absolute top-0.5 right-1 size-11 hover:bg-white/10 sm:top-1.5 sm:right-2 sm:size-9"
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

/** The panel's header band: Enamel Navy, like every board's band. Leaves
 *  room on the right for the close button. */
function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        "bg-band text-band-foreground flex min-h-12 shrink-0 items-center gap-2 py-2 pr-14 pl-4",
        className,
      )}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        // Clear of a phone's home indicator when the page reaches the edge.
        "mt-auto flex shrink-0 flex-col gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
        className,
      )}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "caps text-band-foreground min-w-0 truncate text-[15px] font-bold",
        className,
      )}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
