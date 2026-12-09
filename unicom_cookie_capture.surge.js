/*
 * 中国联通 Cookie 自动抓取 —— Surge 版（由圈 X 版移植，逻辑与存储键完全一致）
 *
 * 干什么: 联通 App 的请求经过 Surge 时, 把最新会话 Cookie 自动存进 BoxJS,
 *         组件就能自己读到新 ck, 不用再手动抓、手动导, 和原来一样全自动。
 *
 * 触发方式: m.client.10010.com / mxx.client.10010.com 的任意请求 (http-request)
 * 存储位置: BoxJS 的两个键都写 —— YaYa_10010.cookie 和 ChinaUnicom.10010v4.cookie
 * 通知: 只有 ecs_token 真的变了 (新登录/新会话) 才弹通知, 平时静默更新
 *
 * 移植说明: $prefs.valueForKey -> $persistentStore.read
 *           $prefs.setValueForKey(v,k) -> $persistentStore.write(v,k)
 *           $notify -> $notification.post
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

// 按 BoxJS 的存法写: 以 AppId 为键存一个 JSON, cookie 放在它的 cookie 字段;
// 同时再写一份 @AppId.cookie 的平铺键, 哪种读法都能读到
function writeBoxJS(appId, cookie) {
  var blob = {};
  try { blob = JSON.parse($persistentStore.read(appId) || "{}") || {}; } catch (e) { blob = {}; }
  var old = typeof blob.cookie === "string" ? blob.cookie : "";
  blob.cookie = cookie;
  $persistentStore.write(JSON.stringify(blob), appId);
  $persistentStore.write(cookie, "@" + appId + ".cookie");
  return old;
}

var cookie = readHeaderCookie();
if (cookie && (/ecs_token=/.test(cookie) || /PvSessionId=/.test(cookie))) {
  var tokenChanged = false;
  for (var i = 0; i < APP_IDS.length; i++) {
    var old = "";
    try { old = JSON.parse($persistentStore.read(APP_IDS[i]) || "{}").cookie || ""; } catch (e) {}
    if (old !== cookie) {
      writeBoxJS(APP_IDS[i], cookie);
      if (ecsToken(old) !== ecsToken(cookie)) tokenChanged = true;
    }
  }
  if (tokenChanged) {
    $notification.post("中国联通", "Cookie 已更新", "新 ck 已存入 BoxJS, 组件会自动读取");
  }
}
$done({});
