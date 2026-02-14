"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSupabase } from "@/hooks/use-supabase";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { contactQueries } from "@/lib/queries/contacts";
import type { Contact } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Users, Search, Mail, Phone, Calendar, UserPlus } from "lucide-react";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function sourceBadge(source: Contact["source"]) {
  switch (source) {
    case "contact_form":
      return (
        <Badge className="bg-teal/20 text-teal border border-teal/30">
          Contact Form
        </Badge>
      );
    case "booking":
      return (
        <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30">
          Booking
        </Badge>
      );
    case "manual":
      return (
        <Badge className="bg-orange-500/20 text-orange-400 border border-orange-500/30">
          Manual
        </Badge>
      );
  }
}

export default function ContactsPage() {
  const supabase = useSupabase();
  const [search, setSearch] = useState("");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  const { data: contacts, isLoading } = useQuery(contactQueries.all(supabase));

  useRealtimeInvalidation("contacts", ["contacts"]);

  const allContacts = (contacts ?? []) as Contact[];

  const filtered = useMemo(() => {
    if (!contacts) return [];
    if (!search.trim()) return contacts;
    const q = search.toLowerCase();
    return contacts.filter(
      (c: Contact) =>
        c.name.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const now = new Date();
  const thisMonth = allContacts.filter((c) => {
    const d = new Date(c.created_at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search contacts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Stat cards */}
      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-teal" />
              <p className="text-sm text-gray-400">Total Contacts</p>
            </div>
            <p className="text-3xl font-bold text-white">{allContacts.length}</p>
            <p className="text-xs text-gray-500">All time</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <UserPlus className="size-4 text-teal" />
              <p className="text-sm text-gray-400">New This Month</p>
            </div>
            <p className="text-3xl font-bold text-white">{thisMonth}</p>
            <p className="text-xs text-teal">Current month</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <Mail className="size-4 text-blue-400" />
              <p className="text-sm text-gray-400">With Email</p>
            </div>
            <p className="text-3xl font-bold text-white">
              {allContacts.filter((c) => c.email).length}
            </p>
            <p className="text-xs text-gray-500">Reachable contacts</p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <Card>
          <CardContent className="p-0">
            <div className="space-y-4 p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!isLoading && filtered.length === 0 && (
        <Card>
          <CardContent className="flex h-64 items-center justify-center">
            <div className="text-center">
              <Users className="mx-auto size-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">
                {search.trim()
                  ? "No contacts match your search."
                  : "No contacts yet. Add your first client or lead to get started."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {!isLoading && filtered.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((contact: Contact) => (
                  <TableRow key={contact.id}>
                    <TableCell>
                      <button
                        type="button"
                        className="font-medium text-foreground hover:underline focus:outline-none"
                        onClick={() => setSelectedContact(contact)}
                      >
                        {contact.name}
                      </button>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {contact.email ?? "\u2014"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {contact.phone ?? "\u2014"}
                    </TableCell>
                    <TableCell>{sourceBadge(contact.source)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(contact.created_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Contact detail sheet */}
      <Sheet
        open={!!selectedContact}
        onOpenChange={(open) => {
          if (!open) setSelectedContact(null);
        }}
      >
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{selectedContact?.name}</SheetTitle>
            <SheetDescription>Contact details</SheetDescription>
          </SheetHeader>
          {selectedContact && (
            <div className="space-y-6 px-4">
              <Separator />
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="text-sm">
                      {selectedContact.email ?? "Not provided"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="text-sm">
                      {selectedContact.phone ?? "Not provided"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Source</p>
                    <div className="mt-0.5">
                      {sourceBadge(selectedContact.source)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Added</p>
                    <p className="text-sm">
                      {formatDate(selectedContact.created_at)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
