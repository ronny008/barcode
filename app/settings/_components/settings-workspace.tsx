"use client";

import React, { useState } from "react";
import { Menu, X, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NavSection,
  QuickPrintSidebar,
} from "@/app/quick-print/_components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Designer" | "Printer Operator";
}

const INITIAL_TEAM: TeamMember[] = [];

export function SettingsWorkspace() {
  const [activeNav, setActiveNav] = useState<NavSection>("settings");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [gstin, setGstin] = useState("");
  const [fssaiNo, setFssaiNo] = useState("");

  const [team, setTeam] = useState<TeamMember[]>(INITIAL_TEAM);
  const [apiKey, setApiKey] = useState("Not generated");
  const [toast, setToast] = useState<string | null>(null);

  // Invite Member modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<TeamMember["role"]>("Printer Operator");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleSaveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    showToast("Organization profile saved");
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    setTeam((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        role: inviteRole,
      },
    ]);
    setInviteOpen(false);
    setInviteName("");
    setInviteEmail("");
    showToast(`Invited ${inviteName.trim()} (${inviteRole})`);
  };

  const handleRotateKey = () => {
    const suffix = Math.random().toString(16).slice(2, 6);
    setApiKey(`lc_live_98a4f2...${suffix}`);
    showToast("Rotated production API key");
  };

  return (
    <div className="flex min-h-screen w-full bg-[#F4F6F9] text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <QuickPrintSidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          queueCount={2}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">
            <QuickPrintSidebar
              activeNav={activeNav}
              onSelectNav={(nav) => {
                setActiveNav(nav);
                setMobileMenuOpen(false);
              }}
              queueCount={2}
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 rounded-[6px] p-1 text-slate-500 hover:bg-slate-200"
              aria-label="Close sidebar"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 lg:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex size-8 items-center justify-center rounded-[8px] border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </button>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="text-[18px] font-bold tracking-tight text-slate-950">
                Settings
              </h1>
              <span className="text-[13px] text-slate-500">
                Organization profile, team roles, subscription billing, and API
                keys
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <ThemeToggle />
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-[12px] font-medium text-slate-700 sm:inline-flex">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span>Zebra ZD421 ZPL • 300 DPI</span>
            </div>

            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3.5">
              <div className="flex size-8 items-center justify-center rounded-full bg-[#0F294A] text-[11.5px] font-bold text-white">
                AM
              </div>
              <div className="leading-tight">
                <div className="text-[12.5px] font-semibold text-slate-900">
                  Aarav Mehta
                </div>
                <div className="text-[11px] text-slate-500">
                  Printer Operator
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Status Toast */}
        {toast && (
          <div className="mx-5 mt-4 flex items-center justify-between rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800 lg:mx-7">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-emerald-700 hover:text-emerald-900"
              aria-label="Dismiss notification"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* Workspace Grid */}
        <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-5 p-5 lg:grid-cols-12 lg:p-7">
          {/* Left Column */}
          <div className="space-y-5 lg:col-span-7 xl:col-span-8">
            {/* Organization Profile */}
            <form
              onSubmit={handleSaveOrg}
              className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  Organization Profile
                </h2>
                <button
                  type="submit"
                  className="h-8.5 rounded-[8px] bg-[#0F294A] px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
                >
                  Save Changes
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="business-name"
                    className="block text-[11.5px] font-medium text-slate-500"
                  >
                    Business Name
                  </label>
                  <input
                    id="business-name"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Enter business name"
                    className="mt-1.5 h-9.5 w-full rounded-[8px] border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="industry-profile"
                    className="block text-[11.5px] font-medium text-slate-500"
                  >
                    Industry Profile
                  </label>
                  <input
                    id="industry-profile"
                    type="text"
                    value="Food & Bakery"
                    readOnly
                    className="mt-1.5 h-9.5 w-full rounded-[8px] border border-slate-200 bg-slate-50 px-3 text-[13px] font-medium text-slate-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="gstin"
                    className="block text-[11.5px] font-medium text-slate-500"
                  >
                    GSTIN
                  </label>
                  <input
                    id="gstin"
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    placeholder="Enter GSTIN"
                    className="mt-1.5 h-9.5 w-full rounded-[8px] border border-slate-200 bg-white px-3 font-mono text-[12.5px] text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="fssai-no"
                    className="block text-[11.5px] font-medium text-slate-500"
                  >
                    FSSAI Licence No.
                  </label>
                  <input
                    id="fssai-no"
                    type="text"
                    value={fssaiNo}
                    onChange={(e) => setFssaiNo(e.target.value)}
                    placeholder="Enter FSSAI licence number"
                    className="mt-1.5 h-9.5 w-full rounded-[8px] border border-slate-200 bg-white px-3 font-mono text-[12.5px] text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                  />
                </div>
              </div>
            </form>

            {/* Team & Roles */}
            <section className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  Team &amp; Roles
                </h2>
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="h-8 rounded-[8px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Invite Member
                </button>
              </div>

              <div className="mt-3 divide-y divide-slate-100">
                {team.length === 0 ? (
                  <div className="rounded-[8px] border border-dashed border-slate-200 py-6 text-center text-[13px] text-slate-500">
                    No team members added yet.
                  </div>
                ) : (
                  team.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-1"
                    >
                      <div>
                        <div className="text-[13.5px] font-semibold text-slate-900">
                          {member.name}
                        </div>
                        <div className="mt-0.5 text-[12px] text-slate-500">
                          {member.email}
                        </div>
                      </div>

                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          member.role === "Owner"
                            ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80"
                            : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
                        )}
                      >
                        {member.role}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right Column */}
          <div className="space-y-5 lg:col-span-5 xl:col-span-4">
            {/* Subscription & Usage */}
            <section className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  Subscription &amp; Usage
                </h2>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                  Professional
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-slate-600">
                    Confirmed Physical Prints
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    0 / 50,000
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0F294A]"
                    style={{ width: "0%" }}
                  />
                </div>
                <p className="mt-3 text-[11.5px] text-slate-500">
                  Billed via Razorpay (GST Invoice) • Renews 01 Jan 2027
                </p>
              </div>
            </section>

            {/* Developer API & Webhooks */}
            <section className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  Developer API &amp; Webhooks
                </h2>
                <button
                  type="button"
                  onClick={handleRotateKey}
                  className="text-[12px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                >
                  Rotate Key
                </button>
              </div>

              <div className="mt-3.5 rounded-[8px] border border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">
                  Production API Key
                </div>
                <div className="mt-1 font-mono text-[12.5px] font-medium text-slate-800">
                  {apiKey}
                </div>
              </div>

              <div className="mt-3.5 space-y-1 font-mono text-[11.5px] text-slate-600">
                <div>POST /api/v1/labels/generate</div>
                <div>POST /api/v1/print-jobs</div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* Invite Member Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">
                Invite Team Member
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="priya@boulangerie.in"
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as TeamMember["role"])
                  }
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 text-[13px] focus:border-blue-500 focus:outline-none"
                >
                  <option value="Printer Operator">Printer Operator</option>
                  <option value="Designer">Designer</option>
                  <option value="Owner">Owner</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
                >
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
