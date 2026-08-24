"use client";

import { useEffect, useState } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Drawer from "@/components/admin/Drawer";
import CountdownBadge from "@/components/club/CountdownBadge";
import { Avatar } from "@/components/club/MemberAvatarStack";
import EmptyState from "@/components/common/EmptyState";
import Skeleton from "@/components/common/Skeleton";

function fmtDate(d) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function RoomMessagesDrawer({ room, onClose }) {
  const [messages, setMessages] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.get(`/api/admin/club/rooms/${room._id}/messages?limit=100`).then((res) => {
      if (!cancelled) setMessages(res.data);
    });
    return () => {
      cancelled = true;
    };
  }, [room._id]);

  return (
    <Drawer title="Chat Transcript" onClose={onClose}>
      {messages === null ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-10 w-1/2 ml-auto" />
        </div>
      ) : messages.length === 0 ? (
        <EmptyState title="No messages yet" />
      ) : (
        <div className="space-y-2.5">
          {messages.map((m) => (
            <div key={m._id} className="rounded-xl border border-white/10 bg-zinc-900/50 px-3.5 py-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[#d4b38a] text-xs font-sans">{m.sender?.name}</span>
                <span className="text-zinc-600 text-[10px]">{fmtDate(m.createdAt)}</span>
              </div>
              {m.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.imageUrl} alt="" className="rounded-lg max-h-40 mb-1" />
              )}
              {m.content && <p className="text-zinc-300 text-sm">{m.content}</p>}
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
}

function MembersTab() {
  const table = useAdminList("/api/admin/club", { limit: 20 });
  const { showToast } = useToast();
  const [revoking, setRevoking] = useState(null);

  const handleRevoke = async () => {
    try {
      await api.delete(`/api/admin/club/${revoking._id}`);
      table.refresh();
      showToast({ title: "Club access revoked", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't revoke access", description: err.message, tone: "error" });
    }
  };

  const columns = [
    {
      key: "user",
      label: "Member",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar user={row.user} size={8} showPresence />
          <div>
            <p className="text-white text-sm">{row.user?.name}</p>
            <p className="text-zinc-500 text-xs">{row.user?.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "source",
      label: "Source",
      render: (row) => <Badge tone={row.source === "demo" ? "warning" : "success"}>{row.source}</Badge>,
      mobile: true,
    },
    {
      key: "expiresAt",
      label: "Time Left",
      render: (row) => <CountdownBadge targetDate={row.expiresAt} urgentThresholdMs={5 * 60_000} />,
      mobile: true,
    },
    {
      key: "actions",
      label: "",
      render: (row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setRevoking(row);
          }}
          className="text-xs text-zinc-500 hover:text-red-400 transition-colors"
        >
          Revoke
        </button>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={table.items}
        isLoading={table.isLoading}
        error={table.error}
        onRetry={table.refresh}
        emptyTitle="No one is in the Club right now"
        renderMobileTitle={(row) => row.user?.name}
        renderMobileSubtitle={(row) => row.source}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
      {revoking && (
        <ConfirmDialog
          title={`Revoke ${revoking.user?.name}'s Club access?`}
          description="They will be immediately removed from the Club room and any open private chat."
          confirmLabel="Revoke Access"
          onConfirm={handleRevoke}
          onClose={() => setRevoking(null)}
        />
      )}
    </>
  );
}

function RoomsTab() {
  const table = useAdminList("/api/admin/club/rooms", { limit: 20 });
  const { showToast } = useToast();
  const [deleting, setDeleting] = useState(null);
  const [viewing, setViewing] = useState(null);

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/club/rooms/${deleting._id}`);
      table.refresh();
      showToast({ title: "Room deleted", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't delete room", description: err.message, tone: "error" });
    }
  };

  const columns = [
    {
      key: "members",
      label: "Members",
      render: (row) => (
        <div className="flex items-center -space-x-2">
          {row.members.map((m) => <Avatar key={m._id} user={m} size={7} />)}
        </div>
      ),
    },
    { key: "club", label: "Club", render: (row) => row.club?.name || "—", mobile: true },
    { key: "expiresAt", label: "Remaining Time", render: (row) => <CountdownBadge targetDate={row.expiresAt} urgentThresholdMs={5 * 60_000} />, mobile: true },
    { key: "status", label: "Status", render: (row) => <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "active" : "closed"}</Badge>, mobile: true },
    {
      key: "actions",
      label: "",
      render: (row) => (
        <div className="flex items-center gap-3">
          <button onClick={(e) => { e.stopPropagation(); setViewing(row); }} className="text-xs text-zinc-400 hover:text-[#d4b38a] transition-colors">View Chat</button>
          <button onClick={(e) => { e.stopPropagation(); setDeleting(row); }} className="text-xs text-zinc-500 hover:text-red-400 transition-colors">Delete</button>
        </div>
      ),
    },
  ];

  return (
    <>
      <SearchFilterBar
        showSearch={false}
        filterGroups={[
          {
            key: "active",
            value: table.filters.active || "",
            onChange: (v) => table.setFilter("active", v),
            options: [
              { value: "", label: "All Rooms" },
              { value: "true", label: "Active Only" },
            ],
          },
        ]}
      />
      <DataTable
        columns={columns}
        rows={table.items}
        isLoading={table.isLoading}
        error={table.error}
        onRetry={table.refresh}
        emptyTitle="No chat rooms found"
        renderMobileTitle={(row) => row.club?.name || "Chat Room"}
        renderMobileMeta={(row) => <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "active" : "closed"}</Badge>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
      {viewing && <RoomMessagesDrawer room={viewing} onClose={() => setViewing(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete this chat room?"
          description="All messages will be permanently deleted."
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

export default function AdminClubPage() {
  const [tab, setTab] = useState("members");

  return (
    <div>
      <PageHeader title="Club Management" subtitle="Active members, private chat rooms, and moderation" />
      <div className="px-4 lg:px-8 mb-4">
        <div className="inline-flex rounded-full bg-zinc-900/60 border border-white/10 p-1">
          {["members", "rooms"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-full text-xs font-sans uppercase tracking-wider transition-colors ${tab === t ? "bg-[#d4b38a] text-[#0c0c0c]" : "text-zinc-400"}`}
            >
              {t === "members" ? "Active Members" : "Chat Rooms"}
            </button>
          ))}
        </div>
      </div>
      {tab === "members" ? <MembersTab /> : <RoomsTab />}
    </div>
  );
}
