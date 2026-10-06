import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { useAuthUser } from "@/hooks";
import { useRequestReset } from "@/services/auth";
import { Spinner } from "../ui/spinner";
import { AuthFooter, AuthHeader } from "./signup-form";

export function ResetPasswordForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const { mutate: requestReset, isPending } = useRequestReset();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password || !confirmPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    useAuthUser.getState().setTemporaryPassword(password);
    requestReset(
      { email: email.trim() },
      {
        onError: () => {
          useAuthUser.getState().clearTemporaryCredentials();
        },
      },
    );
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30] selection:bg-[#e2dfff] selection:text-[#0f0069]">
      <AuthHeader />

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-24 sm:px-6 sm:py-28">
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-[36rem] w-[52rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-linear-to-r from-[#3525cd]/12 via-[#fd6a49]/10 to-[#005338]/10 blur-3xl" />

        <form
          className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 shadow-xl shadow-[#4d44e3]/8 sm:p-10"
          onSubmit={handleSubmit}
        >
          <div className="absolute inset-x-8 top-0 h-1 rounded-t-full bg-linear-to-r from-[#3525cd] via-[#fd6a49] to-[#4f46e5] opacity-80" />

          <div className="text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e5eeff] text-[#3525cd] shadow-sm">
              <KeyRound className="size-7" />
            </span>
            <p className="mt-5 text-[11px] font-bold tracking-[0.1em] text-[#777587] uppercase">
              Account recovery
            </p>
            <h1 className="mt-1 text-[30px] leading-9 font-bold tracking-[-0.025em] sm:text-[32px] sm:leading-10">
              Reset your password
            </h1>
            <p className="mt-3 text-[14px] leading-6 text-[#464555]">
              Choose a new password, then verify the change with the code sent to your email.
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div className="space-y-1.5">
              <label
                className="block text-[12px] font-semibold tracking-[0.02em]"
                htmlFor="reset-email"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-[19px] -translate-y-1/2 text-[#464555]" />
                <input
                  autoComplete="email"
                  className="w-full rounded-xl border-0 bg-[#eff4ff] py-3 pr-4 pl-10 text-[14px] leading-[22px] outline-none transition-all placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]"
                  id="reset-email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  required
                  type="email"
                  value={email}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                className="block text-[12px] font-semibold tracking-[0.02em]"
                htmlFor="new-password"
              >
                New password
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-[19px] -translate-y-1/2 text-[#464555]" />
                <input
                  autoComplete="new-password"
                  className="w-full rounded-xl border-0 bg-[#eff4ff] py-3 pr-11 pl-10 text-[14px] leading-[22px] outline-none transition-all placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]"
                  id="new-password"
                  minLength={8}
                  name="password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Create a new password"
                  required
                  type={passwordVisible ? "text" : "password"}
                  value={password}
                />
                <button
                  aria-label={passwordVisible ? "Hide new password" : "Show new password"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#464555] transition-colors hover:text-[#0b1c30]"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  type="button"
                >
                  {passwordVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
              <p className="text-[12px] leading-5 text-[#777587]">Use at least 8 characters.</p>
            </div>

            <div className="space-y-1.5">
              <label
                className="block text-[12px] font-semibold tracking-[0.02em]"
                htmlFor="confirm-password"
              >
                Confirm new password
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-[19px] -translate-y-1/2 text-[#464555]" />
                <input
                  autoComplete="new-password"
                  className="w-full rounded-xl border-0 bg-[#eff4ff] py-3 pr-11 pl-10 text-[14px] leading-[22px] outline-none transition-all placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]"
                  id="confirm-password"
                  minLength={8}
                  name="confirm-password"
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat your new password"
                  required
                  type={confirmationVisible ? "text" : "password"}
                  value={confirmPassword}
                />
                <button
                  aria-label={
                    confirmationVisible
                      ? "Hide password confirmation"
                      : "Show password confirmation"
                  }
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#464555] transition-colors hover:text-[#0b1c30]"
                  onClick={() => setConfirmationVisible((visible) => !visible)}
                  type="button"
                >
                  {confirmationVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#f1fbf7] px-3 py-2.5 text-[12px] leading-5 text-[#315b4e]">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#005338]" />
            <span>We’ll send a six-digit verification code before changing your password.</span>
          </div>

          <button
            className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#3525cd] px-6 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-[#3525cd]/25 transition-all hover:bg-[#4f46e5] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#c7c4d8] disabled:shadow-none"
            disabled={isPending}
            type="submit"
          >
            {isPending ? (
              <>
                <Spinner className="size-5 text-white" />
                <span>Sending code…</span>
              </>
            ) : (
              <>
                <span>Continue to verification</span>
                <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>

          <div className="mt-6 text-center">
            <Link
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#3525cd] transition-colors hover:text-[#4f46e5] hover:underline"
              to="/login"
            >
              <ArrowLeft className="size-4" />
              Return to login
            </Link>
          </div>
        </form>
      </main>

      <AuthFooter />
    </div>
  );
}
