import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Zap } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useLogin } from "@/services/auth/login";
import { Spinner } from "../ui/spinner";
import { AuthFooter, AuthHeader, GoogleIcon, ProductProof } from "./signup-form";

type LoginCardProps = {
  email: string;
  password: string;
  isLoading: boolean;
  passwordVisible: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onGoogleLogin: () => void;
  onTogglePassword: () => void;
};

function LoginCard({
  email,
  password,
  isLoading,
  passwordVisible,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onGoogleLogin,
  onTogglePassword,
}: LoginCardProps) {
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
          Welcome back
        </h1>
        <p className="text-[14px] leading-[22px] text-[#464555]">Login to your Pingpong account</p>
      </div>

      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <label
            className="block text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#0b1c30]"
            htmlFor="email"
          >
            Email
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
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <label
              className="block text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#0b1c30]"
              htmlFor="password"
            >
              Password
            </label>
            <Link
              className="text-[12px] leading-4 font-semibold tracking-[0.02em] text-[#3525cd] transition-colors hover:text-[#4f46e5] hover:underline"
              to="/reset-password"
            >
              Forgot your password?
            </Link>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#464555]">
              <LockKeyhole className="size-[19px]" />
            </div>
            <input
              autoComplete="current-password"
              className="w-full rounded-xl border-0 bg-[#eff4ff] py-3 pr-11 pl-10 text-[14px] leading-[22px] text-[#0b1c30] outline-none transition-all duration-200 placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]"
              id="password"
              name="password"
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="Enter your password"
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
              <span>Login</span>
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
        onClick={onGoogleLogin}
        type="button"
      >
        <GoogleIcon />
        <span>Login with Google</span>
      </button>

      <div className="-mx-8 -mb-8 mt-6 rounded-b-2xl bg-[#eff4ff]/50 p-4 pt-5 text-center sm:-mx-10 sm:-mb-10">
        <p className="text-[13px] leading-[18px] tracking-[0.005em] text-[#464555]">
          Don&apos;t have an account?{" "}
          <Link
            className="ml-1 text-[16px] leading-6 font-semibold tracking-[-0.005em] text-[#3525cd] transition-colors hover:text-[#4f46e5]"
            to="/signup"
          >
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}

export function LoginForm({ className, ...props }: React.ComponentProps<"div">) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const { mutate: login, isPending: isLoading } = useLogin();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    login({ email: email.trim(), password });
  };

  const handleGoogleLogin = () => {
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
              <LoginCard
                email={email}
                isLoading={isLoading}
                onEmailChange={setEmail}
                onGoogleLogin={handleGoogleLogin}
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
