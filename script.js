// ===== ข้อมูลเพลงจำลอง (ชื่อสมมติทั้งหมด) =====
const SONG_TITLES = [
  "ฝนหลังเลิกงาน", "ดาวดวงเล็ก", "กาแฟแก้วสุดท้าย", "ทางกลับบ้าน", "จดหมายสีฟ้า",
  "ลมหนาวปีนั้น", "ไฟเขียวตอนเที่ยงคืน", "ร่มคันเดิม", "ทะเลในใจ", "รถไฟขบวนเช้า",
  "หมอนใบเก่า", "แสงแรก", "เมฆก้อนโต", "นาฬิกาเดินช้า", "ถนนสายรอง",
  "ข้อความที่ไม่ได้ส่ง", "ต้นไม้หน้าบ้าน", "คืนวันศุกร์", "รองเท้าคู่โปรด", "ภาพถ่ายใบนั้น",
  "ปลายสายรุ้ง", "ห้องหมายเลขเจ็ด", "ตั๋วเที่ยวเดียว", "ชิงช้าสีแดง", "พระจันทร์ครึ่งดวง",
  "เสียงจากวิทยุ", "บันไดขั้นที่สาม", "ว่าวกลางทุ่ง", "ขนมปังตอนเช้า", "หน้าต่างบานเล็ก",
  "สมุดเล่มใหม่", "โคมไฟริมทาง", "เรือกระดาษ", "ผีเสื้อฤดูร้อน", "สะพานไม้"
];

// ===== ค่าที่ปรับได้ =====
const CLIP_SECONDS = 1.5;   // ความยาวคลิป
const EXTRA_LISTENS = 2;    // ฟังซ้ำได้กี่ครั้ง
const COUNT_OPTIONS = [5, 10, 15, 20, 30, "all"];
const MODE_NAMES = { intro: "🎸 Intro Quiz", random: "🎲 Random Clip" };

const SONGS = SONG_TITLES.map((title, id) => ({ id, title, artist: "Three Man Down" }));
const $ = (id) => document.getElementById(id);

const game = { mode: "intro", answer: "choice", questions: [], index: 0, score: 0,
               listens: 0, answered: false, history: [] };
let animation = null;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ไม่สนช่องว่าง เครื่องหมายวรรคตอน และตัวพิมพ์เล็กใหญ่ (เก็บสระและวรรณยุกต์ไทยไว้)
function normalize(text) {
  return text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

function show(name) {
  stopClip();
  document.querySelectorAll(".screen").forEach((s) => (s.hidden = s.id !== "screen-" + name));
  window.scrollTo(0, 0);
  const heading = document.querySelector("#screen-" + name + " [tabindex]");
  if (heading) heading.focus({ preventScroll: true });
}

function buildCountOptions() {
  $("count-list").innerHTML = "";
  COUNT_OPTIONS.forEach((value) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    const span = document.createElement("span");
    input.type = "radio";
    input.name = "count";
    input.value = value;
    input.checked = value === 10;
    input.disabled = value !== "all" && value > SONGS.length;
    span.textContent = value === "all" ? `ทั้งหมด (${SONGS.length})` : `${value} ข้อ`;
    label.append(input, span);
    $("count-list").append(label);
  });
  if (!document.querySelector('input[name="count"]:checked:not(:disabled)')) {
    document.querySelector('input[value="all"]').checked = true;
  }
}

function startGame() {
  const count = document.querySelector('input[name="count"]:checked').value;
  game.answer = document.querySelector('input[name="answer"]:checked').value;
  game.questions = shuffle(SONGS).slice(0, count === "all" ? SONGS.length : Number(count));
  game.index = 0;
  game.score = 0;
  game.history = [];
  showQuestion();
}

function showQuestion() {
  const song = game.questions[game.index];
  game.listens = 0;
  game.answered = false;
  show("play");
  $("progress-text").textContent = `ข้อ ${game.index + 1} / ${game.questions.length}`;
  $("score-text").textContent = `คะแนน ${game.score}`;
  $("mode-label").textContent = MODE_NAMES[game.mode];
  $("demo-answer").textContent = `โหมดทดลอง (ยังไม่มีเสียง) เฉลย: ${song.title}`;
  $("card-text").textContent = game.mode === "intro" ? "อินโทรเพลงอะไรเอ่ย?" : "ท่อนนี้เพลงอะไรเอ่ย?";
  $("bar-fill").style.width = "0";
  updateListenButton(false);

  const isChoice = game.answer === "choice";
  $("choices").hidden = !isChoice;
  $("type-form").hidden = isChoice;
  $("choices").innerHTML = "";
  $("type-input").value = "";
  if (isChoice) {
    const wrong = shuffle(SONGS.filter((s) => s.id !== song.id)).slice(0, 3);
    shuffle([song, ...wrong]).forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = option.title;
      button.addEventListener("click", () => answer(option.title, option.id === song.id));
      $("choices").append(button);
    });
  }
  setAnswerEnabled(false); // ต้องกดฟังก่อนจึงตอบได้
}

