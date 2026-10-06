import { ArrowRight, MailCheck, RefreshCwIcon, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuthUser } from "@/hooks";
import { useResendOtp, useVerifyOtp } from "@/services/auth";
import { Spinner } from "../ui/spinner";
import { AuthFooter, AuthHeader } from "./signup-form";

export function InputOTPForm() {
  const [otp, setOtp] = useState("");
  const { temporaryEmail } = useAuthUser();
  const { mutate: verifyOtp, isPending: isVerifying } = useVerifyOtp();
  const { mutate: resendOtp, isPending: isResending } = useResendOtp();

  const handleVerify = () => {
    if (otp.length === 6 && temporaryEmail) {
      verifyOtp({ email: temporaryEmail, otp });
    }
  };

  const handleResend = () => {
    resendOtp();
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30] selection:bg-[#e2dfff] selection:text-[#0f0069]">
      <AuthHeader />

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-24 sm:px-6 sm:py-28">
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-[30rem] w-[48rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-linear-to-r from-[#3525cd]/12 via-[#fd6a49]/10 to-[#005338]/10 blur-3xl" />

        <form
          className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 shadow-xl shadow-[#4d44e3]/8 sm:p-10"
          onSubmit={(event) => {
            event.preventDefault();
            handleVerify();
          }}
        >
          <div className="absolute inset-x-8 top-0 h-1 rounded-t-full bg-linear-to-r from-[#3525cd] via-[#fd6a49] to-[#4f46e5] opacity-80" />

          <div className="text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e5eeff] text-[#3525cd] shadow-sm">
              <MailCheck className="size-7" />
            </span>
            <p className="mt-5 text-[11px] font-bold tracking-[0.1em] text-[#777587] uppercase">
              One last step
            </p>
            <h1 className="mt-1 text-[30px] leading-9 font-bold tracking-[-0.025em] sm:text-[32px] sm:leading-10">
              Verify your email
            </h1>
            <p className="mt-3 text-[14px] leading-6 text-[#464555]">
              Enter the six-digit code sent to
              <span className="block break-all font-semibold text-[#0b1c30]">
                {temporaryEmail || "your email address"}
              </span>
            </p>
          </div>

          <div className="mt-8">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <label
                className="text-[12px] font-semibold tracking-[0.02em] text-[#0b1c30]"
                htmlFor="otp-verification"
              >
                Verification code
              </label>
              <button
                className="inline-flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-3 py-1.5 text-[11px] font-semibold text-[#3525cd] transition-colors hover:bg-[#e5eeff] disabled:cursor-wait disabled:opacity-60"
                disabled={isResending}
                onClick={handleResend}
                type="button"
              >
                <RefreshCwIcon className={`size-3.5 ${isResending ? "animate-spin" : ""}`} />
                {isResending ? "Sending…" : "Resend code"}
              </button>
            </div>

            <InputOTP
              autoComplete="one-time-code"
              containerClassName="w-full"
              id="otp-verification"
              maxLength={6}
              onChange={setOtp}
              required
              value={otp}
            >
              <InputOTPGroup className="w-full gap-2">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <InputOTPSlot
                    className="h-12 min-w-0 flex-1 rounded-xl border-0 bg-[#eff4ff] text-[19px] font-bold text-[#0b1c30] shadow-none first:rounded-xl first:border-l last:rounded-xl data-[active=true]:z-0 data-[active=true]:bg-white data-[active=true]:ring-2 data-[active=true]:ring-[#3525cd]"
                    index={index}
                    key={index}
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#f1fbf7] px-3 py-2.5 text-[12px] leading-5 text-[#315b4e]">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#005338]" />
              <span>The code expires in five minutes. Never share it with anyone.</span>
            </div>
          </div>

          <button
            className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#3525cd] px-6 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-[#3525cd]/25 transition-all hover:bg-[#4f46e5] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#c7c4d8] disabled:shadow-none"
            disabled={otp.length !== 6 || isVerifying || !temporaryEmail}
            type="submit"
          >
            {isVerifying ? (
              <>
                <Spinner className="size-5 text-white" />
                <span>Verifying…</span>
              </>
            ) : (
              <>
                <span>Verify and continue</span>
                <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>

          <div className="mt-6 border-t border-[#dce9ff] pt-5 text-center text-[13px] leading-5 text-[#464555]">
            <p>
              No longer have access to this address?{" "}
              <Link
                className="font-semibold text-[#3525cd] transition-colors hover:text-[#4f46e5] hover:underline"
                to="/support"
              >
                Visit Support
              </Link>
            </p>
            <p className="mt-2">
              Entered the wrong email?{" "}
              <Link
                className="font-semibold text-[#3525cd] transition-colors hover:text-[#4f46e5] hover:underline"
                to="/signup"
              >
                Start again
              </Link>
            </p>
          </div>
        </form>
      </main>

      <AuthFooter />
    </div>
  );
}
