// HIIT 锁屏通知同步 · Scriptable
// 安装：把本文件放进 iCloud Drive/Scriptable/，脚本名须与 PWA 设置页「脚本名」一致（默认 HIIT-Notify）
// 调用方式（由 PWA 自动发出，无需手动）：
//   scriptable:///run/HIIT-Notify?cmd=sync&t0=<当前阶段开始时间戳>&plan=<阶段表>&back=<PWA地址>
//   scriptable:///run/HIIT-Notify?cmd=cancel&back=<PWA地址>
// plan 每项格式：类型:秒数:周期:组，逗号分隔；类型 p=准备 w=组内训练 r=组间休息 i=运动间歇

const P = args.queryParameters || {};
const dec = v => { try { return decodeURIComponent(v); } catch (e) { return v; } };
const cmd  = dec(P.cmd || "sync");
const back = dec(P.back || "");
const PREFIX = "hiit.";
const THREAD = "hiit-timer";
const TITLE = { p:"准备", w:"组内训练", r:"组间休息", i:"运动间歇" };
const SOUND = { p:"alert", w:"default", r:"event", i:"event" };

async function clearMine() {
  const p = await Notification.allPending();
  const mine = p.filter(n => n.identifier.indexOf(PREFIX) === 0);
  if (mine.length) await Notification.removePending(mine.map(n => n.identifier));
  const d = await Notification.allDelivered();
  const md = d.filter(n => n.identifier.indexOf(PREFIX) === 0);
  if (md.length) await Notification.removeDelivered(md.map(n => n.identifier));
}

await clearMine();

if (cmd !== "cancel") {
  const t0 = Number(P.t0 || (Date.now() + 1500));
  const parts = dec(P.plan || "").split(",").filter(Boolean).map(s => s.split(":"));
  const batch = String(t0);
  let at = t0, count = 0;

  for (let k = 0; k < parts.length; k++) {
    const type = parts[k][0];
    const dur = Number(parts[k][1] || 0);
    const cyc = Number(parts[k][2] || 0);
    const set = Number(parts[k][3] || 0);
    if (at > Date.now() + 300 && count < 60) {
      const n = new Notification();
      n.identifier = PREFIX + batch + "." + k;
      n.title = TITLE[type] || "训练";
      n.subtitle = cyc ? ("第 " + cyc + " 周期" + (set ? " · 第 " + set + " 组" : "")) : "HIIT";
      n.body = dur + " 秒 · 到下一条提示切换";
      n.sound = SOUND[type] || "default";       // 默认 null 为静音，必须显式设置
      n.threadIdentifier = THREAD;              // 通知叠成一组，不刷屏
      n.userInfo = { t0, index:k, type, dur, cycle:cyc, set };
      if (back) n.openURL = back;               // 点通知跳回 PWA
      n.setTriggerDate(new Date(at));
      await n.schedule();
      count++;
    }
    at += dur * 1000;
  }

  if (at > Date.now() + 300 && count < 60) {
    const n = new Notification();
    n.identifier = PREFIX + batch + ".done";
    n.title = "训练完成";
    n.subtitle = "HIIT";
    n.body = "全部周期结束，记得拉伸";
    n.sound = "complete";
    n.threadIdentifier = THREAD;
    if (back) n.openURL = back;
    n.setTriggerDate(new Date(at));
    await n.schedule();
  }
}

Script.complete();
