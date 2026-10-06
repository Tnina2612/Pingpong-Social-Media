import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Cpu,
  Film,
  FlaskConical,
  Gamepad2,
  Landmark,
  Laugh,
  Leaf,
  Music2,
  Newspaper,
  Palette,
  PawPrint,
  Sparkles,
  TrendingUp,
  Trophy,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { useAuthUser } from "@/hooks";
import { useOnboardInterests } from "@/services/homepage/onboard-interests";
import { CATEGORIES, type InterestCategory } from "@/types/interests";

const MINIMUM_TOPICS = 3;

const topicDetails = {
  Technology: { description: "Hardware, startups & frontier tools", icon: Cpu },
  Sports: { description: "Leagues, live matches & athletes", icon: Trophy },
  Music: { description: "Live sessions, artists & production", icon: Music2 },
  Movies: { description: "Reviews, trailers & film directors", icon: Film },
  Gaming: { description: "Game development, tournaments & streams", icon: Gamepad2 },
  News: { description: "Global headlines & deep analysis", icon: Newspaper },
  Programming: { description: "Frontend, systems & open source", icon: Code2 },
  Food: { description: "Recipes, dining trends & coffee", icon: UtensilsCrossed },
  "Fashion and beauty": {
    description: "Style, beauty & creative expression",
    icon: Sparkles,
  },
  "Business and finance": {
    description: "Markets, founders & personal finance",
    icon: TrendingUp,
  },
  "Arts and culture": { description: "Museums, heritage & creative work", icon: Palette },
  Animal: { description: "Pets, wildlife & animal stories", icon: PawPrint },
  Funny: { description: "Comedy, memes & lighthearted moments", icon: Laugh },
  Science: { description: "Research, space & new discoveries", icon: FlaskConical },
  Nature: { description: "Ecology, wildlife & outdoor adventures", icon: Leaf },
  Politics: { description: "Policy, government & civic discussion", icon: Landmark },
  "Anime and manga": { description: "Series, artists & fan communities", icon: BookOpen },
} satisfies Record<InterestCategory, { description: string; icon: LucideIcon }>;

