import { ArrowUpRight, Cookie, LockKeyhole, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { useStorageNotice } from "@/hooks/useStorageNotice";
import {
  browserStorageItems,
  cookielessServices,
  countItemsInCategory,
  STORAGE_NOTICE_KEY,
  STORAGE_NOTICE_REVIEWED_LABEL,
  type StorageCategoryId,
  storageCategories,
} from "@/lib/browser-storage";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#3525cd]/40 focus-visible:ring-offset-2";

const primaryButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#3525cd] px-5 py-2.5 text-[13px] font-semibold text-white shadow-md shadow-[#3525cd]/20 transition-all hover:bg-[#4f46e5] active:scale-[0.98] sm:min-h-10 ${focusRing}`;

const secondaryButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#eff4ff] px-5 py-2.5 text-[13px] font-semibold text-[#3525cd] transition-colors hover:bg-[#e5eeff] sm:min-h-10 ${focusRing}`;

const categoryStatus = (id: StorageCategoryId) => {
  if (id === "essential") return "always-on";
  return countItemsInCategory(id) > 0 ? "in-use" : "not-used";
};

function StorageNoticeBanner() {
  const titleId = useId();
  const descriptionId = useId();
  const acknowledge = useStorageNotice((state) => state.acknowledge);
  const openDetails = useStorageNotice((state) => state.openDetails);

  return (
    <section
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] mx-auto max-w-3xl rounded-2xl border border-[#dce9ff] bg-white/95 p-4 font-[DM_Sans] text-[#0b1c30] shadow-[0_18px_55px_rgba(11,28,48,0.18)] backdrop-blur-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-300 sm:inset-x-6 sm:bottom-6 sm:p-5"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e5eeff] text-[#3525cd]">
            <Cookie aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] leading-6 font-bold" id={titleId}>
              Pingpong only uses essential cookies
            </h2>
            <p className="mt-0.5 text-[13px] leading-5 text-[#464555]" id={descriptionId}>
              A sign-in cookie and browser storage keep your account signed in and secure. We
              don&apos;t use analytics, advertising, or tracking cookies, so there&apos;s nothing to
              accept or reject.
            </p>
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 md:flex">
          <button className={secondaryButton} onClick={openDetails} type="button">
            View details
          </button>
          <button className={primaryButton} onClick={acknowledge} type="button">
            Got it
          </button>
        </div>
      </div>
    </section>
  );
}

function StorageDetailsDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const open = useStorageNotice((state) => state.detailsOpen);
  const acknowledge = useStorageNotice((state) => state.acknowledge);
  const closeDetails = useStorageNotice((state) => state.closeDetails);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // The native modal dialog provides the focus trap, Escape handling, inert
    // background, and focus return to the control that opened it.
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <dialog
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden rounded-3xl bg-white p-0 font-[DM_Sans] text-[#0b1c30] shadow-2xl backdrop:bg-[#213145]/50 backdrop:backdrop-blur-md"
      onClose={closeDetails}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDetails();
      }}
      ref={dialogRef}
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        <header className="flex items-start gap-4 border-b border-[#dce9ff] p-5 sm:p-6">
          <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-[#e5eeff] text-[#3525cd] sm:flex">
            <Cookie aria-hidden="true" className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              className="text-[20px] leading-7 font-bold tracking-[-0.01em] sm:text-[22px] sm:leading-8"
              id={titleId}
            >
              Cookies &amp; browser storage
            </h2>
            <p className="mt-1 text-[14px] leading-[22px] text-[#464555]" id={descriptionId}>
              Pingpong only stores what it needs to sign you in and keep your account secure. No
              optional cookies are used, so there is nothing to turn on or off.
            </p>
          </div>
          <button
            aria-label="Close cookie details"
            className={`-mt-1 -mr-1 shrink-0 rounded-full p-2.5 text-[#777587] transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30] ${focusRing}`}
            onClick={closeDetails}
            type="button"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain p-5 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin] sm:p-6">
          <section aria-labelledby={`${titleId}-categories`}>
            <h3
              className="text-[11px] font-bold tracking-[0.08em] text-[#777587] uppercase"
              id={`${titleId}-categories`}
            >
              Cookie categories
            </h3>
            <ul className="mt-3 grid gap-2">
              {storageCategories.map((category) => {
                const status = categoryStatus(category.id);
                return (
                  <li className="rounded-2xl bg-[#f8f9ff] p-4" key={category.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-[14px] font-bold">{category.label}</h4>
                      {status === "always-on" && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f4ef] px-2.5 py-1 text-[12px] font-semibold text-[#005338]">
                          <LockKeyhole aria-hidden="true" className="size-3.5" />
                          Always on
                        </span>
                      )}
                      {status === "in-use" && (
                        <span className="rounded-full bg-[#e5eeff] px-2.5 py-1 text-[12px] font-semibold text-[#3525cd]">
                          In use
                        </span>
                      )}
                      {status === "not-used" && (
                        <span className="rounded-full bg-[#eff4ff] px-2.5 py-1 text-[12px] font-semibold text-[#464555]">
                          Not used
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] leading-5 text-[#464555]">
                      {category.description}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby={`${titleId}-stored`}>
            <h3
              className="text-[11px] font-bold tracking-[0.08em] text-[#777587] uppercase"
              id={`${titleId}-stored`}
            >
              Stored on your device
            </h3>
            <ul className="mt-3 grid gap-2">
              {browserStorageItems.map((item) => (
                <li className="rounded-2xl border border-[#dce9ff] p-4" key={item.name}>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <code className="rounded-md bg-[#eff4ff] px-2 py-0.5 font-mono text-[13px] font-semibold break-all text-[#3525cd]">
                      {item.name}
                    </code>
                    <span className="text-[12px] font-semibold text-[#777587]">
                      {item.kind} · {item.provider} · Essential
                    </span>
                  </div>
                  <dl className="mt-3 grid gap-x-4 gap-y-1 text-[13px] leading-5 sm:grid-cols-[80px_minmax(0,1fr)] sm:gap-y-2">
                    <dt className="font-semibold">Purpose</dt>
                    <dd className="text-[#464555]">{item.purpose}</dd>
                    <dt className="mt-1 font-semibold sm:mt-0">Duration</dt>
                    <dd className="text-[#464555]">{item.duration}</dd>
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby={`${titleId}-services`}>
            <h3
              className="text-[11px] font-bold tracking-[0.08em] text-[#777587] uppercase"
              id={`${titleId}-services`}
            >
              Services that set no cookies
            </h3>
            <p className="mt-2 text-[13px] leading-5 text-[#464555]">
              These providers receive ordinary request data, such as your IP address and browser
              details, when Pingpong loads them. They don&apos;t set cookies or store data on your
              device for Pingpong.
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {cookielessServices.map((service) => (
                <li className="rounded-2xl bg-[#f8f9ff] p-4" key={service.name}>
                  <p className="text-[14px] font-bold">{service.name}</p>
                  <p className="mt-1 text-[13px] leading-5 text-[#464555]">{service.purpose}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="rounded-2xl bg-[#eff4ff] p-4 text-[13px] leading-5 text-[#464555]">
            <p>
              To remove this data, log out or clear site data in your browser settings. Last
              reviewed {STORAGE_NOTICE_REVIEWED_LABEL}.
            </p>
            <a
              className={`mt-2 inline-flex items-center gap-1 rounded-sm font-semibold text-[#3525cd] hover:text-[#4f46e5] hover:underline ${focusRing}`}
              href="/privacy-policy#cookies"
            >
              Read the Privacy Policy <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>

        <footer className="flex justify-end border-t border-[#dce9ff] bg-[#f8f9ff] px-5 py-4 sm:px-6">
          <button
            className={`${primaryButton} w-full sm:w-auto`}
            onClick={acknowledge}
            type="button"
          >
            Got it
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export function StorageNotice() {
  const acknowledged = useStorageNotice((state) => state.acknowledged);
  const syncFromStorage = useStorageNotice((state) => state.syncFromStorage);

  useEffect(() => {
    // Keep other open tabs in step when the notice is dismissed in one of them.
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === STORAGE_NOTICE_KEY) syncFromStorage();
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [syncFromStorage]);

  return (
    <>
      {!acknowledged && <StorageNoticeBanner />}
      <StorageDetailsDialog />
    </>
  );
}
