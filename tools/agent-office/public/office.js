import { demoData, taskBoard, specBoard } from "./tasks.js";
async function loadRoom() {
  try {
    return await import("./studio.js");
  } catch (err) {
    console.warn("3D unavailable. Switching to the pixel room.",err);
    const canvas=document.querySelector("canvas");
    canvas.replaceWith(canvas.cloneNode(false));
    document.getElementById("camera").hidden=true;
    document.querySelector("canvas").classList.remove("three");
    return import("./room.js");
  }
}
const {draw,setWorkers}=await loadRoom();

const $ = (id) => document.getElementById(id);
const stages = {
  brief: [
    "Хүсэлт",
    "Анхны хүсэлт, UI зураг болон хүлээн авах шалгуурыг тодорхойлно.",
  ],
  dev: [
    "Хөгжүүлэлт",
    "Хөгжүүлэгч шинэ боломж нэмэх, алдаа засах, өөрчлөлтөө тестлэх ажлыг хариуцна.",
  ],
  qa: [
    "QA шалгалт",
    "QA инженер үндсэн урсгал, алдааны нөхцөл, өмнөх боломжууд хэвийн ажиллаж буйг бие даан шалгана.",
  ],
  review: [
    "Кодын хяналт",
    "Ахлах инженер өөрчлөлтийн логик, аюулгүй байдал, алдааны эрсдэл болон тестийн хамрах хүрээг хянана.",
  ],
  po: [
    "PO баталгаа",
    "Product Owner анхны хүсэлт, UI загвар, өмнөх дэлгэц болон эцсийн үр дүнг шалгуур бүрээр харьцуулна.",
  ],
  done: ["Батлагдсан", "Бүх шалгалт амжилттай дууслаа."],
};
const labels = {
  start: "Хүсэлт хүлээн авлаа",
  command: "Команд ажиллууллаа",
  edit: "Файл засварлаж байна",
  read: "Файл шалгаж байна",
  tool: "Хэрэгсэл ашиглалаа",
  reply: "Хариу бэлдэж байна",
  delegate: "Агент ажиллууллаа",
  end: "Хариулж дууслаа",
  stop: "Ажил зогслоо",
};
const results = {
  start: "Эхэлсэн",
  pass: "Тэнцсэн",
  fail: "Засварт буцсан",
  block: "Саатсан",
  resume: "Үргэлжлүүлсэн",
};
const names = { claude: "Claude Code", codex: "Codex" };
const order = Object.keys(stages);
const time = (at) =>
  new Date(at).toLocaleTimeString("en-GB", { hour12: false });
let live,
  demo = false,
  filter = "all",
  selected = "",
  online = false,
  lastFeed = "",
  lastOptions = "";
