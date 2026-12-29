import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  LibraryCardStudio,
  type CardPlanOption,
  type CardProfileData,
  type CardRequestRow,
  type LibraryCardData,
  type SavedAddressData,
} from "@/components/LibraryCardStudio";

export default async function AccountLibraryCardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  let { data: card } = await admin
    .from("library_cards")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!card) {
    const candidate = `GLZ-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const { data: created } = await admin
      .from("library_cards")
      .insert({
        user_id: user.id,
        card_number: candidate,
        status: "inactive",
        membership_status: "inactive",
      })
      .select("*")
      .single();
    card = created;
  }

  const [{ data: profile }, { data: kyc }, { data: requests }, { data: addresses }, { data: plans }] =
    await Promise.all([
      admin
        .from("profiles")
        .select(
          "full_name, father_name, email, phone, city, address_line, occupation, institution_name, student_id_number, emergency_contact_name, emergency_contact_phone, preferred_loan_days, is_verified, avatar_asset_id"
        )
        .eq("id", user.id)
        .single(),
      admin
        .from("kyc_verifications")
        .select("status, requested_loan_days")
        .eq("user_id", user.id)
        .maybeSingle(),
      admin
        .from("library_card_requests")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      admin
        .from("addresses")
        .select("id, label, recipient_name, phone, line1, city, is_default")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false }),
      admin
        .from("library_card_plans")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ]);

  return (
    <LibraryCardStudio
      card={card as LibraryCardData}
      profile={(profile ?? {}) as CardProfileData}
      kycStatus={kyc?.status ?? null}
      loanDays={kyc?.requested_loan_days ?? profile?.preferred_loan_days ?? 14}
      requests={(requests ?? []) as CardRequestRow[]}
      savedAddresses={(addresses ?? []) as SavedAddressData[]}
      plans={(plans ?? []) as CardPlanOption[]}
    />
  );
}
