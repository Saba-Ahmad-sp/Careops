"use client";

import { useState, useEffect } from "react";
import { getWorkspace, updateWorkspace } from "@/actions/settings";
import { getFormTemplatesForWorkspace } from "@/actions/forms";
import type { Workspace } from "@/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Settings,
  Save,
  Loader2,
  Copy,
  ExternalLink,
  Link2,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

const TIMEZONES = [
  { group: "Americas", items: [
    { value: "America/New_York", label: "Eastern Time (New York)" },
    { value: "America/Chicago", label: "Central Time (Chicago)" },
    { value: "America/Denver", label: "Mountain Time (Denver)" },
    { value: "America/Los_Angeles", label: "Pacific Time (Los Angeles)" },
    { value: "America/Anchorage", label: "Alaska" },
    { value: "Pacific/Honolulu", label: "Hawaii" },
    { value: "America/Toronto", label: "Toronto" },
    { value: "America/Vancouver", label: "Vancouver" },
    { value: "America/Sao_Paulo", label: "São Paulo" },
    { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires" },
    { value: "America/Mexico_City", label: "Mexico City" },
    { value: "America/Bogota", label: "Bogota" },
  ]},
  { group: "Europe", items: [
    { value: "Europe/London", label: "London (GMT/BST)" },
    { value: "Europe/Paris", label: "Paris (CET)" },
    { value: "Europe/Berlin", label: "Berlin (CET)" },
    { value: "Europe/Madrid", label: "Madrid (CET)" },
    { value: "Europe/Rome", label: "Rome (CET)" },
    { value: "Europe/Amsterdam", label: "Amsterdam (CET)" },
    { value: "Europe/Zurich", label: "Zurich (CET)" },
    { value: "Europe/Moscow", label: "Moscow" },
    { value: "Europe/Istanbul", label: "Istanbul" },
    { value: "Europe/Athens", label: "Athens (EET)" },
  ]},
  { group: "Asia", items: [
    { value: "Asia/Dubai", label: "Dubai (GST)" },
    { value: "Asia/Riyadh", label: "Riyadh (AST)" },
    { value: "Asia/Karachi", label: "Karachi (PKT)" },
    { value: "Asia/Kolkata", label: "India (IST) — Kolkata" },
    { value: "Asia/Calcutta", label: "India (IST) — Calcutta" },
    { value: "Asia/Colombo", label: "Colombo (IST)" },
    { value: "Asia/Dhaka", label: "Dhaka (BST)" },
    { value: "Asia/Bangkok", label: "Bangkok (ICT)" },
    { value: "Asia/Singapore", label: "Singapore (SGT)" },
    { value: "Asia/Hong_Kong", label: "Hong Kong (HKT)" },
    { value: "Asia/Shanghai", label: "China (CST)" },
    { value: "Asia/Tokyo", label: "Tokyo (JST)" },
    { value: "Asia/Seoul", label: "Seoul (KST)" },
    { value: "Asia/Jakarta", label: "Jakarta (WIB)" },
  ]},
  { group: "Oceania", items: [
    { value: "Australia/Sydney", label: "Sydney (AEST)" },
    { value: "Australia/Melbourne", label: "Melbourne (AEST)" },
    { value: "Australia/Perth", label: "Perth (AWST)" },
    { value: "Australia/Brisbane", label: "Brisbane (AEST)" },
    { value: "Pacific/Auckland", label: "Auckland (NZST)" },
    { value: "Pacific/Fiji", label: "Fiji" },
  ]},
  { group: "Africa", items: [
    { value: "Africa/Cairo", label: "Cairo (EET)" },
    { value: "Africa/Lagos", label: "Lagos (WAT)" },
    { value: "Africa/Johannesburg", label: "Johannesburg (SAST)" },
    { value: "Africa/Nairobi", label: "Nairobi (EAT)" },
    { value: "Africa/Casablanca", label: "Casablanca (WET)" },
  ]},
];

// Flatten for lookup
const ALL_TZ_VALUES = TIMEZONES.flatMap((g) => g.items.map((i) => i.value));

export default function SettingsPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formTemplates, setFormTemplates] = useState<
    { id: string; name: string; type: string }[]
  >([]);

  // Form state
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [timezone, setTimezone] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  useEffect(() => {
    async function load() {
      const result = await getWorkspace();
      if ("workspace" in result && result.workspace) {
        const ws = result.workspace as Workspace;
        setWorkspace(ws);
        setName(ws.name);
        setAddress(ws.address ?? "");
        setTimezone(ws.timezone);
        setContactEmail(ws.contact_email ?? "");
      }

      const templatesResult = await getFormTemplatesForWorkspace();
      if ("templates" in templatesResult && templatesResult.templates) {
        setFormTemplates(templatesResult.templates);
      }

      setLoading(false);
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    const result = await updateWorkspace({
      name,
      address,
      timezone,
      contact_email: contactEmail,
    });

    if ("error" in result && result.error) {
      toast.error(result.error);
    } else {
      toast.success("Settings saved");
    }
    setSaving(false);
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  }

  const appUrl = typeof window !== "undefined" ? window.location.origin : "";
  const bookingUrl = workspace ? `${appUrl}/book/${workspace.slug}` : "";
  const contactUrl = workspace ? `${appUrl}/contact/${workspace.slug}` : "";

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="space-y-4 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="flex h-64 items-center justify-center">
            <div className="text-center">
              <Settings className="mx-auto size-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">
                Complete onboarding first to configure your workspace settings.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if current timezone is in the list, if not we keep the input approach
  const tzInList = ALL_TZ_VALUES.includes(timezone);

  return (
    <div className="space-y-6">
      {/* Business Info */}
      <Card>
        <CardHeader>
          <CardTitle>Business Information</CardTitle>
          <CardDescription>
            Update your business details and contact information
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ws-name">Business Name</Label>
            <Input
              id="ws-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ws-address">Address</Label>
            <Input
              id="ws-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Timezone</Label>
              <Select value={tzInList ? timezone : undefined} onValueChange={setTimezone}>
                <SelectTrigger>
                  <SelectValue placeholder={timezone || "Select timezone"} />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {TIMEZONES.map((group) => (
                    <div key={group.group}>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                        {group.group}
                      </div>
                      {group.items.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value}>
                          {tz.label}
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ws-email">Contact Email</Label>
              <Input
                id="ws-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>
          </div>
          <Button className="bg-teal text-black hover:bg-teal-dark" onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Save className="mr-2 size-4" />
            )}
            Save Changes
          </Button>
        </CardContent>
      </Card>

      <Separator />

      {/* Shareable Links */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="size-5" />
            Shareable Links
          </CardTitle>
          <CardDescription>
            Share these links with your clients to let them book appointments,
            send messages, or fill out forms
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3 glass-card backdrop-blur-xl p-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Booking Page</Label>
                <Badge className="bg-green-500/20 text-green-400 border border-green-500/30 text-[10px]">
                  Active
                </Badge>
              </div>
              <Input value={bookingUrl} readOnly className="bg-white/[0.03] border-white/[0.08] font-mono text-xs" />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-white/[0.08]"
                  onClick={() => copyToClipboard(bookingUrl)}
                >
                  <Copy className="mr-1.5 size-3" />
                  Copy
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/[0.08]"
                  onClick={() => window.open(bookingUrl, "_blank")}
                >
                  <ExternalLink className="size-3" />
                </Button>
              </div>
            </div>
            <div className="space-y-3 glass-card backdrop-blur-xl p-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Contact Form</Label>
                <Badge className="bg-green-500/20 text-green-400 border border-green-500/30 text-[10px]">
                  Active
                </Badge>
              </div>
              <Input value={contactUrl} readOnly className="bg-white/[0.03] border-white/[0.08] font-mono text-xs" />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-white/[0.08]"
                  onClick={() => copyToClipboard(contactUrl)}
                >
                  <Copy className="mr-1.5 size-3" />
                  Copy
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/[0.08]"
                  onClick={() => window.open(contactUrl, "_blank")}
                >
                  <ExternalLink className="size-3" />
                </Button>
              </div>
            </div>
          </div>

          {/* Form Template Links */}
          {formTemplates.length > 0 && (
            <>
              <Separator />
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="size-4 text-teal" />
                  <p className="text-sm font-medium">Form Templates</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {formTemplates.map((tpl) => {
                    const formUrl = `${appUrl}/form/fill/${tpl.id}`;
                    return (
                      <div key={tpl.id} className="space-y-3 glass-card backdrop-blur-xl p-4">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">{tpl.name}</Label>
                          <Badge className="bg-purple-500/20 text-purple-400 border border-purple-500/30 text-[10px]">
                            {tpl.type.charAt(0).toUpperCase() + tpl.type.slice(1)}
                          </Badge>
                        </div>
                        <Input
                          value={formUrl}
                          readOnly
                          className="bg-white/[0.03] border-white/[0.08] font-mono text-xs"
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 border-white/[0.08]"
                            onClick={() => copyToClipboard(formUrl)}
                          >
                            <Copy className="mr-1.5 size-3" />
                            Copy
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-white/[0.08]"
                            onClick={() => window.open(formUrl, "_blank")}
                          >
                            <ExternalLink className="size-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
            <p className="text-xs text-muted-foreground">
              Your workspace URL slug: <strong className="text-teal">{workspace.slug}</strong>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
