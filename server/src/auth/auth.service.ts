import { randomBytes, randomInt } from "node:crypto";
import { ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { GlobalRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { Response } from "express";
import Redis from "ioredis";
import { MailService } from "src/mail/mail.service";
import { PrismaService } from "src/prisma/prisma.service";
import { LoginDto, RegisterDto, ResetPasswordDto, VerifyOtpDto } from "./dto";

export interface GoogleOAuthUser {
  provider: "google";
  providerId: string;
  email?: string;
  username?: string;
  avatar?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private mail: MailService,
    @Inject("REDIS") private redis: Redis,
  ) {}

  private async signToken(userId: string, userEmail: string, userRole: GlobalRole) {
    const payload = {
      sub: userId,
      email: userEmail,
      role: userRole,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload),
      this.jwt.signAsync(payload, {
        secret: this.config.get<string>("JWT_REFRESH_SECRET"),
        expiresIn: this.config.get("JWT_REFRESH_EXPIRES_IN") || "7d",
      }),
    ]);
    await this.updateRefreshToken(userId, refreshToken);

    return {
      accessToken,
      refreshToken,
    };
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    const hashed = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: hashed },
    });
  }

  private generateOtp() {
    return randomInt(100000, 1000000).toString();
  }

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ForbiddenException("Registration failed. Please check your details.");
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const otp = this.generateOtp();
    const hashedOtp = await bcrypt.hash(otp, 10);

    await this.prisma.user.create({
      data: {
        ...dto,
        password: hashedPassword,
      },
    });
    await this.redis.set(`email:otp:${dto.email}`, hashedOtp, "EX", 300);
    await this.mail.sendOtpMail(dto.email, otp);

    return { message: "OTP is sent to email" };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        email: dto.email,
      },
    });
    // Unknown emails and wrong passwords share one response so the endpoint cannot be used to
    // discover which addresses have accounts. Activation status is revealed only after the
    // password matches, which the client needs to route the user to OTP verification.
    const match = user ? await bcrypt.compare(dto.password, user.password) : false;
    if (!user || !match) {
      throw new ForbiddenException("Invalid email or password");
    }
    if (!user.isActivated) {
      throw new ForbiddenException("Email is not activated");
    }

    const tokens = await this.signToken(user.id, user.email, user.role);
    return {
      user: {
        id: user?.id,
        username: user.username,
        avatar: user?.avatar,
        hasCompletedOnboarding: user.selectedCategories.length > 0,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async refreshToken(refreshToken: string, res: Response) {
    if (!refreshToken) {
      throw new ForbiddenException("No refresh token");
    }
    const payload = await this.jwt.verify(refreshToken, {
      secret: this.config.get<string>("JWT_REFRESH_SECRET"),
    });
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user?.refreshToken) {
      throw new ForbiddenException("Invalid credentials");
    }

    const isValid = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isValid) {
      throw new ForbiddenException("Invalid credentials");
    }

    const tokens = await this.signToken(user.id, user.email, user.role);
    res.cookie("refreshToken", tokens.refreshToken, {
      httpOnly: true,
      secure: this.config.get<string>("NODE_ENV") === "production",
      sameSite: "strict",
      path: "/api/auth/refresh",
    });

    return {
      accessToken: tokens.accessToken,
    };
  }

  async logout(userId: string, res: Response) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
    res.clearCookie("refreshToken", {
      path: "/api/auth/refresh",
    });
    return { message: "Logged out" };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const otpKey = `email:otp:${dto.email}`;
    const attemptKey = `otp:verify:${dto.email}`;
    const attempts = await this.redis.incr(attemptKey);

    if (attempts === 1) {
      await this.redis.expire(attemptKey, 300);
    }
    if (attempts > 5) {
      throw new ForbiddenException("Too many attempts. Please try again later");
    }
    const storedOtp = await this.redis.get(otpKey);

    if (!storedOtp) {
      throw new ForbiddenException("OTP expired or invalid");
    }

    const isValid = await bcrypt.compare(dto.otp, storedOtp);
    if (!isValid) {
      throw new ForbiddenException("Invalid OTP");
    }
    await this.prisma.user.update({
      where: { email: dto.email },
      data: { isActivated: true },
    });

    await this.redis.del(otpKey);
    await this.redis.del(attemptKey);
    return { message: "Email verified successfully" };
  }

  async resendOtp(email: string) {
    const resendKey = `otp:resend:${email}`;
    const otpKey = `email:otp:${email}`;

    const isCoolDown = await this.redis.get(resendKey);
    if (isCoolDown) {
      throw new ForbiddenException("Please wait before requesting another OTP");
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    // Always set cooldown and return success to prevent user enumeration
    await this.redis.set(resendKey, "1", "EX", 60);

    // Only send OTP if user exists and is not activated
    if (user && !user.isActivated) {
      const otp = this.generateOtp();
      const hashedOtp = await bcrypt.hash(otp, 10);
      await this.redis.set(otpKey, hashedOtp, "EX", 300);
      await this.mail.sendOtpMail(email, otp);
    }

    return { message: "If your email is registered, an OTP has been sent" };
  }

  async requestResetPassword(email: string) {
    const resendKey = `reset:resend:${email}`;
    const otpKey = `reset:otp:${email}`;

    const isCoolDown = await this.redis.get(resendKey);
    if (isCoolDown) {
      throw new ForbiddenException("Please wait before requesting another OTP");
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    // Always set cooldown and return success to prevent user enumeration
    await this.redis.set(resendKey, "1", "EX", 60);

    // Only send OTP if user exists
    if (user) {
      const otp = this.generateOtp();
      const hashedOtp = await bcrypt.hash(otp, 10);
      await this.redis.set(otpKey, hashedOtp, "EX", 300);
      await this.mail.sendResetPasswordOtpMail(email, otp);
    }

    return {
      message: "If your email is registered, a password reset OTP has been sent",
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const otpKey = `reset:otp:${dto.email}`;
    const attemptKey = `reset:attempt:${dto.email}`;

    const attempts = await this.redis.incr(attemptKey);
    if (attempts === 1) {
      await this.redis.expire(attemptKey, 300);
    }
    if (attempts > 5) {
      throw new ForbiddenException("Too many attempts. Please try again later");
    }

    const storedOtp = await this.redis.get(otpKey);
    if (!storedOtp) {
      throw new ForbiddenException("OTP expired or invalid");
    }
    const isValid = await bcrypt.compare(dto.otp, storedOtp);
    if (!isValid) {
      throw new ForbiddenException("Invalid OTP");
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { email: dto.email },
      data: { password: hashedPassword, refreshToken: null },
    });

    await this.redis.del(otpKey);
    await this.redis.del(attemptKey);
    return { message: "Password reset successfully" };
  }

  async googleLogin(googleUser: GoogleOAuthUser) {
    let user = await this.prisma.user.findFirst({
      where: {
        oauthAccounts: {
          some: {
            provider: "google",
            providerAccountId: googleUser.providerId,
          },
        },
      },
    });

    if (!user) {
      user = await this.prisma.user.findUnique({
        where: {
          email: googleUser.email,
        },
      });

      if (user) {
        await this.prisma.oAuthAccount.create({
          data: {
            provider: "google",
            providerAccountId: googleUser.providerId,
            userId: user.id,
          },
        });
      } else {
        const randomPassword = randomBytes(16).toString("hex");
        const hashedPassword = await bcrypt.hash(randomPassword, 10);
        user = await this.prisma.user.create({
          data: {
            email: googleUser.email!,
            username: googleUser.username!,
            password: hashedPassword,
            avatar: googleUser.avatar,

            oauthAccounts: {
              create: {
                provider: "google",
                providerAccountId: googleUser.providerId,
              },
            },
          },
        });
      }
    }

    const { accessToken, refreshToken } = await this.signToken(user.id, user.email, user.role);

    return {
      user,
      accessToken,
      refreshToken,
    };
  }

  async createGoogleOAuthCode(user: GoogleOAuthUser) {
    const code = randomBytes(32).toString("hex");

    await this.redis.set(`oauth:google:${code}`, JSON.stringify(user), "EX", 60);

    return code;
  }

  async exchangeGoogleOAuthCode(code: string) {
    const key = `oauth:google:${code}`;

    const value = await this.redis.getdel(key);

    if (!value) {
      throw new UnauthorizedException("Invalid or expired OAuth code");
    }

    const googleUser = JSON.parse(value) as GoogleOAuthUser;

    return this.googleLogin(googleUser);
  }
}
