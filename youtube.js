// Phase 2: ทดลองเล่นคลิปสั้นด้วย YouTube IFrame Player API
const $ = (id) => document.getElementById(id);
const POLL_MS = 20;
const TIMEOUT_MS = 15000;

let player = null;
let videos = [];     // Video ID ทั้งหมดใน Playlist
let index = 0;
let timer = null;    // ตัวจับเวลาของคลิปที่กำลังเล่น
let loadTimer = null;

function say(text) { $("message").textContent = text; }

function getPlaylistId(text) {
  try { return new URL(text.trim()).searchParams.get("list"); }
  catch { return null; }
}

function setControls(ready) {
  ["btn-play", "btn-stop"].forEach((id) => ($(id).disabled = !ready));
  $("btn-prev").disabled = !ready || index === 0;
  $("btn-next").disabled = !ready || index >= videos.length - 1;
}

function loadPlaylist() {
  const id = getPlaylistId($("url").value);
  if (!id) return say("ลิงก์ไม่ถูกต้อง ต้องมี list=...");
  stopClip();
  videos = [];
  index = 0;
  setControls(false);
  $("track").textContent = "ยังไม่มีคลิป";
  say("กำลังโหลด Playlist...");
  player.cuePlaylist({ listType: "playlist", list: id });

  clearInterval(loadTimer);
  const began = Date.now();
  loadTimer = setInterval(() => {
    const list = player.getPlaylist();
    // รอจน Player อยู่สถานะพร้อมเล่น (5) ของ Playlist ใหม่
    if (list && list.length && player.getPlayerState() === 5) {
      clearInterval(loadTimer);
      videos = list;
      showTrack();
      say(`โหลดได้ ${videos.length} คลิป`);
    } else if (Date.now() - began > TIMEOUT_MS) {
      clearInterval(loadTimer);
      say("โหลด Playlist ไม่ได้ ตรวจว่าไม่ได้ตั้งเป็นส่วนตัว แล้วลองใหม่");
    }
  }, 250);
}

function showTrack() {
  $("track").textContent = `คลิปที่ ${index + 1} / ${videos.length} (ID: ${videos[index]})`;
  setControls(true);
}

function changeTrack(step) {
  const target = index + step;
  if (target < 0 || target >= videos.length) return;
  stopClip();
  index = target;
  player.cueVideoById(videos[index], Number($("start").value) || 0);
  showTrack();
  say("พร้อมเล่น");
}

function stopClip() {
  clearInterval(timer);
  timer = null;
}

function playClip() {
  stopClip();
  const start = Math.max(0, Number($("start").value) || 0);
  const length = Number(document.querySelector('input[name="length"]:checked').value);
  const duration = player.getDuration();
  if (duration && start + length > duration) return say("เวลาเริ่มเกินความยาวคลิป");

  say("กำลังเปิดคลิป...");
  player.seekTo(start, true);
  player.playVideo();

  const pressed = performance.now();
  let first = null; // จุดแรกที่เห็นว่าเสียงเดินแล้ว
  let last = null;
  timer = setInterval(() => {
    const now = performance.now();
    const time = player.getCurrentTime();
    const playing = player.getPlayerState() === 1 && time >= start - 0.5 && time < start + length + 3;
    if (playing) {
      if (last !== null && time > last && !first) {
        first = { now, time };
        say("ตั้งใจฟัง...");
      }
      last = time;
    }
    if (first && time >= start + length) {
      stopClip();
      player.pauseVideo();
      say("หยุดแล้ว กดฟังอีกครั้งได้");
      setTimeout(() => addLog(start, length, (first.now - pressed) / 1000), 300);
    } else if (!first && now - pressed > TIMEOUT_MS) {
      stopClip();
      player.pauseVideo();
      say("ยังเล่นไม่ได้ ลองแตะปุ่มเล่นบน Player หนึ่งครั้ง แล้วกดฟังคลิปใหม่");
    }
  }, POLL_MS);
}

// ตำแหน่งที่หยุดจริง เทียบกับตำแหน่งที่ตั้งใจให้หยุด
function addLog(start, length, delay) {
  const stopped = player.getCurrentTime();
  const diff = stopped - (start + length);
  const item = document.createElement("li");
  item.textContent = `ตั้ง ${length} วิ · เล่นถึง ${stopped.toFixed(2)} · คลาด ${diff >= 0 ? "+" : ""}${diff.toFixed(2)} วิ · รอ ${delay.toFixed(1)} วิ`;
  $("log").prepend(item);
}

const ERRORS = {
  2: "Video ID ไม่ถูกต้อง",
  5: "เบราว์เซอร์เล่นคลิปนี้ไม่ได้",
  100: "ไม่พบคลิป อาจถูกลบหรือเป็นส่วนตัว",
  101: "เจ้าของคลิปไม่อนุญาตให้เล่นบนเว็บอื่น",
  150: "เจ้าของคลิปไม่อนุญาตให้เล่นบนเว็บอื่น",
  153: "YouTube ไม่ทราบที่อยู่เว็บ ต้องเปิดผ่าน GitHub Pages",
};

// YouTube เรียกฟังก์ชันนี้เมื่อ API พร้อม
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("player", {
    width: "100%",
    height: "100%",
    playerVars: { playsinline: 1 },
    events: {
      onReady: () => { $("btn-load").disabled = false; loadPlaylist(); },
      onError: (event) => {
        stopClip();
        say((ERRORS[event.data] || `เกิดข้อผิดพลาด ${event.data}`) + (videos.length > 1 ? " ลองคลิปถัดไป" : ""));
      },
    },
  });
};

$("btn-load").addEventListener("click", loadPlaylist);
$("btn-prev").addEventListener("click", () => changeTrack(-1));
$("btn-next").addEventListener("click", () => changeTrack(1));
$("btn-play").addEventListener("click", playClip);
$("btn-stop").addEventListener("click", () => { stopClip(); player.pauseVideo(); say("หยุดแล้ว"); });

const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
api.onerror = () => say("โหลด YouTube ไม่ได้ ตรวจอินเทอร์เน็ตแล้วรีเฟรช");
document.head.append(api);
