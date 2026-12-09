/*
 * 中国联通 Cookie 自动抓取 —— Quantumult X 专用
 *
 * 干什么: 联通 App 的请求经过圈 X 时, 把最新会话 Cookie 自动存进 BoxJS,
 *         组件就能自己读到新 ck, 不用再手动抓、手动导, 和原来一样全自动。
 *
 * 为什么原来 dompling 那份抓不到 (已对着它的源码核实):
 *   1. 它的重写只匹配老接口 smartwisdomCommon(New), 新版 App 根本不调这个接口,
 *      重写永远不触发 —— 圈 X 网络活动里显示「重写: 无」就是这个原因;
 *   2. 它抓到后只认 JSESSIONID 才保存, 而新版 App 的会话没有 JSESSIONID、
 *      靠 ecs_token 维持, 就算触发了也会被它丢掉。
 *
 * 触发方式: m.client.10010.com / mxx.client.10010.com 的任意请求 (script-request-header)
 * 存储位置: BoxJS 的两个键都写 —— YaYa_10010.cookie 和 ChinaUnicom.10010v4.cookie
 * 通知: 只有 ecs_token 真的变了 (新登录/新会话) 才弹通知, 平时静默更新
 */

var APP_IDS = ["YaYa_10010", "ChinaUnicom.10010v4"];

function readHeaderCookie() {
  var h = (typeof $request !== "undefined" && $request.headers) || {};
  var c = h.Cookie || h.cookie || "";
  if (!c) {
    for (var k in h) {
      if (String(k).toLowerCase() === "cookie") { c = h[k]; break; }
    }
  }
  return typeof c === "string" ? c : "";
}

function ecsToken(ck) {
  var m = /ecs_token=([^;]+)/.exec(ck || "");
  return m ? m[1] : "";
}

// 按 BoxJS 的存法写: prefs 里以 AppId 为键存一个 JSON, cookie 放在它的 cookie 字段;
// 同时再写一份 @AppId.cookie 的平铺键, 哪种读法都能读到
function writeBoxJS(appId, cookie) {
  var blob = {};
  try { blob = JSON.parse($prefs.valueForKey(appId) || "{}") || {}; } catch (e) { blob = {}; }
  var old = typeof blob.cookie === "string" ? blob.cookie : "";
  blob.cookie = cookie;
  $prefs.setValueForKey(JSON.stringify(blob), appId);
  $prefs.setValueForKey(cookie, "@" + appId + ".cookie");
  return old;
}

var cookie = readHeaderCookie();
if (cookie && (/ecs_token=/.test(cookie) || /PvSessionId=/.test(cookie))) {
  var tokenChanged = false;
  for (var i = 0; i < APP_IDS.length; i++) {
    var old = "";
    try { old = JSON.parse($prefs.valueForKey(APP_IDS[i]) || "{}").cookie || ""; } catch (e) {}
    if (old !== cookie) {
      writeBoxJS(APP_IDS[i], cookie);
      if (ecsToken(old) !== ecsToken(cookie)) tokenChanged = true;
    }
  }
  if (tokenChanged) {
    $notify("中国联通", "Cookie 已更新", "新 ck 已存入 BoxJS, 组件会自动读取");
  }
}
$done({});
