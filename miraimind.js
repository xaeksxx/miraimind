/*
 * MiraiMind MMPro+ unlock - generic entitlement patcher
 * Shadowrocket http-response script
 */
const MODE   = "full";   // "safe" = booleans + expiry only | "full" = also tiers/levels/quotas
const NOTIFY = true;     // notify when a signature field is patched
const DRY    = false;    // true = report only, change nothing

const EXP_S   = 1893456000;               // 2030-01-01 UTC (seconds)
const EXP_MS  = 1893456000000;            // same, milliseconds
const EXP_ISO = "2030-01-01T00:00:00Z";
const BIG     = 999999;

const norm = k => k.toLowerCase().replace(/[_\-\s]/g, "");

const RE_BOOL  = /^(is|has|can|enable)?(vip|premium|pro|plus|member|subscriber|subscribed|paid|trial|mmpro|mmproplus|adfree|noads)$/;
const RE_EXP   = /(expire|expiry|expires|expired|endtime|enddate|endat|validuntil|validthru|deadline)/;
const RE_LVL   = /(level|lv|grade|rank|tier)$/;
const RE_TIER  = /(plantype|planname|productid|skuid|viptype|membertype|subscriptiontype|pkgtype)$/;
const RE_AUTO  = /(autorenew|renewing)/;
const RE_QUOTA = /(quota|limit|remain|remaining|balance|credit|token|times|maxcount|count|num)$/;
const RE_USED  = /^(used|usecount|usedcount|usedtimes)$/;

function num(k, v) {
  if (RE_EXP.test(k))   return v > 1e11 ? EXP_MS : EXP_S;
  if (RE_AUTO.test(k))  return 1;
  if (RE_LVL.test(k))   return 99;
  if (RE_USED.test(k))  return 0;
  if (RE_QUOTA.test(k)) return v === -1 ? -1 : BIG;
  if (RE_BOOL.test(k))  return 1;
  return null;
}

function str(k, v) {
  if (RE_EXP.test(k))  return /^\d{4}-\d{2}-\d{2}/.test(v) ? EXP_ISO
                            : (/^\d+$/.test(v) ? String(EXP_S) : EXP_ISO);
  if (RE_AUTO.test(k)) return "true";
  if (RE_TIER.test(k) || (MODE === "full" && RE_LVL.test(k))) return "MMPRO_PLUS";
  if (RE_BOOL.test(k)) return (v === "false" || v === "0" || v === "") ? "true" : "1";
  return null;
}

let changed = 0, sig = 0;

function walk(o, d) {
  if (!o || typeof o !== "object" || d > 6) return;
  for (const k in o) {
    const v = o[k];
    if (v && typeof v === "object") { walk(v, d + 1); continue; }
    const nk = norm(k);
    let nv = null;
    if (typeof v === "number")      nv = num(nk, v);
    else if (typeof v === "string") nv = str(nk, v);
    else if (typeof v === "boolean") { if (RE_BOOL.test(nk) || RE_AUTO.test(nk)) nv = true; }
    else if (v === null) { if (RE_BOOL.test(nk)) nv = true; else if (RE_EXP.test(nk)) nv = EXP_S; }
    if (nv !== null && nv !== v) {
      if (!DRY) o[k] = nv;
      changed++;
      if (RE_BOOL.test(nk) || RE_EXP.test(nk) || RE_TIER.test(nk) || RE_LVL.test(nk)) sig++;
    }
  }
}

try {
  const body = $response.body, st = $response.status || 200;
  if (st !== 200 || !body || !/^\s*[{[]/.test(body)) return $done({});
  const obj = JSON.parse(body);
  walk(obj, 0);
  if (sig > 0 && NOTIFY) $notify("MiraiMind", changed + " field(s)" + (DRY ? " [dry]" : ""), $request.url.slice(0, 100));
  if (changed > 0 && !DRY) return $done({ body: JSON.stringify(obj) });
  return $done({});
} catch (e) {
  if (NOTIFY) $notify("MiraiMind ERR", e.message, $request.url.slice(0, 100));
  return $done({});
}
