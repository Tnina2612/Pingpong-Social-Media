import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Eye,
  EyeOff,
  Gauge,
  Globe,
  LockKeyhole,
  Mail,
  Shield,
  ShieldCheck,
  UserRound,
  Zap,
} from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { useStorageNotice } from "@/hooks/useStorageNotice";
import { cn } from "@/lib/utils";
import { useRegister } from "@/services/auth/register";
import { Spinner } from "../ui/spinner";

const stats = [
  ["40k+", "Active teams daily"],
  ["99.98%", "Uptime SLA"],
  ["<15ms", "Global voice latency"],
] as const;

export function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}

function Brand() {
  return (
    <Link className="group flex items-center gap-2" to="/">
      <span className="flex h-8 w-8 items-center gap-0.5" aria-hidden="true">
        <span className="relative h-2 w-2 shrink-0">
          <span className="absolute left-0 size-2 rounded-full bg-[#4f46e5]" />
          <span className="absolute left-1.5 size-2 rounded-full bg-[#fd6a49]" />
          <span className="absolute top-0.5 left-[3px] size-1 rounded-full bg-white" />
        </span>
        <span className="ml-1 text-[4px] leading-none font-bold text-[#0b1c30]">Ping...</span>
      </span>
      <span className="text-[20px] leading-7 font-semibold tracking-[-0.01em] text-[#0b1c30] transition-colors group-hover:text-[#3525cd]">
        Pingpong
      </span>
    </Link>
  );
}

export function AuthHeader() {
  return (
    <header className="fixed top-0 z-50 w-full bg-[#f8f9ff]/80 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-12">
        <Brand />
        <div className="flex items-center gap-4">
          <button
            aria-label="Choose language"
            className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#eff4ff] px-2 py-1.5 text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#464555] transition-colors hover:bg-[#e5eeff] hover:text-[#0b1c30]"
            type="button"
          >
            <Globe className="size-[18px]" />
            <span>EN</span>
            <ChevronDown className="size-4" />
          </button>
          <Link
            className="hidden items-center gap-1 text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#464555] transition-colors hover:text-[#0b1c30] sm:flex"
            to="/support"
          >
            <CircleHelp className="size-[18px]" />
            <span>Help</span>
          </Link>
          <div className="flex size-8 items-center justify-center rounded-full bg-[#3525cd] text-white">
            <UserRound className="size-[18px]" />
          </div>
        </div>
      </div>
    </header>
  );
}

type SignupCardProps = {
  email: string;
  password: string;
  isLoading: boolean;
  passwordVisible: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onGoogleSignup: () => void;
  onTogglePassword: () => void;
};

