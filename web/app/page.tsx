'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

const GQL_HTTP =
  process.env.NEXT_PUBLIC_GQL_HTTP || 'http://localhost:3000/graphql';
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000';

type ChatRoom = { id: string; title: string };
type Message = {
  id: string;
  roomId: string;
  senderId: string;
  content: string;
  sequence: number;
  createdAt?: string;
};

async function gql<T>(
  query: string,
  variables?: any,
  token?: string,
): Promise<T> {
  const res = await fetch(GQL_HTTP, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json?.errors?.length) throw new Error(json.errors[0].message);
  return json.data as T;
}

function initials(title: string) {
  const t = (title || 'G').trim();
  return t.slice(0, 1).toUpperCase();
}

export default function Page() {
  const [token, setToken] = useState<string>(() =>
    typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '',
  );
  const [meEmail, setMeEmail] = useState('');
  const [mePass, setMePass] = useState('');
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [msgText, setMsgText] = useState('');
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [error, setError] = useState<string>('');
  const [authLoading, setAuthLoading] = useState(false);

  const msgEndRef = useRef<HTMLDivElement | null>(null);

  const activeRoomId = activeRoom?.id || '';

  // scroll to bottom on new messages
  useEffect(() => {
    if (!activeRoomId) return;
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeRoomId]);

  async function login() {
    setError('');
    setAuthLoading(true);
    try {
      const q = `
        mutation Login($email: String!, $password: String!) {
          login(email: $email, password: $password) {
            accessToken
          }
        }
      `;
      const data = await gql<{ login: { accessToken: string } }>(q, {
        email: meEmail,
        password: mePass,
      });
      localStorage.setItem('token', data.login.accessToken);
      setToken(data.login.accessToken);
    } catch (e: any) {
      const msg = (e?.message || 'Login gagal').toString();
      setError(
        msg.includes('Invalid credentials') ? 'Email atau password salah' : msg,
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function register() {
    setError('');
    setAuthLoading(true);
    try {
      const q = `
        mutation Register($email: String!, $password: String!) {
          register(email: $email, password: $password) {
            id
            email
          }
        }
      `;
      await gql(q, { email: meEmail, password: mePass });
      await login();
    } catch (e: any) {
      const msg = (e?.message || 'Register gagal').toString();
      setError(
        msg.includes('Unique') || msg.includes('P2002')
          ? 'Email sudah terdaftar'
          : msg,
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function fetchRooms() {
    if (!token) return;
    setLoadingRooms(true);
    setError('');
    try {
      const q = `
        query ListChats($limit: Int) {
          listChats(limit: $limit) {
            id
            title
          }
        }
      `;
      const data = await gql<{ listChats: ChatRoom[] }>(
        q,
        { limit: 50 },
        token,
      );
      setRooms(data.listChats || []);
      if (!activeRoom && data.listChats?.length)
        setActiveRoom(data.listChats[0]);
    } catch (e: any) {
      setError(e.message || 'Gagal mengambil list chat');
    } finally {
      setLoadingRooms(false);
    }
  }

  async function fetchMessages(roomId: string) {
    if (!token || !roomId) return;
    setLoadingMsgs(true);
    setError('');
    try {
      const q = `
        query RoomMessages($roomId: String!, $limit: Int) {
          roomMessages(roomId: $roomId, limit: $limit) {
            id
            roomId
            senderId
            content
            sequence
            createdAt
          }
        }
      `;
      const data = await gql<{ roomMessages: Message[] }>(
        q,
        { roomId, limit: 50 },
        token,
      );
      setMessages(data.roomMessages || []);
    } catch (e: any) {
      setError(e.message || 'Gagal mengambil pesan');
    } finally {
      setLoadingMsgs(false);
    }
  }

  async function createRoom() {
    if (!token) return;
    const title = newRoomTitle.trim();
    if (!title) return;
    setError('');
    try {
      const q = `
        mutation CreateChatRoom($title: String!) {
          createChatRoom(title: $title) {
            id
            title
          }
        }
      `;
      const data = await gql<{ createChatRoom: ChatRoom }>(q, { title }, token);
      setNewRoomTitle('');
      setRooms((prev) => [data.createChatRoom, ...prev]);
      setActiveRoom(data.createChatRoom);
    } catch (e: any) {
      setError(e.message || 'Gagal create room');
    }
  }

  async function sendMessage() {
    if (!token || !activeRoomId) return;
    const content = msgText.trim();
    if (!content) return;
    setError('');
    try {
      const q = `
        mutation SendMessage($roomId: String!, $content: String!, $idempotencyKey: String!) {
          sendMessage(roomId: $roomId, content: $content, attachmentUrl: null, idempotencyKey: $idempotencyKey) {
            accepted
            messageId
            sequence
          }
        }
      `;
      const idempotencyKey = `web-${activeRoomId}-${Date.now()}`;
      await gql(q, { roomId: activeRoomId, content, idempotencyKey }, token);
      setMsgText('');
      // fallback poll in case realtime socket isn't connected yet
      setTimeout(() => fetchMessages(activeRoomId), 400);
    } catch (e: any) {
      setError(e.message || 'Gagal kirim pesan');
    }
  }

  // load rooms after login
  useEffect(() => {
    if (!token) return;
    fetchRooms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // load messages when room changes
  useEffect(() => {
    if (!token || !activeRoomId) return;
    fetchMessages(activeRoomId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeRoomId]);

  // Realtime socket.io: join room & append message:new
  useEffect(() => {
    if (!token || !activeRoomId) return;

    let socket: any;
    let alive = true;

    (async () => {
      try {
        const mod = await import('socket.io-client');
        socket = mod.io(WS_URL, { transports: ['websocket'] });

        socket.on('connect', () => {
          socket.emit('room:join', { roomId: activeRoomId });
        });

        socket.on('message:new', (evt: any) => {
          if (!alive) return;
          const msg = evt?.message;
          if (!msg?.id || msg.roomId !== activeRoomId) return;

          setMessages((prev) => {
            if (
              prev.some((m) => m.id === msg.id || m.sequence === msg.sequence)
            )
              return prev;
            return [...prev, msg];
          });
        });
      } catch {
        // ignore, fallback polling already exists after send
      }
    })();

    return () => {
      alive = false;
      try {
        if (socket) {
          socket.emit('room:leave', { roomId: activeRoomId });
          socket.disconnect();
        }
      } catch {
        /* noop */
      }
    };
  }, [token, activeRoomId]);

  const realtimeLabel = useMemo(() => `Realtime: Socket.IO @ ${WS_URL}`, []);

  if (!token) {
    return (
      <div className="container">
        <div
          className="shell"
          style={{ alignItems: 'center', justifyContent: 'center' }}
        >
          <div style={{ width: 420, padding: 18 }}>
            <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 6 }}>
              Case 3 — Chat UI
            </div>
            <div
              style={{
                color: 'rgba(255,255,255,.62)',
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              Login / Register untuk akses chat. Token disimpan di localStorage.
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                className="input"
                placeholder="Email"
                value={meEmail}
                onChange={(e) => {
                  setError('');
                  setMeEmail(e.target.value);
                }}
              />
              <input
                className="input"
                placeholder="Password"
                type="password"
                value={mePass}
                onChange={(e) => {
                  setError('');
                  setMePass(e.target.value);
                }}
              />
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="btn btnPrimary"
                  onClick={login}
                  disabled={authLoading}
                >
                  {authLoading ? 'Login...' : 'Login'}
                </button>
                <button
                  className="btn"
                  onClick={register}
                  disabled={authLoading}
                >
                  {authLoading ? 'Register...' : 'Register'}
                </button>
              </div>
              {error ? (
                <div style={{ marginTop: 10, color: '#fca5a5', fontSize: 13 }}>
                  {error}
                </div>
              ) : null}
              <div
                style={{
                  marginTop: 12,
                  color: 'rgba(255,255,255,.55)',
                  fontSize: 12,
                }}
              >
                Pastikan service hidup: auth:3001, chat:3002, worker,
                gateway:3000, UI:3100
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="shell">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sidebarHeader">
            <div className="brand">Chat</div>
            <div className="controls">
              <button
                className="btn"
                onClick={fetchRooms}
                disabled={loadingRooms}
              >
                Refresh
              </button>
              <button
                className="btn"
                onClick={() => {
                  localStorage.removeItem('token');
                  setToken('');
                }}
              >
                Logout
              </button>
            </div>
          </div>

          <div className="sidebarBody">
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                className="input"
                placeholder="Buat room baru..."
                value={newRoomTitle}
                onChange={(e) => setNewRoomTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') createRoom();
                }}
              />
              <button className="btn btnPrimary" onClick={createRoom}>
                Create
              </button>
            </div>

            <input className="input" placeholder="Cari chat..." disabled />

            <div className="sidebarScroll">
              {rooms.map((r) => {
                const active = r.id === activeRoomId;
                return (
                  <div
                    key={r.id}
                    className={`roomItem ${active ? 'roomItemActive' : ''}`}
                    onClick={() => setActiveRoom(r)}
                  >
                    <div className="avatar">{initials(r.title)}</div>
                    <div className="roomMeta">
                      <div className="roomTitle">{r.title}</div>
                      <div className="roomSub">{r.id.slice(0, 8)}</div>
                    </div>
                  </div>
                );
              })}
              {!rooms.length && (
                <div className="emptyState">
                  Belum ada chat. Buat room baru di atas.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="main">
          <div className="mainHeader">
            <div className="mainTitle">
              <h3>{activeRoom?.title || 'Pilih room'}</h3>
              <span>
                {activeRoom?.id || 'Pilih room di kiri untuk melihat pesan.'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div className="realtimeBadge">{realtimeLabel}</div>
              <button
                className="btn"
                onClick={() => activeRoomId && fetchMessages(activeRoomId)}
                disabled={loadingMsgs}
              >
                Refresh
              </button>
            </div>
          </div>

          {!activeRoomId ? (
            <div className="emptyState">Pilih chat room di kiri.</div>
          ) : (
            <>
              <div className="messages" id="messages-scroll">
                {messages.map((m) => {
                  const isMe = false; // compare m.senderId with your userId if available
                  return (
                    <div
                      key={m.id}
                      className={`bubble ${isMe ? 'bubbleMe' : ''}`}
                    >
                      <div
                        style={{
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                        }}
                      >
                        {m.content}
                      </div>
                      <div className="bubbleMeta">
                        <span>seq: {m.sequence}</span>
                        <span>
                          {m.createdAt
                            ? new Date(m.createdAt).toLocaleString()
                            : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={msgEndRef} />
              </div>

              <div className="composer">
                <div className="composerRow">
                  <input
                    className="input"
                    placeholder="Ketik pesan..."
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') sendMessage();
                    }}
                  />
                  <button className="btn btnPrimary" onClick={sendMessage}>
                    Kirim
                  </button>
                </div>
                {error ? (
                  <div style={{ marginTop: 8, color: '#fca5a5', fontSize: 12 }}>
                    {error}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
