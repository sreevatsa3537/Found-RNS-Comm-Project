import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  Edit3,
  KeyRound,
  LogIn,
  RotateCcw,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFound } from "@/context/FoundContext";
import type { ItemReport } from "@/types/found";

export default function DashboardPage() {
  const {
    currentUser,
    items,
    claims,
    notifications,
    registerOrSignIn,
    updateReport,
    withdrawReport,
    markAllNotificationsRead,
    resetDemoData,
  } = useFound();

  const [signInOpen, setSignInOpen] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [usnInput, setUsnInput] = useState("");

  const [editingItem, setEditingItem] = useState<ItemReport | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPrivate, setEditPrivate] = useState("");

  const myReports = items.filter((i) => i.reporterId === currentUser.id);
  const myClaims = claims.filter((c) => c.claimantId === currentUser.id);
  const myNotifs = notifications.filter((n) => n.userId === currentUser.id);
  const recoveryHistory = items.filter(
    (i) =>
      i.status === "Returned" &&
      (i.reporterId === currentUser.id ||
        myClaims.some((c) => c.itemId === i.id))
  );

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !emailInput.trim()) return;
    registerOrSignIn(nameInput, emailInput, usnInput);
    setSignInOpen(false);
    setNameInput("");
    setEmailInput("");
    setUsnInput("");
  };

  const openEditModal = (item: ItemReport) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditDesc(item.description);
    setEditPrivate(item.privateDetails);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    updateReport(editingItem.id, {
      title: editTitle,
      description: editDesc,
      privateDetails: editPrivate,
    });
    setEditingItem(null);
  };

  return (
    <div className="min-h-screen forest-ledger-bg py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Profile Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:mb-8 sm:flex-row sm:items-center sm:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{currentUser.role.toUpperCase()}</Badge>
              {currentUser.verifiedEmail && (
                <Badge variant="sage">RNSIT Email Verified</Badge>
              )}
            </div>
            <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-4xl">
              {currentUser.name}
            </h1>
            <p className="truncate font-mono-code text-xs text-[#9AA896]">
              {currentUser.email} · {currentUser.usnOrDept}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="outline"
              size="sm"
              className="h-10 flex-1 sm:h-9 sm:flex-none"
              onClick={() => setSignInOpen(true)}
            >
              <LogIn className="size-3.5" />
              Register / Sign In
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-10 flex-1 sm:h-9 sm:flex-none"
              onClick={resetDemoData}
            >
              <RotateCcw className="size-3.5" />
              Reset Demo
            </Button>
          </div>
        </div>

        {/* Notifications Strip */}
        {myNotifs.length > 0 && (
          <div className="mb-6 rounded-2xl border border-[#E78368]/30 bg-[#0E1D18]/85 p-4 sm:mb-8 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-mono-code text-xs uppercase tracking-wider text-[#E78368]">
                <Bell className="size-3.5 shrink-0" />
                Notifications ({myNotifs.filter((n) => !n.read).length} unread)
              </p>
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="min-h-[32px] text-xs text-[#B4BFB0] underline hover:text-[#F3EDE0] cursor-pointer"
              >
                Mark all read
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {myNotifs.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 rounded-lg px-3.5 py-2.5 text-xs ${
                    n.read
                      ? "bg-[#142620]/60 text-[#9AA896]"
                      : "border border-[#E78368]/25 bg-[#1A3028] text-[#F3EDE0]"
                  }`}
                >
                  <span className="leading-relaxed">{n.message}</span>
                  {n.link && (
                    <Link
                      to={n.link}
                      className="shrink-0 font-mono-code text-[11px] text-[#E78368] hover:underline"
                    >
                      View
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <Tabs defaultValue="claims">
          <TabsList>
            <TabsTrigger value="claims">
              My Claims ({myClaims.length})
            </TabsTrigger>
            <TabsTrigger value="reports">
              My Reports ({myReports.length})
            </TabsTrigger>
            <TabsTrigger value="history">
              Recovery History ({recoveryHistory.length})
            </TabsTrigger>
          </TabsList>

          {/* Claims Tab */}
          <TabsContent value="claims">
            {myClaims.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-8 text-center sm:p-10">
                <p className="font-editorial text-2xl">No claims submitted yet.</p>
                <p className="mt-2 text-sm text-[#B4BFB0]">
                  Browse campus listings to claim a found item with private
                  ownership evidence.
                </p>
                <Link to="/explore" className="mt-4 inline-block">
                  <Button size="sm">Explore Found Items</Button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {myClaims.map((claim) => {
                  const targetItem = items.find((i) => i.id === claim.itemId);
                  return (
                    <div
                      key={claim.id}
                      className="rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to={`/item/${claim.itemId}`}
                          className="font-mono-code text-xs text-[#E78368] hover:underline"
                        >
                          {claim.id} → {claim.itemId}
                        </Link>
                        <Badge
                          variant={
                            claim.status === "Approved for Handover"
                              ? "default"
                              : claim.status === "Rejected"
                              ? "destructive"
                              : "sage"
                          }
                        >
                          {claim.status}
                        </Badge>
                      </div>

                      <Link to={`/item/${claim.itemId}`}>
                        <h3 className="mt-3 font-editorial text-2xl text-[#F3EDE0] hover:text-[#E78368]">
                          {targetItem?.title ?? claim.itemId}
                        </h3>
                      </Link>

                      <p className="mt-2 text-xs leading-relaxed text-[#B4BFB0]">
                        <strong>Your Sealed Evidence:</strong>{" "}
                        {claim.privateEvidence}
                      </p>

                      {claim.reviewNote && (
                        <p className="mt-2 text-xs text-[#D9D1C0]">
                          <strong>Custodian Note:</strong> {claim.reviewNote}
                        </p>
                      )}

                      {claim.status === "Approved for Handover" &&
                        claim.handoverPin && (
                          <div className="mt-4 rounded-xl border border-[#E78368]/40 bg-[#0E1D18] p-4">
                            <p className="flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-wider text-[#E78368]">
                              <KeyRound className="size-3.5 shrink-0" />
                              Handover PIN for Physical Collection
                            </p>
                            <p className="mt-1 font-mono-code text-2xl font-bold tracking-[0.25em] text-[#F3EDE0]">
                              {claim.handoverPin}
                            </p>
                            <p className="mt-1 text-[11px] leading-relaxed text-[#9AA896]">
                              Desk: {claim.handoverDesk}. Present this PIN in
                              person. Item status becomes Returned only after
                              collection is confirmed.
                            </p>
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* My Reports Tab */}
          <TabsContent value="reports">
            {myReports.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-8 text-center sm:p-10">
                <p className="font-editorial text-2xl">
                  You haven&apos;t filed any reports yet.
                </p>
                <Link to="/report" className="mt-4 inline-block">
                  <Button size="sm">Report Lost or Found Item</Button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {myReports.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/item/${item.id}`}
                        className="font-mono-code text-xs text-[#E78368] hover:underline"
                      >
                        {item.id} · {item.type.toUpperCase()}
                      </Link>
                      <Badge variant="outline">{item.status}</Badge>
                    </div>
                    <Link to={`/item/${item.id}`}>
                      <h3 className="mt-2 font-editorial text-2xl text-[#F3EDE0] hover:text-[#E78368]">
                        {item.title}
                      </h3>
                    </Link>
                    <p className="mt-1 text-xs text-[#B4BFB0]">
                      {item.location} · {item.date}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#9AA896]">
                      <strong>Sealed Proof:</strong> {item.privateDetails}
                    </p>

                    {item.status !== "Returned" &&
                      item.status !== "Closed/Withdrawn" && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-10 flex-1 sm:h-8 sm:flex-none"
                            onClick={() => openEditModal(item)}
                          >
                            <Edit3 className="size-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-10 flex-1 sm:h-8 sm:flex-none"
                            onClick={() => withdrawReport(item.id)}
                          >
                            <Trash2 className="size-3.5" />
                            Close / Withdraw
                          </Button>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Recovery History Tab */}
          <TabsContent value="history">
            {recoveryHistory.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-8 text-center text-sm text-[#B4BFB0] sm:p-10">
                No physically confirmed returns on this account yet.
              </div>
            ) : (
              <div className="space-y-4">
                {recoveryHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#9AA896]/25 bg-[#1A3028]/90 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="flex items-center gap-1.5 font-mono-code text-xs text-[#9AA896]">
                        <CheckCircle2 className="size-4 shrink-0 text-[#E78368]" />
                        <Link
                          to={`/item/${item.id}`}
                          className="hover:text-[#F3EDE0] hover:underline"
                        >
                          {item.id}
                        </Link>{" "}
                        · Officially Returned
                      </p>
                      <Link to={`/item/${item.id}`}>
                        <h3 className="mt-1 font-editorial text-2xl text-[#F3EDE0] hover:text-[#E78368]">
                          {item.title}
                        </h3>
                      </Link>
                    </div>
                    <div className="text-xs text-[#B4BFB0] sm:text-right">
                      <p>
                        Approved by: {item.handoverRecord?.approvedBy ?? "Custodian"}
                      </p>
                      <p>
                        Collection confirmed by:{" "}
                        {item.handoverRecord?.returnedConfirmedBy ?? "Custodian"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Institutional Sign-In / Registration Dialog */}
      <Dialog open={signInOpen} onOpenChange={setSignInOpen}>
        <DialogContent onClose={() => setSignInOpen(false)}>
          <DialogHeader>
            <DialogTitle>RNSIT Account Access</DialogTitle>
          </DialogHeader>
          <p className="mb-4 text-xs leading-relaxed text-[#B4BFB0]">
            Use your institutional <code className="text-[#E78368]">@rnsit.ac.in</code>{" "}
            email for verified status. Per campus security policy, new accounts
            default to Student access—Custodian and Admin roles are assigned
            exclusively by Campus Administrators.
          </p>
          <form onSubmit={handleSignIn} className="space-y-4">
            <Input
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Full Name"
            />
            <Input
              required
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="name@rnsit.ac.in"
            />
            <Input
              value={usnInput}
              onChange={(e) => setUsnInput(e.target.value)}
              placeholder="USN or Department (e.g., 1RN24CS042)"
            />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setSignInOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="w-full sm:w-auto">
                Continue
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Report Dialog */}
      <Dialog
        open={!!editingItem}
        onOpenChange={(open) => !open && setEditingItem(null)}
      >
        <DialogContent onClose={() => setEditingItem(null)}>
          <DialogHeader>
            <DialogTitle>Edit Report {editingItem?.id}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="mb-1 block font-mono-code text-xs uppercase text-[#9AA896]">
                Title
              </label>
              <Input
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono-code text-xs uppercase text-[#9AA896]">
                Public Description
              </label>
              <Textarea
                required
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono-code text-xs uppercase text-[#E78368]">
                Sealed Private Proof
              </label>
              <Textarea
                required
                value={editPrivate}
                onChange={(e) => setEditPrivate(e.target.value)}
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setEditingItem(null)}
              >
                Cancel
              </Button>
              <Button type="submit" className="w-full sm:w-auto">
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
