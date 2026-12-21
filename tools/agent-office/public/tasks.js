const $=id=>document.getElementById(id);
const roles={dev:"Dev",qa:"QA",review:"Senior",po:"PO"};
const taskState={queued:"Дараалалд",dev:"Хөгжүүлж байна",checks:"Шалгаж байна",po:"PO шалгаж байна",done:"Батлагдсан"};
const stateNames={passed:"Дууссан",current:"Ажиллаж байна",blocked:"Саатсан",waiting:"Хүлээж байна"};
function status(t,role){
  if(t.stage==="queued")return "waiting";
  if(t.stage==="done")return "passed";
  if(t.stage==="checks"&&(role==="qa"||role==="review"))
    return ({pending:"current",blocked:"blocked",pass:"passed"})[t[role]];
  if(t.stage===role)return t.blocked?"blocked":"current";
  return role==="dev"||t.stage==="po"?"passed":"waiting";
}
const node=(type,text,css="")=>{
  const el=document.createElement(type);
  el.textContent=text;
  el.className=css;
  return el;
};
let lastRender="";
export function taskBoard(run,details){
  const tasks=run.tasks;
  const key=JSON.stringify([run.id,run.stage,run.blocked,tasks]);
  const active=[];
  for(const desk of document.querySelectorAll("[data-desk]")){
    const role=desk.dataset.desk;
    const assigned=tasks.filter(t=>status(t,role)==="current");
    const final=role==="po"&&run.stage==="po";
    const working=assigned.length>0||(final&&!run.blocked);
    const paused=tasks.some(t=>status(t,role)==="blocked")||(final&&run.blocked);
    if(working)active.push(role);
    desk.className=working?"current":paused?"blocked":run.stage==="done"?"passed":"";
    desk.querySelector("small").textContent=assigned.length?assigned[0].id+(assigned.length>1?" +"+(assigned.length-1):""):final?"Нийт":"";
    desk.title=assigned.map(t=>t.id+" · "+t.title).join("\n")||desk.dataset.label;
  }
  if(lastRender===key&&$("tasks").childElementCount)return active;
  lastRender=key;
  const done=tasks.filter(t=>t.stage==="done").length;
  $("progress").textContent=done+" / "+tasks.length;
  $("bar").value=done/tasks.length;
  const oldTop=$("tasks").scrollTop;
  const focused=document.activeElement?.dataset.task;
  const rows=tasks.map(t=>{
    const row=node("button","","task "+(t.blocked?"blocked":t.stage));
    row.dataset.task=t.id;
    const title=node("span","","task-title");
    title.append(node("b",t.id),node("strong",t.title));
    if(t.round>1)title.append(node("em","×"+t.round));
    const chips=node("span","","chips");
    const info=[];
    for(const [role,name] of Object.entries(roles)){
      const state=status(t,role);
      const line=name+" · "+stateNames[state];
      const chip=node("span",(state==="passed"?"✓ ":state==="blocked"?"Ⅱ ":"")+name,state);
      chip.title=line;
      chip.setAttribute("aria-label",line);
      chips.append(chip);
      info.push(line);
    }
    row.append(title,chips);
    const wait=t.depends.filter(ref=>tasks.find(other=>other.id===ref)?.stage!=="done");
    const text=wait.length?wait.join(", ")+" дуусахыг хүлээж байна":t.blocked?"Саатсан":taskState[t.stage];
    if(wait.length||t.blocked||t.stage==="queued")row.append(node("small",text));
    row.onclick=()=>details(t.id+" · "+t.title,text+" · "+t.round+"-р оролдлого",...info,...(t.depends.length?["Хамаарал · "+t.depends.join(", ")]:[]));
    return row;
  });
  $("tasks").replaceChildren(...rows);
  $("tasks").scrollTop=oldTop;
  if(focused)rows.find(row=>row.dataset.task===focused)?.focus({preventScroll:true});
  $("note").textContent=run.blocked?"Нэгдсэн ажил саатсан.":run.stage==="brief"?"Хүсэлт ба шалгуурыг тодорхойлж байна.":run.stage==="po"?"Бүх даалгавар тэнцсэн. Нэгдсэн шалгалт ба PO баталгааг хүлээж байна.":run.stage==="done"?"Бүх даалгавар, нэгдсэн шалгалт батлагдсан.":active.length?active.map(r=>roles[r]).join(" · ")+" ажиллаж байна.":"Саатсан даалгаврыг үргэлжлүүлэхийг хүлээж байна.";
  return active;
}

const specText={working:"Ажиллаж байна",done:"Дууссан",failed:"Алдаатай",blocked:"Саатсан"};
export function specBoard(run){
  const specs=run?.specs||{};
  for(const el of document.querySelectorAll("[data-spec]")){
    const state=specs[el.dataset.spec]||"";
    el.className=state;
    el.querySelector("small").textContent=specText[state]||"Хүлээгдэж байна";
  }
  for(const el of document.querySelectorAll("[data-spec3d]"))el.className="speclabel "+(specs[el.dataset.spec3d]||"");
  window.dispatchEvent(new CustomEvent("specs",{detail:specs}));
}
// A repeatable, local simulation. No tracker writes or external requests.
export function demoData(start){
  const at=Date.now(),tick=Math.floor((at-start)/5400)%9;
  const tasks=["Хайлтын шүүлтүүр","Гар утасны цэс","Хичээлийн явц","Нэгдсэн шалгалт"].map((title,i)=>({
    title,id:"T"+(i+1),round:1,stage:"queued",depends:i===3?["T1","T2","T3"]:[],qa:"pending",review:"pending",blocked:false,
  }));
  const history=[];
  function event(i,stage){
    history.unshift({source:"claude",task:tasks[i]?.id,stage,result:"pass",at:start+Math.floor((at-start)/48600)*48600+tick*5400+history.length-100,id:"demo"});
  }
  function phase(i,name,qa="pending",review="pending"){
    const t=tasks[i];t.stage=name;
    if(name==="queued"||name==="dev")return;
    event(i,"dev");
    t.qa=name==="checks"?qa:"pass";t.review=name==="checks"?review:"pass";
    if(t.qa==="pass")event(i,"qa");
    if(t.review==="pass")event(i,"review");
    if(name==="done")event(i,"po");
  }
  phase(0,["checks","checks","po","done","done","done","done","done","done"][tick],tick===1?"pass":"pending");
  phase(1,["dev","dev","checks","po","done","done","done","done","done"][tick]);
  phase(2,["queued","queued","dev","checks","po","done","done","done","done"][tick]);
  phase(3,["queued","queued","queued","queued","queued","dev","checks","po","done"][tick]);
  const codex={at:at-1800,source:"codex",type:"command"};
  const run={id:"demo",source:"claude",stage:tick===8?"done":"dev",round:1,at,tasks};
  if(tick===8)event(-1,"po");
  return {project:"Демо төсөл",runs:[run],events:[...history,codex].sort((a,b)=>b.at-a.at),latest:{claude:history[0],codex},errors:[]};
}