let sampleStart = Date.now();
function element(tag, value, cls) {
  const el = document.createElement(tag);
  el.textContent = value;
  if (cls) el.className = cls;
  return el;
}
function details(title, ...paragraphs) {
  $("title").textContent = title;
  $("detail").replaceChildren(
    ...paragraphs.map((p) =>
      element(p.startsWith("/") || p.startsWith("pnpm") ? "code" : "p", p),
    ),
  );
  document.querySelector("dialog").showModal();
}
const usage = "/dev-team Харилцагчийн жагсаалтад нэрээр хайх боломж нэм";
function help() {
  details(
    "Багаар ажиллуулах",
    "Төслийн үндсэн хавтсанд Claude Code-ийг нээгээд хүсэлтээ /dev-team командын ард бичнэ.",
    "pnpm office:claude",
    usage,
    "Ажлыг жижиг даалгаварт хуваана. QA болон ахлах инженер эхний ажлыг зэрэг шалгах үед хөгжүүлэгч дараагийн бие даасан ажлыг эхлүүлнэ. Хоёр шалгалт тэнцвэл PO хүлээн авна. Засварт буцвал хоёуланг нь давтана.",
    "Өрөөг чирж эргүүлнэ. Ширээн дээр дарж үүрэг, даалгавар дээр дарж шалгалт болон хамаарлыг харна.",
    "Claude Code, Codex-ийн сүүлийн 24 цагийн үйлдлийг энэ төслийн локал сессээс уншина. Сүүлийн 2 минутад үйлдэл бүртгэгдвэл идэвхтэй гэж харуулна. Демо горимд жишээ өгөгдөл ашиглана.",
  );
}
function renderFlow(data) {
  const run = data.runs.find((r) => r.id === selected) || data.runs[0];
  const index = run ? order.indexOf(run.stage) : 0;
  const status = (i) =>
    i < index
      ? "passed"
      : run && i === index
        ? run.blocked
          ? "blocked"
          : "current"
        : "";
  const options = JSON.stringify(data.runs.map((r) => [r.id, r.round]));
  if (options !== lastOptions) {
    $("runs").replaceChildren(
      ...data.runs.map(
        (r) =>
          new Option(
            names[r.source] + " · #" + r.id + " · " + r.round + "-р оролдлого",
            r.id,
          ),
      ),
    );
    lastOptions = options;
  }
  $("runs").hidden = !run;
  if (run) $("runs").value = run.id;
  specBoard(run);
  const batch=!!run?.tasks;
  $("tasks").hidden=$("bar").hidden=!batch;
  $("steps").hidden=batch;
  $("flowTitle").textContent=batch?"Даалгаврууд":"Ажлын явц";
  if(batch){
    draw(taskBoard(run,details));
    return;
  }
  $("tasks").replaceChildren();
  for(const desk of document.querySelectorAll("[data-desk]"))desk.querySelector("small").textContent="";
  $("progress").textContent = index + " / 5";
  for (const [i, stage] of order.slice(0, 5).entries()) {
    const step = $("steps").children[i],
      cls = status(i);
    step.className = "step " + cls;
    step.firstChild.textContent = cls === "passed" ? "✓" : i + 1;
    step.lastChild.textContent =
      { passed: "Дууссан", current: "Явагдаж байна", blocked: "Саатсан" }[
        cls
      ] || "Хүлээж байна";
  }
  for (const desk of document.querySelectorAll("[data-desk]")) {
    desk.className = status(order.indexOf(desk.dataset.desk));
    desk.title = stages[desk.dataset.desk][1];
  }
  draw(run && !run.blocked ? [run.stage] : []);
  if (!run)
    $("note").replaceChildren(
      "Claude Code дээр ",
      element("code", "/dev-team"),
      " гэж бичээд хүсэлтээ оруулна уу.",
    );
  else
    $("note").textContent = run.blocked
      ? "Шалгалтыг үргэлжлүүлэхэд шаардлагатай мэдээлэл эсвэл эрх дутуу байна."
      : stages[run.stage][1];
}
function renderFeed(events) {
  const list = events.filter((e) => filter === "all" || e.source === filter);
  const key = JSON.stringify([list, filter]);
  if (key === lastFeed) return;
  lastFeed = key;
  $("feed").replaceChildren(
    ...list.map((event) => {
      const { source, at, id, type, stage, result } = event;
      const row = element("div", "", "event");
      const desc = stage
        ? (event.task ? event.task+(event.round>1?" ×"+event.round:"")+" · " : "")+stages[stage][0] + " · " + results[result]
        : labels[type];
      const timestamp = element("time", time(at));
      timestamp.title = new Date(at).toLocaleString();
      row.append(
        timestamp,
        element("b", names[source], source),
        element("span", desc),
      );
      if (id) row.append(element("small", "#" + id));
      return row;
    }),
  );
  if (!list.length)
    $("feed").append(
      element("p", "Одоогоор үйлдэл бүртгэгдээгүй байна.", "empty"),
    );
}
function render() {
  const data = demo ? demoData(sampleStart) : live;
  $("connection").textContent = demo
    ? "Жишээ өгөгдөл"
    : !online
      ? "Холболт тасарсан"
      : data.errors.length
        ? "Бүртгэл уншихад алдаа гарлаа"
        : "";
  $("connection").classList.toggle(
    "warn",
    demo || !online || !!data?.errors.length,
  );
  if (!data) {
    $("project").textContent = "";
    $("feed").replaceChildren();
    $("runs").hidden = true;
    setWorkers([]);
    renderFlow({ runs: [] });
    lastFeed = "";
    return;
  }
  $("project").textContent = data.project;
  const workers = [];
  for (const source of Object.keys(names)) {
    const event = data.latest[source];
    const active =
      (demo || online) &&
      event &&
      Date.now() - event.at < 120000 &&
      !["end", "stop"].includes(event.type);
    if (active) workers.push(source);
    const btn = $(source);
    btn.classList.toggle("active", !!active);
    const state =
      !demo && !online
        ? "Холболтгүй"
        : data.errors.includes(source)
          ? "Унших боломжгүй"
          : active
            ? "Идэвхтэй"
            : event
              ? "Амарч байна"
              : "Хүлээж байна";
    btn.querySelector("small").replaceChildren(element("i", ""), state);
    btn.title = event
      ? "Сүүлд " + time(event.at) + " · Үйлдлийг шүүх"
      : "Үйлдлийг шүүх";
  }
  setWorkers(workers);
  renderFlow(data);
  renderFeed(data.events);
}
function setFilter(value) {
  filter = value;
  $("feed").scrollTop = 0;
  for (const btn of document.querySelectorAll("[data-filter]"))
    btn.setAttribute("aria-pressed", String(btn.dataset.filter === filter));
  render();
}
function mode(value) {
  if (value && !demo) sampleStart = Date.now();
  demo = value;
  selected = "";
  $("demo").setAttribute("aria-pressed", String(value));
  $("live").setAttribute("aria-pressed", String(!value));
  setFilter("all");
}
for (const [i, stage] of order.slice(0, 5).entries()) {
  const btn = element("button", "", "step");
  btn.append(
    element("b", i + 1),
    element("span", stages[stage][0]),
    element("small", "Хүлээж байна"),
  );
  btn.onclick = () => details(...stages[stage]);
  $("steps").append(btn);
}
for (const desk of document.querySelectorAll("[data-desk]")) {
  desk.dataset.label=desk.textContent;
  desk.prepend(element("i", ""));
  desk.append(element("small",""));
  desk.onclick = () => details(desk.dataset.label, stages[desk.dataset.desk][1], ...(desk.classList.contains("current") && desk.querySelector("small").textContent?[desk.title]:[]));
}
for (const btn of document.querySelectorAll("[data-filter],[data-source]"))
  btn.onclick = () => setFilter(btn.dataset.filter || btn.dataset.source);
$("help").onclick = help;
$("close").onclick = () => document.querySelector("dialog").close();
$("demo").onclick = () => mode(true);
$("live").onclick = () => mode(false);
$("runs").onchange = () => {
  selected = $("runs").value;
  render();
};
$("expand").onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await $("room").requestFullscreen();
};
document.addEventListener("fullscreenchange", () => {
  $("expand").title = document.fullscreenElement ? "Буцаах" : "Томруулах";
  $("expand").setAttribute("aria-label", $("expand").title);
});
if (!document.fullscreenEnabled) $("expand").hidden = true;
async function refresh() {
  try {
    const res = await fetch("/api/state", {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw Error("offline");
    live = await res.json();
    online = true;
  } catch {
    online = false;
  }
  render();
  setTimeout(refresh, 2000);
}
function clock() {
  $("clock").textContent = time(Date.now());
}
clock();
setInterval(clock, 1000);
refresh();
