import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Get profile and workspace info
  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  let currentStep = 1;
  let workspaceId: string | undefined;

  if (profile?.workspace_id) {
    workspaceId = profile.workspace_id;
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("onboarding_step, is_active")
      .eq("id", profile.workspace_id)
      .single();

    if (workspace?.is_active) {
      redirect("/dashboard");
    }

    currentStep = workspace?.onboarding_step ?? 1;
  }

  return (
    <div className="py-8">
      <OnboardingWizard
        initialStep={currentStep}
        workspaceId={workspaceId}
      />
    </div>
  );
}
