/*
 * 中国联通 自动签到 —— 圈 X / 小火箭版（源自 Todd-Zhangt 的圈 X 版，逻辑一致）
 *
 * 模式1（抓包）: activity.10010.com 的请求经过时保存 Cookie（http-request 触发）
 * 模式2（签到）: 每天 08:30 由 cron 触发, 用存好的 Cookie 调签到接口
 *
 * 存储键: unicom_cookie_v1（本脚本自用, 与小组件的 BoxJS 键互不干扰）
 */

var NAME = "中国联通签到";
var STORE_KEY = "unicom_cookie_v1";
var SIGN_URL = "https://activity.10010.com/sixPalaceGridTurntableLottery/signin/daySign";

// ---- 模式1: 抓包时自动保存 Cookie ----
if (typeof $request !== "undefined" && $request) {
  var hdrs = $request.headers || {};
  var ck = "";
  Object.keys(hdrs).forEach(function (k) {
    if (k.toLowerCase() === "cookie") ck = hdrs[k];
  });
  if (ck) {
    $prefs.setValueForKey(ck, STORE_KEY);
    $notify(NAME, "Cookie 已保存", "下次任务运行将自动使用新 Cookie");
  }
  $done({});
} else {
  // ---- 模式2: 定时运行签到 ----
  var cookie = $prefs.valueForKey(STORE_KEY) || "";
  if (!cookie) {
    $notify(NAME, "请先抓包", "打开联通 App 进入积分界面触发一次请求");
    $done();
  } else {
    var req = {
      url: SIGN_URL,
      method: "POST",
      headers: {
        Host: "activity.10010.com",
        Accept: "application/json, text/plain, */*",
        "Content-Type": "application/x-www-form-urlencoded",
        Origin: "https://img.client.10010.com",
        Referer: "https://img.client.10010.com/",
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) " +
          "AppleWebKit/605.1.15 (KHTML, like Gecko) " +
          "unicom{version:iphone_c@12.1000};ltst;OSVersion/26.4.2",
        Cookie: <redacted>
      },
      body: "shareCl=&shareCode=",
    };
    $task.fetch(req).then(
      function (resp) {
        try {
          var d = JSON.parse(resp.body || "{}");
          if (d.code === "0000") {
            var info = d.data || {};
            $notify(NAME, info.statusDesc || "签到成功", info.redSignMessage || "");
          } else {
            $notify(NAME, "签到失败", "code=" + d.code + " " + (d.desc || ""));
          }
        } catch (e) {
          $notify(NAME, "解析失败", String(resp.body || "").slice(0, 80));
        }
        $done();
      },
      function (err) {
        $notify(NAME, "网络错误", JSON.stringify(err));
        $done();
      }
    );
  }
}
