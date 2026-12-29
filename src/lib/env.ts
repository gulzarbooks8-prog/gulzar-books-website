export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? "",
  r2AccountId: process.env.R2_ACCOUNT_ID ?? "",
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
  r2Endpoint: process.env.R2_ENDPOINT ?? "",
  r2PublicBucket: process.env.R2_PUBLIC_BUCKET ?? "gulzar-public",
  r2PrivateBucket: process.env.R2_PRIVATE_BUCKET ?? "gulzar-private",
  r2AvatarsBucket: process.env.R2_AVATARS_BUCKET ?? "gulzar-avatars",
  r2PublicBaseUrl: process.env.R2_PUBLIC_BASE_URL ?? "",
  websiteUrl: process.env.WEBSITE_URL ?? "http://localhost:3000",
  adminUrl: process.env.ADMIN_URL ?? "http://localhost:3001",
  jobsSecret: process.env.JOBS_SECRET ?? "",
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET ?? "",
};

export function assertServerEnv() {
  const missing: string[] = [];
  if (!env.supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!env.supabasePublishableKey) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (!env.supabaseSecretKey) missing.push("SUPABASE_SECRET_KEY");
  if (!env.r2Endpoint) missing.push("R2_ENDPOINT");
  if (!env.r2AccessKeyId) missing.push("R2_ACCESS_KEY_ID");
  if (!env.r2SecretAccessKey) missing.push("R2_SECRET_ACCESS_KEY");
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}
