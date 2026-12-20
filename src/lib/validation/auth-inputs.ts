import { z } from "zod";
import { INVITATION_SLUG_RE } from "@/src/modules/invitations/starter";

export const MIN_PASSWORD_LENGTH = 8;

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Masukkan alamat email yang valid.")
  .max(160, "Alamat email terlalu panjang.")
  .email("Format alamat email tidak valid.");

export const strongPasswordField = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`)
  .max(128, "Kata sandi terlalu panjang.")
  .refine((val) => /[A-Za-z]/.test(val) && /\d/.test(val), {
    message: "Kata sandi harus mengandung minimal 1 huruf dan 1 angka.",
  });

export const loginInputSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Masukkan kata sandi Anda.").max(128, "Kata sandi terlalu panjang."),
  nextPath: z.string().optional(),
});

export const registerInputSchema = z
  .object({
    fullName: z
      .string()
      .transform((v) => v.replace(/\s+/g, " ").trim())
      .refine((v) => v.length >= 2 && v.length <= 100, {
        message: "Nama lengkap harus 2–100 karakter.",
      }),
    email: emailField,
    password: strongPasswordField,
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
    nextPath: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export const forgotPasswordInputSchema = z.object({
  email: emailField,
});

export const resendVerificationInputSchema = z.object({
  email: emailField,
  nextPath: z.string().optional(),
});

export const resetPasswordInputSchema = z
  .object({
    password: strongPasswordField,
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export const onboardingInputSchema = z.object({
  fullName: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 2 && v.length <= 100, {
      message: "Nama lengkap harus 2–100 karakter.",
    }),
  workspaceName: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 2 && v.length <= 80, {
      message: "Nama ruang kerja harus 2–80 karakter.",
    }),
  createFirstInvitation: z.boolean().optional(),
  starterKey: z.string().trim().max(60).optional(),
  invitationTitle: z.string().trim().max(120).optional(),
  invitationSlug: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .refine((val) => !val || INVITATION_SLUG_RE.test(val), {
      message: "Alamat slug hanya boleh huruf kecil, angka, dan tanda hubung (2–81 karakter).",
    }),
  brideName: z.string().trim().max(40).optional(),
  groomName: z.string().trim().max(40).optional(),
  weddingDate: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), {
      message: "Format tanggal harus YYYY-MM-DD.",
    }),
});

export function mapSupabaseAuthError(
  message: string,
  context: "login" | "register" | "recovery" | "reset"
): string {
  const lower = message.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi tidak sesuai.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email Anda belum diverifikasi. Silakan cek kotak masuk atau kirim ulang tautan verifikasi.";
  }
  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered") ||
    lower.includes("already exists")
  ) {
    return "Alamat email ini sudah terdaftar. Silakan masuk atau gunakan menu lupa kata sandi.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Silakan tunggu beberapa menit sebelum mencoba lagi.";
  }
  if (lower.includes("password should be at least") || lower.includes("weak password")) {
    return `Kata sandi terlalu lemah. Gunakan minimal ${MIN_PASSWORD_LENGTH} karakter dengan huruf dan angka.`;
  }
  if (
    lower.includes("expired") ||
    lower.includes("invalid token") ||
    lower.includes("otp") ||
    lower.includes("session missing")
  ) {
    return "Tautan verifikasi atau reset kata sandi sudah kedaluwarsa atau tidak valid. Silakan minta tautan baru.";
  }
  if (lower.includes("same password") || lower.includes("different from the old")) {
    return "Kata sandi baru harus berbeda dari kata sandi sebelumnya.";
  }

  switch (context) {
    case "login":
      return "Gagal masuk. Periksa kembali email dan kata sandi Anda.";
    case "register":
      return "Gagal mendaftarkan akun. Periksa data Anda lalu coba kembali.";
    case "recovery":
      return "Permintaan pemulihan kata sandi belum dapat diproses saat ini.";
    case "reset":
      return "Gagal memperbarui kata sandi. Silakan minta tautan reset baru.";
  }
}

export function buildPublicOrigin(req: Request): string {
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isBindAllHost = (h: string) => /^0\.0\.0\.0(:\d+)?$/.test(h.toLowerCase());
  const inferProto = (h: string) =>
    /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(h) ? "http" : "https";

  if (forwardedHost && !isBindAllHost(forwardedHost)) {
    const proto = forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : inferProto(forwardedHost);
    return `${proto}://${forwardedHost}`;
  }

  const host = req.headers.get("host")?.split(",")[0]?.trim();
  if (host && !isBindAllHost(host)) {
    const proto = forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : inferProto(host);
    return `${proto}://${host}`;
  }

  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) {
    try {
      return new URL(envUrl).origin;
    } catch {
      // Ignore malformed env URL and continue to fallback
    }
  }

  try {
    const parsed = new URL(req.url);
    if (isBindAllHost(parsed.host)) {
      parsed.hostname = "localhost";
    }
    return parsed.origin;
  } catch {
    return "http://localhost:3000";
  }
}
