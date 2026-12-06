var key = "mm_hosts";
var s = $persistentStore.read(key) || "";
var h = $request.url.replace(/^https?:\/\/([^\/?#]+).*$/, "$1");
if (s.indexOf("|" + h + "|") < 0) {
  $persistentStore.write(s + "|" + h + "|", key);
  $notify("MM host", h, $request.url.slice(0, 120));
}
$done({});
