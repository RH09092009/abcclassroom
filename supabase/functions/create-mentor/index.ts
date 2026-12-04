import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const { email, passcode, name, phone, course_ids } = body;

    if (!email || !passcode || !name) {
      return new Response(
        JSON.stringify({ error: "Name, email, and passcode are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const password = `abc_cls_${passcode}`;

    // Check if user already exists
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const existing = existingUsers?.users?.find(
      (u: any) => u.email?.toLowerCase() === email.toLowerCase()
    );

    let userId: string;

    if (existing) {
      // Update existing user to mentor
      const { error: updateErr } = await supabase.auth.admin.updateUserById(existing.id, {
        password,
        app_metadata: { role: "mentor" },
        user_metadata: { name, phone: phone || "" },
      });
      if (updateErr) {
        return new Response(
          JSON.stringify({ error: updateErr.message }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      userId = existing.id;
      await supabase.from("profiles").update({ role: "mentor", name, phone: phone || "" }).eq("id", userId);
    } else {
      // Create new mentor
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, phone: phone || "" },
        app_metadata: { role: "mentor" },
      });

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      userId = data.user.id;
      // Promote profile to mentor (trigger creates as student)
      await supabase.from("profiles").update({ role: "mentor", name, phone: phone || "" }).eq("id", userId);
    }

    // Assign courses if provided
    if (course_ids && Array.isArray(course_ids) && course_ids.length > 0) {
      const rows = course_ids.map((cid: string) => ({ course_id: cid, mentor_id: userId }));
      await supabase.from("course_mentors").upsert(rows, { onConflict: "course_id,mentor_id", ignoreDuplicates: true });
    }

    return new Response(
      JSON.stringify({ success: true, message: "Mentor account created", userId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