function SignupCard({
  email,
  password,
  isLoading,
  passwordVisible,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onGoogleSignup,
  onTogglePassword,
}: SignupCardProps) {
  return (
    <div className="relative w-full max-w-md rounded-2xl bg-white p-8 shadow-xl shadow-[#4d44e3]/5 sm:p-10">
      <div className="absolute inset-x-8 top-0 h-1 rounded-t-full bg-linear-to-r from-[#3525cd] via-[#fd6a49] to-[#4f46e5] opacity-80" />

      <div className="mb-8 space-y-2 text-center">
        <div className="mb-2 inline-flex items-center justify-center sm:mb-4">
          <div className="flex items-center -space-x-2">
            <div className="flex size-9 items-center justify-center rounded-full bg-[#4f46e5] shadow-md">
              <span className="size-3 rounded-full bg-white" />
            </div>
            <div className="flex size-7 items-center justify-center rounded-full bg-[#fd6a49] opacity-90 shadow">
              <Zap className="size-3.5 fill-white text-white" />
            </div>
          </div>
        </div>
        <h1 className="text-[32px] leading-10 font-bold tracking-[-0.025em] text-[#0b1c30]">
          Create your account
        </h1>
        <p className="text-[14px] leading-[22px] text-[#464555]">
          Enter your email below to create your account
        </p>
      </div>

      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <label
            className="block text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#0b1c30]"
            htmlFor="email"
          >
            Email address
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#464555]">
              <Mail className="size-[19px]" />
            </div>
            <input
              autoComplete="email"
              className="w-full rounded-xl border-0 bg-[#eff4ff] py-3 pr-4 pl-10 text-[14px] leading-[22px] text-[#0b1c30] outline-none transition-all duration-200 placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]"
              id="email"
              name="email"
              onChange={(event) => onEmailChange(event.target.value)}
              placeholder="name@example.com"
              required
              type="email"
              value={email}
            />
          </div>
          <p className="mt-1.5 text-[13px] leading-normal tracking-[0.005em] text-[#464555]">
            We&apos;ll use this to contact you. We will not share your email with anyone else.
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            className="block text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#0b1c30]"
            htmlFor="password"
          >
            Password
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#464555]">
              <LockKeyhole className="size-[19px]" />
            </div>
            <input
              autoComplete="new-password"
              className="w-full rounded-xl border-0 bg-[#eff4ff] py-3 pr-11 pl-10 text-[14px] leading-[22px] text-[#0b1c30] outline-none transition-all duration-200 placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]"
              id="password"
              name="password"
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="Create a strong password"
              required
              type={passwordVisible ? "text" : "password"}
              value={password}
            />
            <button
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3.5 text-[#464555] transition-colors hover:text-[#0b1c30] focus:outline-none"
              onClick={onTogglePassword}
              type="button"
            >
              {passwordVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
          <p className="mt-1.5 text-[13px] leading-[18px] tracking-[0.005em] text-[#464555]">
            Must be at least 8 characters long.
          </p>
        </div>

        <button
          className="group flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3525cd] px-6 py-3.5 text-[16px] leading-6 font-semibold tracking-[-0.005em] text-white shadow-md shadow-[#3525cd]/25 transition-all duration-200 hover:bg-[#4f46e5] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? (
            <>
              <Spinner className="size-5 text-white" />
              <span>Loading...</span>
            </>
          ) : (
            <>
              <span>Sign up</span>
              <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="h-px w-full bg-[#dce9ff]" />
        </div>
        <div className="relative flex justify-center text-center">
          <span className="bg-white px-3 text-[11px] leading-[14px] font-semibold tracking-wider text-[#464555] uppercase">
            Or continue with
          </span>
        </div>
      </div>

      <button
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-[#eff4ff] px-4 py-3 text-[16px] leading-6 font-semibold tracking-[-0.005em] text-[#0b1c30] shadow-sm transition-all duration-200 hover:bg-[#e5eeff] active:scale-[0.99]"
        onClick={onGoogleSignup}
        type="button"
      >
        <GoogleIcon />
        <span>Sign up with Google</span>
      </button>

      <p className="mt-6 text-center text-[13px] leading-relaxed tracking-[0.005em] text-[#464555]">
        By clicking continue, you agree to our{" "}
        <Link
          className="text-[#0b1c30] underline transition-colors hover:text-[#3525cd]"
          to="/terms-of-service"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          className="text-[#0b1c30] underline transition-colors hover:text-[#3525cd]"
          to="/privacy-policy"
        >
          Privacy Policy
        </Link>
        .
      </p>

      <div className="-mx-8 -mb-8 mt-6 rounded-b-2xl bg-[#eff4ff]/50 p-4 pt-5 text-center sm:-mx-10 sm:-mb-10">
        <p className="text-[13px] leading-[18px] tracking-[0.005em] text-[#464555]">
          Already have an account?{" "}
          <Link
            className="ml-1 text-[16px] leading-6 font-semibold tracking-[-0.005em] text-[#3525cd] transition-colors hover:text-[#4f46e5]"
            to="/login"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ProductProof() {
  return (
    <aside className="hidden flex-col justify-between space-y-8 pl-4 lg:col-span-6 lg:flex">
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#dce9ff] px-3 py-1.5 text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#3525cd]">
          <span className="size-2 animate-ping rounded-full bg-[#ae3115]" />
          <span>Fast, frictionless teamwork</span>
        </div>
        <h2 className="text-[32px] leading-[1.375] font-bold tracking-[-0.025em] text-[#0b1c30]">
          Where instant conversations spark live momentum.
        </h2>
        <p className="text-[14px] leading-relaxed text-[#464555]">
          Switch effortlessly between high-velocity team chat, instant audio rooms, and structured
          asynchronous updates.
        </p>
      </div>

      <div className="space-y-4 rounded-2xl bg-white/80 p-6 shadow-sm backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex size-10 items-center justify-center rounded-full bg-[#e2dfff] text-[20px] leading-7 font-semibold text-[#3525cd]">
              <span>P</span>
              <span className="absolute right-0 bottom-0 size-3 rounded-full bg-[#006e4b] ring-2 ring-[#f8f9ff]" />
            </div>
            <div>
              <p className="text-[16px] leading-6 font-semibold tracking-[-0.005em] text-[#0b1c30]">
                Design Sync Room
              </p>
              <p className="text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-[#464555]">
                4 members active right now
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#e2dfff] px-2.5 py-1 text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-[#3525cd]">
            Live voice
          </span>
        </div>
        <div className="flex h-6 items-center gap-1.5 rounded-lg bg-[#eff4ff] px-3 py-1">
          <span className="h-3 w-1 animate-pulse rounded-full bg-[#3525cd]" />
          <span
            className="h-5 w-1 animate-pulse rounded-full bg-[#3525cd]"
            style={{ animationDelay: "150ms" }}
          />
          <span
            className="h-4 w-1 animate-pulse rounded-full bg-[#ae3115]"
            style={{ animationDelay: "300ms" }}
          />
          <span
            className="h-2 w-1 animate-pulse rounded-full bg-[#3525cd]"
            style={{ animationDelay: "75ms" }}
          />
          <span
            className="h-4 w-1 animate-pulse rounded-full bg-[#005338]"
            style={{ animationDelay: "200ms" }}
          />
          <span className="ml-auto text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-[#464555]">
            Spatial audio active
          </span>
        </div>
      </div>

      <div className="flex items-center gap-6 pt-2">
        {stats.map(([value, label], index) => (
          <div className="contents" key={value}>
            {index > 0 && <div className="h-8 w-px bg-[#c7c4d8]/40" />}
            <div>
              <p className="text-[24px] leading-8 font-semibold tracking-[-0.015em] text-[#0b1c30]">
                {value}
              </p>
              <p className="text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-[#464555]">
                {label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-6 border-t border-[#c7c4d8]/40 pt-4 text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-[#464555]">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="size-4 text-[#006e4b]" />
          <span>256-bit SSL encryption</span>
        </div>
        <span className="size-1 rounded-full bg-[#c7c4d8]" />
        <div className="flex items-center gap-1.5">
          <Gauge className="size-4 text-[#3525cd]" />
          <span>Instant workspace activation</span>
        </div>
        <span className="size-1 rounded-full bg-[#c7c4d8]" />
        <div className="flex items-center gap-1.5">
          <Shield className="size-4 text-[#464555]" />
          <span>GDPR & SOC-2 aligned</span>
        </div>
      </div>
    </aside>
  );
}

export function AuthFooter() {
  const openStorageDetails = useStorageNotice((state) => state.openDetails);

  return (
    <footer className="w-full bg-[#eff4ff] py-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-[13px] leading-[18px] tracking-[0.005em] text-[#464555] sm:flex-row lg:px-12">
        <div className="flex items-center gap-2">
          <span className="size-2 animate-pulse rounded-full bg-[#006e4b]" />
          <Link className="transition-colors hover:text-[#0b1c30]" to="/support">
            Support center
          </Link>
        </div>
        <nav
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
          aria-label="Legal and support"
        >
          <Link className="transition-colors hover:text-[#0b1c30]" to="/privacy-policy">
            Privacy Policy
          </Link>
          <Link className="transition-colors hover:text-[#0b1c30]" to="/terms-of-service">
            Terms of Service
          </Link>
          <button
            className="rounded-sm transition-colors outline-none hover:text-[#0b1c30] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40"
            onClick={openStorageDetails}
            type="button"
          >
            Cookies
          </button>
          <Link className="transition-colors hover:text-[#0b1c30]" to="/support">
            Support
          </Link>
        </nav>
        <div>© 2026 Pingpong</div>
      </div>
    </footer>
  );
}

export function SignupForm({ className, ...props }: React.ComponentProps<"div">) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [generatedUsername] = useState(() => `pingpong-${crypto.randomUUID().slice(0, 8)}`);
  const { mutate: register, isPending: isLoading } = useRegister();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }
    register({ username: generatedUsername, email: email.trim(), password });
  };

  const handleGoogleSignup = () => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";
    window.location.href = `${baseUrl}/auth/google`;
  };

  return (
    <div
      className={cn(
        "flex min-h-screen w-full flex-col justify-between bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30] selection:bg-[#e2dfff] selection:text-[#0f0069]",
        className,
      )}
      {...props}
    >
      <AuthHeader />
      <main className="w-full flex-1 bg-[#f8f9ff] pt-16">
        <div className="relative flex min-h-[calc(100vh-8rem)] w-full items-center justify-center overflow-hidden px-4 py-8 lg:py-16">
          <div className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-[#e2dfff] opacity-60 blur-3xl" />
          <div className="pointer-events-none absolute top-1/2 -right-32 size-80 rounded-full bg-[#ffdad2] opacity-40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 size-72 rounded-full bg-[#6ffbbe] opacity-30 blur-3xl" />
          <div className="relative mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex w-full justify-center lg:col-span-6 lg:justify-start">
              <SignupCard
                email={email}
                isLoading={isLoading}
                onEmailChange={setEmail}
                onGoogleSignup={handleGoogleSignup}
                onPasswordChange={setPassword}
                onSubmit={handleSubmit}
                onTogglePassword={() => setPasswordVisible((visible) => !visible)}
                password={password}
                passwordVisible={passwordVisible}
              />
            </div>
            <ProductProof />
          </div>
        </div>
      </main>
      <AuthFooter />
    </div>
  );
}