export default function OnboardingModal() {
  const navigate = useNavigate();
  const { mutateAsync: onboardInterests } = useOnboardInterests();
  const [selectedTopics, setSelectedTopics] = useState<InterestCategory[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasMinimumTopics = selectedTopics.length >= MINIMUM_TOPICS;
  const topicsRemaining = Math.max(MINIMUM_TOPICS - selectedTopics.length, 0);

  const toggleTopic = (topic: InterestCategory) => {
    setSelectedTopics((previousTopics) =>
      previousTopics.includes(topic)
        ? previousTopics.filter((selectedTopic) => selectedTopic !== topic)
        : [...previousTopics, topic],
    );
  };

  const handleSubmit = async () => {
    if (!hasMinimumTopics) return;

    const authState = useAuthUser.getState();
    if (!authState.user || !authState.accessToken) {
      toast.error("Session expired. Please login again.");
      navigate("/login", { replace: true });
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await onboardInterests({ topics: selectedTopics });

      useAuthUser.getState().setAuthUser(
        {
          ...authState.user,
          hasCompletedOnboarding: true,
        },
        authState.accessToken,
      );

      toast.success(data.message || "Interests saved successfully");
      navigate("/homepage", { replace: true });
    } catch {
      // Error toast is handled in mutation onError.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#f8f9ff] font-[DM_Sans] text-slate-800 antialiased selection:bg-indigo-600 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(79,70,229,0.06)_0%,transparent_40%),radial-gradient(circle_at_88%_82%,rgba(244,63,94,0.04)_0%,transparent_45%),radial-gradient(circle_at_50%_50%,rgba(99,102,241,0.02)_0%,transparent_60%)]"
      />

      <main className="relative mx-auto flex w-full max-w-[1138px] items-center justify-center px-4 py-8 sm:px-6 sm:py-10 lg:py-14">
        <section className="relative w-full overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_-8px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.02)] sm:p-10 lg:p-12">
          <div className="mx-auto mb-9 max-w-2xl text-center sm:mb-10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-600" />
              Personalize Experience
            </div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              What do you want to see?
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-500 sm:text-lg">
              Select at least <span className="font-semibold text-slate-800">3 interests</span> to
              personalize your community feed, audio spaces, and prototypes. They will be visible on
              your profile.
            </p>
          </div>

          <div className="mb-8 flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="font-semibold text-slate-900">Recommended Topics</span>
              <span className="text-xs font-normal text-slate-400">
                Pick from audio, tech & creative spaces
              </span>
            </div>
            <div
              className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                hasMinimumTopics
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
              role="status"
            >
              {hasMinimumTopics ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-amber-500" />
              )}
              <span>
                {hasMinimumTopics
                  ? `${selectedTopics.length} selected (Ready to continue)`
                  : `${selectedTopics.length} of ${MINIMUM_TOPICS} selected (Select ${topicsRemaining} more)`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {CATEGORIES.map((category) => {
              const isSelected = selectedTopics.includes(category);
              const details = topicDetails[category];
              const TopicIcon = details.icon;

              return (
                <button
                  aria-pressed={isSelected}
                  className={`group relative min-h-[140px] cursor-pointer rounded-2xl p-5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-2 border-indigo-600 bg-indigo-50/40 shadow-sm hover:shadow-md"
                      : "border border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50 hover:shadow-sm"
                  }`}
                  key={category}
                  onClick={() => toggleTopic(category)}
                  type="button"
                >
                  <span className="flex items-start justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                        isSelected
                          ? "border-indigo-200 bg-white text-indigo-600 shadow-sm"
                          : "border-slate-200/70 bg-slate-50 text-slate-600 group-hover:text-slate-900"
                      }`}
                    >
                      <TopicIcon aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "border border-slate-300 text-transparent"
                      }`}
                    >
                      <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                  </span>
                  <span className="mt-4 block">
                    <span className="block text-base font-bold tracking-tight text-slate-900">
                      {category}
                    </span>
                    <span
                      className={`mt-0.5 block text-xs ${isSelected ? "text-slate-500" : "text-slate-400"}`}
                    >
                      {details.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
            <div className="order-2 flex items-start gap-2 text-xs text-slate-500 sm:order-1 sm:items-center">
              <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-500 sm:mt-0" />
              <span>You can change or customize these preferences anytime from settings.</span>
            </div>
            <div className="order-1 flex w-full items-center justify-end gap-3 sm:order-2 sm:w-auto">
              <button
                className="w-1/2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 sm:w-auto"
                onClick={() => navigate(-1)}
                type="button"
              >
                Back
              </button>
              <button
                className="inline-flex w-1/2 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-8 py-3 text-sm font-semibold text-white shadow-[0_10px_25px_-5px_rgba(79,70,229,0.35)] transition-all duration-150 hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none sm:w-auto"
                disabled={!hasMinimumTopics || isSubmitting}
                onClick={handleSubmit}
                type="button"
              >
                <span>{isSubmitting ? "Saving..." : "Continue"}</span>
                {!isSubmitting && (
                  <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />
                )}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative w-full border-t border-slate-200/50 px-6 py-6 text-center text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-semibold text-slate-500">Pingpong</span>
            <span>© 2026 Pingpong. All rights reserved.</span>
          </div>
          <nav
            aria-label="Legal"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          >
            <a className="transition-colors hover:text-slate-700" href="#community-guidelines">
              Community Guidelines
            </a>
            <Link className="transition-colors hover:text-slate-700" to="/privacy-policy">
              Privacy Policy
            </Link>
            <Link className="transition-colors hover:text-slate-700" to="/terms-of-service">
              Terms of Service
            </Link>
            <Link className="transition-colors hover:text-slate-700" to="/support">
              Support
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
