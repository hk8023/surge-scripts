/*
 * 中国联通 自动签到 —— Surge 版（由 Todd-Zhangt 的圈 X 版移植，逻辑一致）
 *
 * 模式1（抓包）: activity.10010.com 的请求经过 Surge 时保存 Cookie（http-request 触发）
 * 模式2（签到）: 每天 08:30 由 Surge cron 触发, 用存好的 Cookie 调签到接口
 *
 * 移植说明: $prefs -> $persistentStore, $task.fetch -> $httpClient.post, $notify -> $notification.post
 * 存储键与原版相同: unicom_cookie_v1（本脚本自用, 与小组件的 BoxJS 键互不干扰）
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
    $persistentStore.write(ck, STORE_KEY);
    $notification.post(NAME, "Cookie 已保存", "下次任务运行将自动使用新 Cookie");
  }
  $done({});
} else {
  // ---- 模式2: 定时运行签到 ----
  var cookie = $persistentStore.read(STORE_KEY) || "";
  if (!cookie) {
    $notification.post(NAME, "请先抓包", "打开联通 App 进入积分界面触发一次请求");
    $done();
  } else {
    $httpClient.post(
      {
        url: SIGN_URL,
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
          Cookie: cookie,
        },
        body: "shareCl=&shareCode=",
      },
      function (error, response, data) {
        if (error) {
          $notification.post(NAME, "网络错误", String(error));
          $done();
          return;
        }
        try {
          var d = JSON.parse(data || "{}");
          if (d.code === "0000") {
            var info = d.data || {};
            $notification.post(NAME, info.statusDesc || "签到成功", info.redSignMessage || "");
          } else {
            $notification.post(NAME, "签到失败", "code=" + d.code + " " + (d.desc || ""));
          }
        } catch (e) {
          $notification.post(NAME, "解析失败", String(data || "").slice(0, 80));
        }
        $done();
      }
    );
  }
}
