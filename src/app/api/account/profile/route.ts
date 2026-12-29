import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: body?.full_name ? String(body.full_name).trim() : undefined,
      father_name: body?.father_name ? String(body.father_name).trim() : null,
      phone: body?.phone ? String(body.phone).trim() : null,
      date_of_birth: body?.date_of_birth || null,
      gender: body?.gender || null,
      national_id_number: body?.national_id_number ? String(body.national_id_number).trim() : null,
      occupation: body?.occupation || "general_reader",
      institution_name: body?.institution_name ? String(body.institution_name).trim() : null,
      student_id_number: body?.student_id_number ? String(body.student_id_number).trim() : null,
      city: body?.city ? String(body.city).trim() : null,
      address_line: body?.address_line ? String(body.address_line).trim() : null,
      emergency_contact_name: body?.emergency_contact_name ? String(body.emergency_contact_name).trim() : null,
      emergency_contact_phone: body?.emergency_contact_phone ? String(body.emergency_contact_phone).trim() : null,
      bio: body?.bio ? String(body.bio).trim() : null,
      preferred_loan_days: body?.preferred_loan_days === 7 ? 7 : 14,
      preferred_language: body?.preferred_language ? String(body.preferred_language) : "en",
      ...(body?.avatar_asset_id ? { avatar_asset_id: String(body.avatar_asset_id) } : {}),
    })
    .eq("id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ profile: data });
}
