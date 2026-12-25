import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Infinity as InfinityIcon,
  Link2,
  LogOut,
  Play,
  Shield,
  Swords,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  clearRoomCodeFromUrl,
  coopClient,
  CoopConnectionStatus,
  getInviteUrl,
  loadCoopPlayerName,
  saveCoopPlayerName,
  buildCoopLoadout,
} from '../game/coopClient';
import {
  COOP_MAX_PLAYERS,
  COOP_MIN_PLAYERS,
  COOP_SLOT_COLORS,
  COOP_SLOT_LABELS,
  CoopRoomSnapshot,
} from '../game/coopTypes';
import { COSTUME_MAP, COSTUMES, GAME_ASSETS, MAX_STAGE } from '../game/constants';
import { getEquippedHelmetDef } from '../game/helmets';
import { sound } from '../game/sound';
import { PlayerSaveData, PlayMode } from '../game/types';
import { getEquippedWeaponDef } from '../game/weapons';
import { isTouchLikeDevice, requestAppFullscreen } from '../hooks/usePlayViewport';
import { RoosterPreview } from './RoosterPreview';

interface CoopLobbyProps {
  saveData: PlayerSaveData;
  initialRoomCode?: string | null;
  onMatchStart: (room: CoopRoomSnapshot, selfId: string) => void;
  onBack: () => void;
}

