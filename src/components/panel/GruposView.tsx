import React, { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import {
  ArrowLeft,
  ChevronRight,
  Flag,
  MessageSquare,
  Send,
  Users,
} from "lucide-react";
import { authToken, currentUser } from "@/stores/authStore";
import Api from "@/services";
import { track } from "@/lib/amplitude";

// ── Types ─────────────────────────────────────────────────────────────────────

type Group = {
  group_id: number;
  subject_id: number;
  subject_name: string;
  member_count: number;
};

type Message = {
  id: number;
  body: string;
  created_at: string;
  user_id: number;
  display_name: string;
};

// ── Constants ─────────────────────────────────────────────────────────────────

const REPORT_REASONS = [
  { key: "spam", label: "🚫 Spam" },
  { key: "offensive", label: "⚠️ Contenido ofensivo" },
  { key: "false_info", label: "❌ Información incorrecta" },
  { key: "copyright", label: "©️ Violación de derechos de autor" },
  { key: "other", label: "📝 Otro motivo" },
] as const;

const POLL_MS = 5000;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatHHmm(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function GruposView() {
  const $user = useStore(currentUser);
  const $token = useStore(authToken);

  // Group list
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);

  // Selected group + chat
  const [selected, setSelected] = useState<Group | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [notMember, setNotMember] = useState(false);

  // Input
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);

  // Mobile: show list or chat
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  // Report flow
  const [reportMsg, setReportMsg] = useState<Message | null>(null);
  const [reportStep, setReportStep] = useState<"menu" | "reasons" | null>(null);

  // Refs
  const lastIdRef = useRef<number | null>(null);
  const seenIdsRef = useRef(new Set<number>());
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedRef = useRef<Group | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef(false);

  // Keep selectedRef in sync for use inside timers
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // ── Load groups ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (!$token) return;
    Api.get<Group[]>("/study-groups/my-groups")
      .then(setGroups)
      .catch(() => {})
      .finally(() => setGroupsLoading(false));
  }, [$token]);

  // ── ?subject= URL param ───────────────────────────────────────────────────

  useEffect(() => {
    if (!groups.length) return;
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("subject");
    if (!sid) return;
    const match = groups.find((g) => g.subject_id === Number(sid));
    if (match) openGroup(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups]);

  // ── Scroll ────────────────────────────────────────────────────────────────

  function scrollToBottom(force = false) {
    if (force || !userScrolledUpRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function onScroll() {
    const el = scrollBoxRef.current;
    if (!el) return;
    userScrolledUpRef.current = el.scrollHeight - el.scrollTop - el.clientHeight > 80;
  }

  // ── Polling ───────────────────────────────────────────────────────────────

  function clearPoll() {
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }

  const schedulePoll = useCallback(
    (groupId: number) => {
      clearPoll();
      pollTimerRef.current = setTimeout(async () => {
        // Abort if tab hidden or group switched
        if (document.hidden || selectedRef.current?.group_id !== groupId) return;

        try {
          const afterId = lastIdRef.current;
          const url = afterId
            ? `/study-groups/${groupId}/messages?after_id=${afterId}`
            : `/study-groups/${groupId}/messages`;

          const incoming = await Api.get<Message[]>(url);
          const fresh = incoming.filter((m) => !seenIdsRef.current.has(m.id));

          if (fresh.length) {
            fresh.forEach((m) => seenIdsRef.current.add(m.id));
            lastIdRef.current = Math.max(...fresh.map((m) => m.id));
            setMessages((prev) => [...prev, ...fresh]);
            scrollToBottom();
          }
        } catch {}

        // Reschedule only if still on same group
        if (selectedRef.current?.group_id === groupId) {
          schedulePoll(groupId);
        }
      }, POLL_MS);
    },
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Pause on tab hide, resume on show
  useEffect(() => {
    function onVisibility() {
      const gid = selectedRef.current?.group_id;
      if (!gid) return;
      if (document.hidden) {
        clearPoll();
      } else {
        schedulePoll(gid);
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [schedulePoll]);

  // Cleanup on unmount
  useEffect(() => () => clearPoll(), []);

  // ── Open group ────────────────────────────────────────────────────────────

  async function openGroup(group: Group) {
    clearPoll();
    setSelected(group);
    setMessages([]);
    setNotMember(false);
    setInputValue("");
    lastIdRef.current = null;
    seenIdsRef.current = new Set();
    userScrolledUpRef.current = false;
    setChatLoading(true);
    setMobileView("chat");

    try {
      const msgs = await Api.get<Message[]>(
        `/study-groups/${group.group_id}/messages`
      );
      msgs.forEach((m) => seenIdsRef.current.add(m.id));
      if (msgs.length) lastIdRef.current = Math.max(...msgs.map((m) => m.id));
      setMessages(msgs);
      setTimeout(() => scrollToBottom(true), 50);
    } catch {}

    setChatLoading(false);
    schedulePoll(group.group_id);
    track('Grupo abierto', { subject_id: group.subject_id, subject_name: group.subject_name });
  }

  // ── Send ──────────────────────────────────────────────────────────────────

  async function sendMessage() {
    const body = inputValue.trim();
    if (!body || !selected || sending) return;
    setSending(true);
    try {
      const msg = await Api.post<Message>(
        `/study-groups/${selected.group_id}/messages`,
        { body }
      );
      if (!seenIdsRef.current.has(msg.id)) {
        seenIdsRef.current.add(msg.id);
        lastIdRef.current = Math.max(lastIdRef.current ?? 0, msg.id);
        setMessages((prev) => [...prev, msg]);
        scrollToBottom(true);
      }
      track('Mensaje enviado', { subject_id: selected.subject_id, group_id: selected.group_id });
      setInputValue("");
    } catch (err: any) {
      if (err?.response?.status === 403) setNotMember(true);
    } finally {
      setSending(false);
    }
  }

  // ── Report ────────────────────────────────────────────────────────────────

  async function submitReport(message: Message, reason: string) {
    setReportStep(null);
    setReportMsg(null);
    try {
      await Api.post(
        `/study-groups/${selected!.group_id}/messages/${message.id}/report`,
        { reason }
      );
    } catch {}
  }

  // ── Empty state ───────────────────────────────────────────────────────────

  if (!groupsLoading && groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-4">
        <Users className="w-12 h-12 text-neutral-300 mb-4" />
        <h2 className="text-lg font-semibold text-neutral-800 mb-2">
          No tenés grupos de estudio
        </h2>
        <p className="text-sm text-neutral-500 mb-6 max-w-xs">
          Cada materia que marcás como cursando tiene su propio chat grupal
          con tus compañeros.
        </p>
        <a
          href="/panel/materias"
          className="bg-[#EB5E29] hover:bg-orange-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
        >
          Ir a Mis materias
        </a>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Report modal ─────────────────────────────────────────────────── */}
      {reportMsg && reportStep && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center"
          onClick={() => {
            setReportStep(null);
            setReportMsg(null);
          }}
        >
          <div
            className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {reportStep === "menu" ? (
              <>
                <p className="text-xs text-neutral-400 mb-0.5 truncate">
                  {reportMsg.display_name}
                </p>
                <p className="text-sm text-neutral-700 mb-4 line-clamp-2">
                  {reportMsg.body}
                </p>
                <button
                  onClick={() => setReportStep("reasons")}
                  className="w-full text-left text-sm font-medium text-red-500 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
                >
                  🚩 Reportar mensaje
                </button>
                <button
                  onClick={() => {
                    setReportStep(null);
                    setReportMsg(null);
                  }}
                  className="mt-2 w-full text-center text-sm text-neutral-400 hover:text-neutral-600 py-1"
                >
                  Cancelar
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-neutral-900 mb-3">
                  ¿Por qué querés reportar?
                </p>
                <div className="flex flex-col gap-1">
                  {REPORT_REASONS.map(({ key, label }) => (
                    <button
                      key={key}
                      onClick={() => submitReport(reportMsg, key)}
                      className="w-full text-left text-sm text-neutral-700 hover:bg-neutral-50 px-3 py-2 rounded-lg transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setReportStep(null);
                    setReportMsg(null);
                  }}
                  className="mt-2 w-full text-center text-sm text-neutral-400 hover:text-neutral-600 py-1"
                >
                  Cancelar
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Two-panel layout ─────────────────────────────────────────────── */}
      {/* Mobile: 100vh minus bottom nav (h-16 = 4rem). Desktop: full 100vh */}
      <div className="flex h-[calc(100vh-4rem)] lg:h-screen">

        {/* ── Left: group list ─────────────────────────────────────────── */}
        <aside
          className={[
            mobileView === "chat" ? "hidden" : "flex",
            "lg:flex w-full lg:w-[280px] lg:flex-shrink-0",
            "flex-col border-r border-neutral-200 bg-white overflow-y-auto",
          ].join(" ")}
        >
          <div className="px-4 py-3 border-b border-neutral-100 flex-shrink-0">
            <h1 className="text-base font-bold text-neutral-900">
              Grupos de estudio
            </h1>
          </div>

          {groupsLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-lg bg-neutral-100 animate-pulse"
                />
              ))}
            </div>
          ) : (
            groups.map((g) => {
              const active = selected?.group_id === g.group_id;
              return (
                <button
                  key={g.group_id}
                  onClick={() => openGroup(g)}
                  className={[
                    "w-full text-left px-4 py-3 flex items-center gap-3",
                    "transition-colors border-l-2",
                    active
                      ? "bg-orange-50 border-[#EB5E29]"
                      : "border-transparent hover:bg-neutral-50",
                  ].join(" ")}
                >
                  <span className="flex-shrink-0 w-9 h-9 rounded-full bg-orange-100 text-[#EB5E29] text-xs font-bold flex items-center justify-center">
                    {initials(g.subject_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold truncate ${
                        active ? "text-[#EB5E29]" : "text-neutral-800"
                      }`}
                    >
                      {g.subject_name}
                    </p>
                    {g.member_count > 1 && (
                      <p className="text-xs text-neutral-400 mt-0.5">
                        {g.member_count} compañeros
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-300 flex-shrink-0" />
                </button>
              );
            })
          )}
        </aside>

        {/* ── Right: chat ──────────────────────────────────────────────── */}
        <div
          className={[
            mobileView === "list" ? "hidden" : "flex",
            "lg:flex flex-1 flex-col min-h-0 min-w-0",
          ].join(" ")}
        >
          {!selected ? (
            /* Placeholder when nothing is selected on desktop */
            <div className="flex-1 flex items-center justify-center bg-neutral-50">
              <div className="text-center text-neutral-400">
                <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Seleccioná un grupo para chatear</p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="px-4 py-3 border-b border-neutral-200 bg-white flex items-center gap-3 flex-shrink-0">
                <button
                  className="lg:hidden text-neutral-500 hover:text-neutral-800 mr-1"
                  onClick={() => setMobileView("list")}
                  aria-label="Volver a la lista"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-8 h-8 rounded-full bg-orange-100 text-[#EB5E29] text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {initials(selected.subject_name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-neutral-900 truncate">
                    {selected.subject_name}
                  </p>
                  {selected.member_count > 1 && (
                    <p className="text-xs text-neutral-400">
                      {selected.member_count} compañeros
                    </p>
                  )}
                </div>
              </div>

              {/* Messages scroll area */}
              <div
                ref={scrollBoxRef}
                onScroll={onScroll}
                className="flex-1 overflow-y-auto px-4 py-4 bg-neutral-50"
              >
                {chatLoading ? (
                  <div className="flex justify-center py-10">
                    <div className="w-5 h-5 border-2 border-[#EB5E29] border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-neutral-400 py-10">
                    Todavía no hay mensajes. ¡Sé el primero en escribir!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.user_id === $user?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col mb-3 group ${
                          isMine ? "items-end" : "items-start"
                        }`}
                      >
                        {!isMine && (
                          <span className="text-[11px] font-semibold text-[#EB5E29] mb-0.5 ml-1">
                            {msg.display_name}
                          </span>
                        )}
                        <div className="relative max-w-[75%]">
                          <div
                            className={`px-3 py-2 rounded-2xl text-sm break-words ${
                              isMine
                                ? "bg-orange-100 text-neutral-800 rounded-br-sm"
                                : "bg-white border border-neutral-200 text-neutral-800 rounded-bl-sm"
                            }`}
                          >
                            {msg.body}
                          </div>
                          <div
                            className={`flex items-center gap-1 mt-0.5 ${
                              isMine ? "justify-end" : "justify-start"
                            }`}
                          >
                            <span className="text-[10px] text-neutral-400">
                              {formatHHmm(msg.created_at)}
                            </span>
                            {!isMine && (
                              <button
                                onClick={() => {
                                  setReportMsg(msg);
                                  setReportStep("menu");
                                }}
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-neutral-300 hover:text-neutral-500"
                                title="Reportar mensaje"
                              >
                                <Flag className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Not-member warning */}
              {notMember && (
                <div className="px-4 py-2 bg-orange-50 border-t border-orange-100 text-xs text-[#EB5E29] flex-shrink-0">
                  Para escribir en este chat tenés que marcar la materia como
                  cursando en{" "}
                  <a href="/panel/materias" className="underline font-medium">
                    Mis materias
                  </a>
                  .
                </div>
              )}

              {/* Input bar */}
              <div className="px-4 py-3 border-t border-neutral-200 bg-white flex items-end gap-2 flex-shrink-0">
                <div className="flex-1 relative">
                  <textarea
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    placeholder="Escribí un mensaje… (Enter para enviar)"
                    maxLength={2000}
                    rows={1}
                    className="w-full resize-none rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition max-h-32 overflow-y-auto"
                  />
                  {inputValue.length > 1800 && (
                    <span className="absolute bottom-1 right-2 text-[10px] text-neutral-400">
                      {inputValue.length}/2000
                    </span>
                  )}
                </div>
                <button
                  onClick={sendMessage}
                  disabled={!inputValue.trim() || sending}
                  className="flex-shrink-0 w-9 h-9 rounded-full bg-[#EB5E29] hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors"
                  aria-label="Enviar mensaje"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