function setAnswerEnabled(enabled) {
  document.querySelectorAll("#choices button, #type-input, #btn-submit")
    .forEach((el) => (el.disabled = !enabled));
}

function updateListenButton(playing) {
  const left = EXTRA_LISTENS + 1 - game.listens;
  $("btn-listen").disabled = playing || left <= 0;
  $("btn-listen").textContent = game.listens === 0
    ? `▶ ฟังคลิป ${CLIP_SECONDS} วินาที`
    : left > 0 ? `▶ ฟังอีกครั้ง (เหลือ ${left})` : "ฟังครบแล้ว";
}

// Phase 1: จำลองการเล่นด้วยแถบเวลา (Phase 2 จะใส่เสียงจริงตรงนี้)
function playClip() {
  if (animation || game.listens > EXTRA_LISTENS) return;
  game.listens++;
  updateListenButton(true);
  setAnswerEnabled(true);
  $("card-text").textContent = "ตั้งใจฟัง...";
  const start = performance.now();
  const step = (now) => {
    const ratio = Math.min((now - start) / (CLIP_SECONDS * 1000), 1);
    $("bar-fill").style.width = ratio * 100 + "%";
    if (ratio < 1) {
      animation = requestAnimationFrame(step);
    } else {
      animation = null;
      $("card-text").textContent = "ทายได้เลย!";
      updateListenButton(false);
    }
  };
  animation = requestAnimationFrame(step);
}

function stopClip() {
  if (animation) cancelAnimationFrame(animation);
  animation = null;
}

function answer(text, correct) {
  if (game.answered) return;
  game.answered = true;
  const song = game.questions[game.index];
  if (correct) game.score++;
  game.history.push({ title: song.title, correct });

  show("reveal");
  $("result-box").className = "result " + (correct ? "good" : "bad");
  $("result-icon").textContent = correct ? "✓" : "✗";
  $("result-title").textContent = correct ? "ถูกต้อง! +1" : "ยังไม่ถูก";
  $("result-song").textContent = song.title;
  $("result-yours").textContent = correct ? "" : `คุณตอบ: ${text}`;
  $("reveal-score").textContent = `คะแนนตอนนี้ ${game.score} / ${game.index + 1}`;
  $("btn-next").textContent =
    game.index + 1 < game.questions.length ? "ข้อต่อไป" : "ดูสรุปคะแนน";
}

function next() {
  game.index++;
  if (game.index < game.questions.length) showQuestion();
  else showSummary();
}

function showSummary() {
  show("summary");
  const total = game.questions.length;
  const ratio = game.score / total;
  $("final-score").textContent = `${game.score} / ${total}`;
  $("final-message").textContent =
    ratio === 1 ? "เต็ม! หูทองตัวจริง" : ratio >= 0.6 ? "เก่งมาก!" : "ลองอีกรอบนะ";
  $("history").innerHTML = "";
  game.history.forEach((item) => {
    const li = document.createElement("li");
    li.className = item.correct ? "good" : "bad";
    li.textContent = `${item.correct ? "✓" : "✗"} ${item.title}`;
    $("history").append(li);
  });
}

// ===== เชื่อมปุ่ม =====
document.querySelectorAll("[data-go]").forEach((b) =>
  b.addEventListener("click", () => show(b.dataset.go)));
document.querySelectorAll("[data-mode]").forEach((b) =>
  b.addEventListener("click", () => { game.mode = b.dataset.mode; show("setup"); }));
$("btn-start").addEventListener("click", startGame);
$("btn-listen").addEventListener("click", playClip);
$("btn-next").addEventListener("click", next);
$("btn-again").addEventListener("click", startGame);
$("btn-quit").addEventListener("click", () => {
  if (confirm("ออกจากเกมนี้? คะแนนจะหายไป")) show("home");
});
$("type-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = $("type-input").value.trim();
  if (!normalize(text) || $("type-input").disabled) return;
  answer(text, normalize(text) === normalize(game.questions[game.index].title));
});

buildCountOptions();