export function CoopLobby({
  saveData,
  initialRoomCode,
  onMatchStart,
  onBack,
}: CoopLobbyProps) {
  const [status, setStatus] = useState<CoopConnectionStatus>(coopClient.getStatus());
  const [room, setRoom] = useState<CoopRoomSnapshot | null>(coopClient.room);
  const [selfId, setSelfId] = useState<string | null>(coopClient.selfId);
  const [playerName, setPlayerName] = useState<string>(() => loadCoopPlayerName());
  const [joinCode, setJoinCode] = useState<string>(() => initialRoomCode ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    coopClient.connect();
    const unsubStatus = coopClient.onStatus(setStatus);
    const unsubMsg = coopClient.onMessage((msg) => {
      if (msg.type === 'error') {
        setErrorMsg(msg.message);
      } else if (msg.type === 'joined') {
        setErrorMsg(null);
        setSelfId(msg.selfId);
        setRoom(msg.room);
      } else if (msg.type === 'room_update') {
        setErrorMsg(null);
        setRoom(msg.room);
      } else if (msg.type === 'left_room') {
        setRoom(null);
      } else if (msg.type === 'match_started') {
        setErrorMsg(null);
        setRoom(msg.room);
        const sid = coopClient.selfId;
        if (sid) {
          sound.dodge();
          onMatchStart(msg.room, sid);
        }
      }
    });

    // If already in a room (e.g. returned from battle), sync latest gear
    if (coopClient.room) {
      coopClient.send({
        type: 'update_loadout',
        loadout: buildCoopLoadout(saveData),
        name: playerName.trim() || undefined,
      });
    }

    return () => {
      unsubStatus();
      unsubMsg();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveName = (val: string) => {
    const clean = val.slice(0, 16);
    setPlayerName(clean);
    saveCoopPlayerName(clean);
  };

  const handleCreate = () => {
    sound.dodge();
    setErrorMsg(null);
    const cleanName = playerName.trim() || 'Gà Chiến 1';
    saveCoopPlayerName(cleanName);
    coopClient.createRoom(cleanName, saveData, 'TOURNAMENT', Math.max(1, saveData.highestUnlockedStage));
  };

  const handleJoin = () => {
    sound.dodge();
    setErrorMsg(null);
    const code = joinCode.trim().toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(code)) {
      setErrorMsg('Vui lòng nhập đúng mã phòng gồm 6 ký tự.');
      return;
    }
    const cleanName = playerName.trim() || 'Gà Chiến';
    saveCoopPlayerName(cleanName);
    coopClient.joinRoom(code, cleanName, saveData);
  };

  const handleCopy = async (kind: 'code' | 'link') => {
    if (!room) return;
    const text = kind === 'code' ? room.code : getInviteUrl(room.code);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setErrorMsg(`Không tự sao chép được. Mã phòng: ${room.code}`);
    }
  };

  const handleLeave = () => {
    sound.dodge();
    coopClient.leaveRoom();
    clearRoomCodeFromUrl();
    setRoom(null);
    setErrorMsg(null);
  };

  const handleBack = () => {
    sound.dodge();
    if (room) {
      coopClient.leaveRoom();
      clearRoomCodeFromUrl();
    }
    onBack();
  };

  const selfPlayer = room?.players.find((p) => p.id === selfId) ?? null;
  const isHost = Boolean(room && selfId && room.hostId === selfId);
  const allReady = Boolean(
    room &&
      room.players.length >= COOP_MIN_PLAYERS &&
      room.players.every((p) => p.isHost || p.ready)
  );

  const setConfig = (mode: PlayMode, stage: number) => {
    if (!isHost || !room) return;
    sound.dodge();
    coopClient.send({
      type: 'update_config',
      mode,
      stage: Math.max(1, Math.min(MAX_STAGE, stage)),
    });
  };

  return (
    <div className="min-h-dvh bg-[#0c1017] text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 p-safe relative overflow-x-hidden">
      <img
        src={GAME_ASSETS.groundForest}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-15 blur-[2px] pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-[920px] bg-[#0f1728]/95 border-2 border-slate-700/80 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#0a101d] border-b border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="min-w-[42px] min-h-[42px] p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-600/70 text-slate-200 flex items-center justify-center cursor-pointer"
              aria-label="Quay lại"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-400" />
                <h1 className="font-display text-lg sm:text-xl font-black tracking-wide text-amber-300">
                  PHÒNG CO-OP (2–4 NGƯỜI)
                </h1>
              </div>
              <p className="text-[11px] text-slate-400">
                Chơi cùng nhau trên nhiều thiết bị bằng mã phòng hoặc đường link mời
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
              status === 'connected'
                ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                : status === 'connecting'
                ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                : 'bg-rose-950/70 border-rose-500/50 text-rose-300'
            }`}
          >
            {status === 'connected' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {status === 'connected'
              ? 'Đã kết nối'
              : status === 'connecting'
              ? 'Đang kết nối...'
              : 'Mất kết nối'}
          </div>
        </div>

        {errorMsg && (
          <div className="mx-4 sm:mx-6 mt-4 px-3.5 py-2 rounded-xl bg-rose-950/80 border border-rose-500/60 text-xs font-bold text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* VIEW 1: Create or Join */}
        {!room ? (
          <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            {/* Left: Your Rooster Preview & Name */}
            <div className="md:col-span-5 bg-[#0b1220] border border-slate-700/70 rounded-xl p-4 flex flex-col items-center justify-between gap-3">
              <div className="w-full text-center">
                <span className="text-[11px] uppercase tracking-wider font-extrabold text-sky-300">
                  Nhân vật của bạn
                </span>
              </div>
              <RoosterPreview
                costume={COSTUME_MAP[saveData.equippedCostume] || COSTUMES[0]}
                weaponDef={getEquippedWeaponDef(saveData.equippedWeaponId)}
                helmetDef={getEquippedHelmetDef(saveData.equippedHelmetId)}
                width={180}
                height={180}
                className="w-36 h-36 sm:w-44 sm:h-44"
              />
              <div className="w-full space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 block">
                  Tên hiển thị trong phòng
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={playerName}
                  onChange={(e) => handleSaveName(e.target.value)}
                  placeholder="Nhập tên của bạn..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
                />
              </div>
            </div>

            {/* Right: Create & Join Cards */}
            <div className="md:col-span-7 flex flex-col gap-4 justify-center">
              <div className="bg-[#121d33] border border-amber-500/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-base">
                  <Crown className="w-4 h-4" />
                  Tạo phòng mới (Làm chủ phòng)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Tạo mã phòng 6 ký tự rồi gửi cho bạn bè trên điện thoại hoặc máy tính khác cùng vào chiến đấu. Quái đông hơn, mạnh hơn và thưởng vàng nhiều hơn!
                </p>
                <button
                  onClick={handleCreate}
                  disabled={status !== 'connected'}
                  className="w-full py-3 rounded-xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 disabled:opacity-50 text-slate-950 font-display text-base font-black tracking-wide shadow cursor-pointer transition-all"
                >
                  TẠO PHÒNG MỚI
                </button>
              </div>

              <div className="bg-[#101c30] border border-sky-500/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-sky-300 font-display font-bold text-base">
                  <Swords className="w-4 h-4" />
                  Vào phòng có sẵn
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleJoin();
                    }}
                    placeholder="VD: GA7K2M"
                    className="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-600 focus:border-sky-400 focus:outline-none text-center font-mono-num text-lg font-black tracking-[0.25em] text-amber-300 uppercase"
                  />
                  <button
                    onClick={handleJoin}
                    disabled={status !== 'connected' || joinCode.length < 6}
                    className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-display text-sm font-black tracking-wide cursor-pointer whitespace-nowrap"
                  >
                    VÀO PHÒNG
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* VIEW 2: Inside Active Room */
          <div className="p-4 sm:p-6 space-y-5">
            {/* Room Code Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a1222] border border-slate-700 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3 flex-wrap">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    Mã phòng
                  </div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-black tracking-[0.22em] text-amber-300 leading-none mt-0.5">
                    {room.code}
                  </div>
                </div>
                <button
                  onClick={() => handleCopy('code')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 cursor-pointer"
                >
                  {copiedKey === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'code' ? 'Đã chép' : 'Chép mã'}
                </button>
                <button
                  onClick={() => handleCopy('link')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-900/70 hover:bg-sky-800/80 border border-sky-500/50 text-xs font-bold text-sky-100 cursor-pointer"
                >
                  {copiedKey === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
                  {copiedKey === 'link' ? 'Đã chép link!' : 'Chép link mời'}
                </button>
              </div>

              <button
                onClick={handleLeave}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/50 text-xs font-bold text-rose-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Rời phòng
              </button>
            </div>

            {/* 4 Player Slots Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from({ length: COOP_MAX_PLAYERS }).map((_, slotIdx) => {
                const p = room.players.find((pl) => pl.slot === slotIdx);
                const slotColor = COOP_SLOT_COLORS[slotIdx];
                if (!p) {
                  return (
                    <div
                      key={slotIdx}
                      className="min-h-[190px] rounded-xl border-2 border-dashed border-slate-700/80 bg-[#0b1220]/60 p-3 flex flex-col items-center justify-center text-center gap-2"
                    >
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-black text-slate-950"
                        style={{ backgroundColor: `${slotColor}80` }}
                      >
                        {COOP_SLOT_LABELS[slotIdx]}
                      </span>
                      <Users className="w-7 h-7 text-slate-600" />
                      <span className="text-xs font-bold text-slate-500">Đang chờ người chơi...</span>
                    </div>
                  );
                }

                const costume = COSTUME_MAP[p.loadout.costumeId] || COSTUMES[0];
                const weaponDef = getEquippedWeaponDef(p.loadout.weaponId);
                const helmetDef = getEquippedHelmetDef(p.loadout.helmetId);
                const isMe = p.id === selfId;

                return (
                  <div
                    key={p.id}
                    className="rounded-xl border-2 bg-[#0e172a] p-3 flex flex-col items-center justify-between gap-1.5 relative overflow-hidden"
                    style={{ borderColor: isMe ? slotColor : `${slotColor}88` }}
                  >
                    <div className="w-full flex items-center justify-between gap-1">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-black text-slate-950"
                        style={{ backgroundColor: slotColor }}
                      >
                        {COOP_SLOT_LABELS[slotIdx]} {isMe ? '· BẠN' : ''}
                      </span>
                      {p.isHost && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-300">
                          <Crown className="w-3 h-3" />
                          Chủ
                        </span>
                      )}
                    </div>

                    <RoosterPreview
                      costume={costume}
                      weaponDef={weaponDef}
                      helmetDef={helmetDef}
                      width={116}
                      height={116}
                      className="w-24 h-24 sm:w-28 sm:h-28"
                    />

                    <div className="text-center w-full space-y-1">
                      <div className="text-xs font-extrabold text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 flex items-center justify-center gap-2 font-mono-num">
                        <span className="inline-flex items-center gap-0.5 text-emerald-300">
                          <Shield className="w-3 h-3" />
                          {p.loadout.maxHp}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-amber-300">
                          <Swords className="w-3 h-3" />
                          {p.loadout.attack}
                        </span>
                      </div>
                      <div
                        className={`text-[10px] font-black py-0.5 px-2 rounded-full inline-block ${
                          p.isHost
                            ? 'bg-amber-500/20 text-amber-300'
                            : p.ready
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-700/70 text-slate-300'
                        }`}
                      >
                        {p.isHost ? 'CHỦ PHÒNG' : p.ready ? 'ĐÃ SẴN SÀNG' : 'CHƯA SẴN SÀNG'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Config + Action Footer */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-[#0a1222] border border-slate-700/80 rounded-xl p-4">
              {/* Mode & Stage Selector */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  disabled={!isHost}
                  onClick={() => setConfig('TOURNAMENT', room.stage)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-colors ${
                    room.mode === 'TOURNAMENT'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  } disabled:opacity-70 cursor-pointer`}
                >
                  Giải đấu 1–128
                </button>
                <button
                  disabled={!isHost}
                  onClick={() => setConfig('ENDLESS', room.stage)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-colors ${
                    room.mode === 'ENDLESS'
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  } disabled:opacity-70 cursor-pointer`}
                >
                  <InfinityIcon className="w-3.5 h-3.5" />
                  Vô tận
                </button>
                {room.mode === 'TOURNAMENT' && (
                  <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1">
                    <span className="text-[11px] text-slate-400 font-bold">Màn:</span>
                    <button
                      disabled={!isHost || room.stage <= 1}
                      onClick={() => setConfig('TOURNAMENT', room.stage - 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-xs font-black disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={MAX_STAGE}
                      disabled={!isHost}
                      value={room.stage}
                      onChange={(e) => setConfig('TOURNAMENT', Number(e.target.value) || 1)}
                      className="w-12 text-center bg-transparent font-mono-num text-sm font-black text-amber-300 focus:outline-none"
                    />
                    <button
                      disabled={!isHost || room.stage >= MAX_STAGE}
                      onClick={() => setConfig('TOURNAMENT', room.stage + 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-xs font-black disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>

              {/* Start / Ready Button */}
              <div className="flex flex-col sm:flex-row items-center gap-2">
                {isHost ? (
                  <>
                    {!allReady && (
                      <span className="text-[11px] text-amber-200/80 font-bold">
                        {room.players.length < COOP_MIN_PLAYERS
                          ? 'Gửi mã phòng cho ít nhất 1 bạn chơi nữa'
                          : 'Chờ thành viên bấm Sẵn Sàng'}
                      </span>
                    )}
                    <button
                      disabled={!allReady}
                      onClick={() => {
                        if (isTouchLikeDevice()) requestAppFullscreen();
                        sound.dodge();
                        coopClient.send({ type: 'start_match' });
                      }}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-b from-lime-400 to-green-600 hover:from-lime-300 hover:to-green-500 disabled:opacity-45 text-slate-950 font-display text-base font-black flex items-center justify-center gap-2 shadow cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-slate-950" />
                      BẮT ĐẦU TRẬN ĐẤU
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      if (isTouchLikeDevice() && !(selfPlayer?.ready ?? false)) requestAppFullscreen();
                      sound.dodge();
                      coopClient.send({ type: 'set_ready', ready: !(selfPlayer?.ready ?? false) });
                    }}
                    className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-display text-base font-black shadow cursor-pointer transition-colors ${
                      selfPlayer?.ready
                        ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                        : 'bg-gradient-to-b from-emerald-400 to-green-600 hover:from-emerald-300 hover:to-green-500 text-slate-950'
                    }`}
                  >
                    {selfPlayer?.ready ? 'HỦY SẴN SÀNG' : 'SẴN SÀNG'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
