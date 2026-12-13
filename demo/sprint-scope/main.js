(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // ../../preview/dashboardsBridgeMock.js
  var dashboardsBridgeMock_exports = {};
  __export(dashboardsBridgeMock_exports, {
    lastSaved: () => lastSaved,
    widget: () => widget,
    widgetEdit: () => widgetEdit
  });
  var saved, listeners, widgetEdit, widget, lastSaved;
  var init_dashboardsBridgeMock = __esm({
    "../../preview/dashboardsBridgeMock.js"() {
      saved = null;
      listeners = [];
      widgetEdit = {
        onProductSave: async (fn) => listeners.push(fn),
        onSaveError: (fn) => listeners.push(fn),
        updateConfig: async (config2) => {
          saved = config2;
          console.log("[preview] widgetEdit.updateConfig", config2);
          const out = document.createElement("pre");
          out.id = "updateConfig";
          out.textContent = `updateConfig(${JSON.stringify(config2)})`;
          document.body.appendChild(out);
        }
      };
      widget = {
        setPreviewConfig: (config2) => console.log("[preview] widget.setPreviewConfig", config2)
      };
      lastSaved = () => saved;
    }
  });

  // ../../test/support/fixtures.js
  var NOW = Date.parse("2026-10-03T12:00:00Z");
  var POINTS_FIELD = "customfield_10016";
  var SPRINT_FIELD = "customfield_10020";
  var jt = (iso2) => iso2.replace(/Z$/, ".000+0000");
  var STATUSES = [
    { id: "1", name: "To Do", statusCategory: { key: "new", name: "To Do" } },
    { id: "3", name: "In Progress", statusCategory: { key: "indeterminate", name: "In Progress" } },
    { id: "5", name: "Done", statusCategory: { key: "done", name: "Done" } },
    { id: "6", name: "Reopened", statusCategory: { key: "new", name: "To Do" } }
  ];
  var FIELDS = [
    { id: "summary", name: "Summary", schema: { type: "string" } },
    { id: POINTS_FIELD, name: "Story point estimate", schema: { type: "number", customId: 10016 } },
    { id: "customfield_10099", name: "Story Points", schema: { type: "string", customId: 10099 } },
    // a decoy: text field with the legacy name
    { id: SPRINT_FIELD, name: "Sprint", schema: { type: "array", custom: "com.pyxis.greenhopper.jira:gh-sprint", customId: 10020 } },
    { id: "timeoriginalestimate", name: "Original estimate", schema: { type: "number" } }
  ];
  var author = (name) => ({ displayName: name });
  var historyId = 1e3;
  var history = (at, items, by = "Dana Levi") => ({ id: String(historyId++), created: jt(at), author: author(by), items });
  var hSprint = (at, from, to, by) => history(at, [{ field: "Sprint", fieldtype: "custom", fieldId: SPRINT_FIELD, from, to, fromString: from, toString: to }], by);
  var hPoints = (at, from, to, by) => history(at, [{ field: "Story point estimate", fieldtype: "custom", fieldId: POINTS_FIELD, from: null, to: null, fromString: from, toString: to }], by);
  var hStatus = (at, from, to, by) => {
    const name = (id) => STATUSES.find((s) => s.id === id).name;
    return history(at, [{ field: "status", fieldtype: "jira", fieldId: "status", from, to, fromString: name(from), toString: name(to) }], by);
  };
  function rawIssue({
    key,
    summary,
    type = "Story",
    priority = "Medium",
    status = "1",
    created,
    resolved = null,
    updated = null,
    categoryChanged = null,
    assignee = "Dana Levi",
    points = null,
    estimateSec = null,
    spentSec = null,
    labels = [],
    sprints = [],
    histories = []
  }) {
    const st = STATUSES.find((s) => s.id === status);
    const sorted = [...histories].sort((a, b) => Date.parse(a.created) - Date.parse(b.created));
    const lastTouch = [created, resolved, ...sorted.map((h) => h.created.replace(".000+0000", "Z"))].filter(Boolean).sort().pop();
    return {
      key,
      _sprints: sprints,
      fields: {
        summary: summary || `Issue ${key}`,
        issuetype: { name: type },
        priority: priority ? { name: priority } : null,
        status: { id: st.id, name: st.name, statusCategory: st.statusCategory },
        assignee: assignee ? author(assignee) : null,
        created: jt(created),
        resolutiondate: resolved ? jt(resolved) : null,
        // When the issue last changed status category: for Done work, the moment it became Done (Jira sends this field on every issue).
        statuscategorychangedate: jt(categoryChanged || (st.statusCategory.key === "done" ? resolved || created : created)),
        updated: jt(updated || lastTouch),
        labels,
        timeoriginalestimate: estimateSec,
        timespent: spentSec,
        [POINTS_FIELD]: points
      },
      changelog: { histories: sorted }
    };
  }
  var baseData = () => ({
    fields: FIELDS,
    statuses: STATUSES,
    boards: [
      { id: 7, name: "ACME Scrum", type: "scrum", location: { projectName: "Acme" } },
      { id: 8, name: "Ops Kanban", type: "kanban", location: { projectName: "Ops" } }
    ],
    sprintsByBoard: {},
    boardFilter: { 7: "100", 8: "101" },
    filters: { 100: { id: "100", jql: "project = ACME ORDER BY Rank ASC" }, 101: { id: "101", jql: "project = OPS" } },
    issues: []
  });

  // ../../test/support/fakeJira.js
  var JSON_HEADERS = {};
  var route = (strings, ...vals) => strings.reduce((acc, s, i) => acc + s + (i < vals.length ? encodeURIComponent(String(vals[i])) : ""), "");
  var SUBTASK_FN = /^issuetype\s+not\s+in\s+subTaskIssueTypes\(\)/i;
  function tokenize(s) {
    const out = [];
    let i = 0;
    while (i < s.length) {
      if (/\s/.test(s[i])) {
        i++;
        continue;
      }
      const fn = SUBTASK_FN.exec(s.slice(i));
      if (fn) {
        out.push({ clause: fn[0] });
        i += fn[0].length;
        continue;
      }
      if (s[i] === "(" || s[i] === ")") {
        out.push(s[i++]);
        continue;
      }
      const kw = /^(AND|OR)\b/i.exec(s.slice(i));
      if (kw) {
        out.push(kw[1].toUpperCase());
        i += kw[0].length;
        continue;
      }
      let j = i;
      while (j < s.length && s[j] !== "(" && s[j] !== ")" && !/^\s+(AND|OR)\s/i.test(s.slice(j))) j++;
      out.push({ clause: s.slice(i, j).trim() });
      i = j;
    }
    return out;
  }
  var unquote = (v) => v.trim().replace(/^"(.*)"$/, "$1");
  var REL = /^-(\d+)([mhd])$/;
  var UNIT_MS = { m: 6e4, h: 36e5, d: 864e5 };
  var dateMs = (v, nowMs) => {
    const rel = REL.exec(v);
    return rel ? nowMs - Number(rel[1]) * UNIT_MS[rel[2]] : Date.parse(v.replace(/\//g, "-") + "T00:00:00Z");
  };
  function clausePredicate(clause, nowMs) {
    if (SUBTASK_FN.test(clause)) return (i) => i.fields.issuetype.name !== "Sub-task";
    const empty = /^(\w+)\s+is\s+EMPTY$/i.exec(clause);
    if (empty) {
      if (empty[1].toLowerCase() === "sprint") return (i) => i._sprints.length === 0;
      if (empty[1].toLowerCase() === "resolution") return (i) => !i.fields.resolutiondate;
      throw new Error(`FakeJira: unsupported JQL clause: ${clause}`);
    }
    const m = /^(\w+)\s*(=|!=|>=|<=|>|<)\s*(.+)$/.exec(clause);
    if (!m) throw new Error(`FakeJira: cannot parse JQL clause: ${clause}`);
    const field = m[1].toLowerCase();
    const op = m[2];
    const val = unquote(m[3]);
    const cmp = (a, b) => op === "=" ? a === b : op === "!=" ? a !== b : op === ">=" ? a >= b : op === "<=" ? a <= b : op === ">" ? a > b : a < b;
    switch (field) {
      // Like Jira Cloud (measured 3 Oct 2026): `sprint != N` does not match an issue that has no sprint at all.
      case "sprint":
        return (i) => op === "!=" ? i._sprints.length > 0 && !i._sprints.includes(val) : cmp(i._sprints.includes(val), true);
      case "issuetype":
        return (i) => cmp(i.fields.issuetype.name.toLowerCase(), val.toLowerCase());
      case "statuscategory":
        return (i) => cmp(i.fields.status.statusCategory.name.toLowerCase(), val.toLowerCase());
      case "project":
        return (i) => cmp(i.key.split("-")[0], val);
      case "labels":
        return (i) => cmp(i.fields.labels.includes(val), true);
      case "resolution":
        return (i) => val.toUpperCase() === "EMPTY" ? cmp(!i.fields.resolutiondate, true) : false;
      case "resolved":
      case "created":
      case "statuscategorychangeddate":
      case "updated": {
        const key = field === "resolved" ? "resolutiondate" : field === "statuscategorychangeddate" ? "statuscategorychangedate" : field;
        return (i) => {
          const v = i.fields[key];
          return v != null && cmp(Date.parse(v), dateMs(val, nowMs));
        };
      }
      default:
        throw new Error(`FakeJira: unsupported JQL clause: ${clause}`);
    }
  }
  function parseJql(jql, nowMs) {
    const tokens = tokenize(jql.replace(/\border\s+by\b[\s\S]*$/i, ""));
    let p = 0;
    const atom = () => {
      const t3 = tokens[p++];
      if (t3 === "(") {
        const e = or();
        if (tokens[p++] !== ")") throw new Error("FakeJira: unbalanced JQL");
        return e;
      }
      if (t3 && t3.clause) return clausePredicate(t3.clause, nowMs);
      throw new Error(`FakeJira: unexpected JQL token ${JSON.stringify(t3)}`);
    };
    const and = () => {
      let l = atom();
      while (tokens[p] === "AND") {
        p++;
        const a = l;
        const r = atom();
        l = (i) => a(i) && r(i);
      }
      return l;
    };
    const or = () => {
      let l = and();
      while (tokens[p] === "OR") {
        p++;
        const a = l;
        const r = and();
        l = (i) => a(i) || r(i);
      }
      return l;
    };
    const pred = or();
    if (p !== tokens.length) throw new Error(`FakeJira: trailing JQL near token ${p}`);
    return pred;
  }
  function makeFakeJira(data, opts = {}) {
    const calls = [];
    let limited = false;
    const reply = (status, body, headers = JSON_HEADERS) => ({ ok: status >= 200 && status < 300, status, headers, json: async () => body });
    const stripped = (issue, withChangelog) => {
      const { _sprints, changelog, ...rest } = issue;
      if (!withChangelog) return rest;
      const cap = opts.embeddedChangelogLimit ?? 40;
      const newestFirst = [...changelog.histories].reverse();
      const histories = newestFirst.slice(0, cap);
      return { ...rest, changelog: { startAt: 0, maxResults: histories.length, total: changelog.histories.length, histories } };
    };
    async function requestJira(path) {
      const url = new URL(path, "http://fake.jira");
      const p = url.pathname;
      const q = url.searchParams;
      calls.push(p + (url.search || ""));
      if (opts.tick) opts.tick();
      if (opts.limit429) {
        const headers = { "ratelimit-reason": opts.limit429.reason, "retry-after": opts.limit429.retryAfter == null ? null : String(opts.limit429.retryAfter) };
        return reply(429, { errorMessages: ["rate limited"] }, { get: (n) => headers[n.toLowerCase()] ?? null });
      }
      if (opts.rateLimitOnce && !limited) {
        limited = true;
        return reply(429, { errorMessages: ["rate limited"] }, { get: (n) => n.toLowerCase() === "retry-after" ? "1" : null });
      }
      for (const [prefix, status] of Object.entries(opts.fail || {})) if (p.startsWith(prefix)) return reply(status, { errorMessages: [`forced ${status}`] });
      if (p === "/rest/api/3/field") return reply(200, data.fields);
      if (p === "/rest/api/3/status") return reply(200, data.statuses);
      if (p === "/rest/api/3/search/jql") {
        const pred = parseJql(q.get("jql") || "", opts.now ? opts.now() : NOW);
        const matched = data.issues.filter(pred);
        const max = Number(q.get("maxResults") || 50);
        const from = Number(q.get("nextPageToken") || 0);
        const page = matched.slice(from, from + max);
        const withLog = (q.get("expand") || "").includes("changelog");
        const body = { issues: page.map((i) => stripped(i, withLog)) };
        if (page.length === max) body.nextPageToken = String(from + max);
        body.isLast = !body.nextPageToken;
        return reply(200, body);
      }
      let m = /^\/rest\/api\/3\/issue\/([^/]+)\/changelog$/.exec(p);
      if (m) {
        const issue = data.issues.find((i) => i.key === m[1]);
        if (!issue) return reply(404, { errorMessages: ["Issue does not exist"] });
        const start = Number(q.get("startAt") || 0);
        const max = Number(q.get("maxResults") || 100);
        const values = issue.changelog.histories.slice(start, start + max);
        return reply(200, { startAt: start, maxResults: max, total: issue.changelog.histories.length, isLast: start + max >= issue.changelog.histories.length, values });
      }
      m = /^\/rest\/api\/3\/filter\/(\d+)$/.exec(p);
      if (m) return data.filters[m[1]] ? reply(200, data.filters[m[1]]) : reply(404, { errorMessages: ["Filter not found"] });
      if (p === "/rest/agile/1.0/board") {
        const name = (q.get("name") || "").toLowerCase();
        const list = data.boards.filter((b) => b.name.toLowerCase().includes(name));
        const start = Number(q.get("startAt") || 0);
        const max = Number(q.get("maxResults") || 50);
        return reply(200, { startAt: start, maxResults: max, isLast: start + max >= list.length, values: list.slice(start, start + max) });
      }
      m = /^\/rest\/agile\/1\.0\/board\/(\d+)\/sprint$/.exec(p);
      if (m) {
        const all = data.sprintsByBoard[m[1]];
        if (!all) return reply(400, { errorMessages: ["The board does not support sprints"] });
        const states = (q.get("state") || "").split(",").filter(Boolean);
        const list = all.filter((s) => !states.length || states.includes(s.state));
        const start = Number(q.get("startAt") || 0);
        const max = Number(q.get("maxResults") || 50);
        return reply(200, { startAt: start, maxResults: max, isLast: start + max >= list.length, values: list.slice(start, start + max) });
      }
      m = /^\/rest\/agile\/1\.0\/board\/(\d+)\/configuration$/.exec(p);
      if (m) {
        if (!data.boardFilter[m[1]]) return reply(404, { errorMessages: ["Board not found"] });
        const est = data.boardEstimation && data.boardEstimation[m[1]];
        return reply(200, { id: Number(m[1]), filter: { id: data.boardFilter[m[1]] }, ...est ? { estimation: { type: "field", field: { fieldId: est, displayName: "Estimate" } } } : {} });
      }
      m = /^\/rest\/agile\/1\.0\/sprint\/(\d+)$/.exec(p);
      if (m) {
        const s = Object.values(data.sprintsByBoard).flat().find((x) => String(x.id) === m[1]);
        return s ? reply(200, s) : reply(404, { errorMessages: ["Sprint does not exist"] });
      }
      return reply(404, { errorMessages: [`FakeJira: no route for ${p}`] });
    }
    return { requestJira, route, calls };
  }

  // ../../shared/util.js
  var DAY = 864e5;
  function ts(v) {
    if (v == null || v === "") return null;
    if (typeof v === "number") return v;
    let t3 = Date.parse(v);
    if (Number.isNaN(t3)) t3 = Date.parse(String(v).replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
    return Number.isNaN(t3) ? null : t3;
  }
  var dayKey = (ms) => new Date(ms).toISOString().slice(0, 10);
  var startOfDay = (ms) => Math.floor(ms / DAY) * DAY;
  function dayRange(values) {
    const t3 = values.filter((v) => Number.isFinite(v));
    return t3.length ? { from: dayKey(Math.min(...t3)), to: dayKey(Math.max(...t3)) } : null;
  }
  var round1 = (n) => Math.round(n * 10) / 10;
  var round2 = (n) => Math.round(n * 100) / 100;
  function percentile(arr, p) {
    if (!arr.length) return null;
    const s = [...arr].sort((a, b) => a - b);
    if (s.length === 1) return s[0];
    const idx = p / 100 * (s.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return s[lo] + (s[hi] - s[lo]) * (idx - lo);
  }
  var median = (arr) => percentile(arr, 50);
  function parseIdList(s) {
    if (s == null || s === "") return [];
    return String(s).split(/[,\s]+/).filter(Boolean);
  }
  function groupBy(arr, fn) {
    const m = /* @__PURE__ */ new Map();
    for (const x of arr) {
      const k = fn(x);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(x);
    }
    return m;
  }
  var clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  // ../../shared/normalize.js
  var POINT_NAMES = ["story point estimate", "story points"];
  function pointsFieldIds(fields) {
    const list = fields || [];
    const byType = typedPoints(list);
    return byType.length ? byType : namedPoints(list);
  }
  function pointsFieldIdsAny(fields) {
    const list = fields || [];
    return [.../* @__PURE__ */ new Set([...typedPoints(list), ...namedPoints(list)])];
  }
  var typedPoints = (list) => list.filter((f) => f.schema && /jsw-story-points$/.test(f.schema.custom || "")).map((f) => f.id);
  var namedPoints = (list) => list.filter((f) => POINT_NAMES.includes(String(f.name || "").toLowerCase()) && (!f.schema || f.schema.type === "number")).map((f) => f.id);
  function sprintFieldId(fields) {
    const f = (fields || []).find((x) => x.schema && /gh-sprint$/.test(x.schema.custom || ""));
    return f ? f.id : null;
  }
  function firstNumber(fields, ids) {
    for (const id of ids) {
      const v = fields[id];
      if (typeof v === "number") return v;
    }
    return null;
  }
  function normalizeHistories(histories) {
    return (histories || []).map((h) => ({
      at: ts(h.created),
      author: h.author && h.author.displayName || null,
      items: (h.items || []).map((i) => ({
        field: i.field,
        fieldId: i.fieldId || null,
        from: i.from == null ? null : String(i.from),
        to: i.to == null ? null : String(i.to),
        fromString: i.fromString || null,
        // `i.toString` alone would resolve to Object.prototype.toString when the key is absent.
        toString: Object.hasOwn(i, "toString") && i.toString || null
      }))
    })).filter((h) => h.at != null).sort((a, b) => a.at - b.at);
  }
  function normalizeIssue(raw2, { pointsIds = [] } = {}) {
    const f = raw2.fields || {};
    const histories = raw2.changelog && raw2.changelog.histories || [];
    const changelog = normalizeHistories(histories);
    const cl = raw2.changelog || {};
    const changelogTruncated = !!(cl.total > histories.length);
    const statusCategory = f.status && f.status.statusCategory && f.status.statusCategory.key || null;
    return {
      key: raw2.key,
      summary: f.summary || "",
      type: f.issuetype && f.issuetype.name || null,
      priority: f.priority && f.priority.name || null,
      status: f.status && f.status.name || null,
      statusId: f.status && f.status.id || null,
      statusCategory,
      assignee: f.assignee && f.assignee.displayName || null,
      created: ts(f.created),
      // A Done issue in a workflow that never sets Resolution has no resolution date (seen on a real site: Done issues with
      // resolutiondate null): Jira's "status category changed" date, the moment it became Done, stands in for it.
      resolved: ts(f.resolutiondate) ?? (statusCategory === "done" ? ts(f.statuscategorychangedate) : null),
      points: firstNumber(f, pointsIds),
      estimateSec: typeof f.timeoriginalestimate === "number" ? f.timeoriginalestimate : null,
      spentSec: typeof f.timespent === "number" ? f.timespent : null,
      changelog,
      changelogTruncated
    };
  }

  // ../../shared/changelog.js
  function fieldChanges(issue, match) {
    const out = [];
    for (const h of issue.changelog) {
      for (const item of h.items) {
        if (match(item)) out.push({ at: h.at, author: h.author, from: item.from, to: item.to, fromString: item.fromString, toString: item.toString });
      }
    }
    return out;
  }
  function valueAt(changes, t3, current, parse = (x) => x) {
    if (!changes.length) return current;
    const next = changes.find((c) => c.at > t3);
    if (next) return parse(next.from);
    return parse(changes[changes.length - 1].to);
  }
  var isSprintItem = (i) => i.field === "Sprint";
  var isStatusItem = (i) => i.field === "status";
  var DEFAULT_POINT_NAMES = ["Story Points", "Story point estimate"];
  function isPointsItem(pointsIds, names = DEFAULT_POINT_NAMES) {
    if (pointsIds && pointsIds.length) return (i) => !!i.fieldId && pointsIds.includes(i.fieldId);
    return (i) => names.includes(i.field);
  }
  function pointsChanges(issue, match) {
    const pick2 = (str, id) => str != null && str !== "" ? str : id;
    return fieldChanges(issue, match).map((c) => ({ ...c, from: pick2(c.fromString, c.from), to: pick2(c.toString, c.to) }));
  }
  var parsePoints = (s) => {
    if (s == null || s === "") return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  };

  // ../../shared/strings.en.json
  var strings_en_default = {
    "kpi.tone.good": "marked as good",
    "kpi.tone.bad": "marked as a concern",
    "table.empty": "Nothing to show.",
    "loading.jira": "Loading Jira data\u2026",
    "form.missing": 'Choose a value for "{label}" first.',
    "form.emptyChoice": "There is nothing to choose from.",
    "ui.readFailed": "The app could not read Jira data.",
    "ui.genericError": "Something went wrong.",
    "ui.nothingMatches": "Nothing matches.",
    "ui.searchFailed": "Search failed: {message}",
    "ui.saving": "Saving...",
    "ui.saveFailed": "Could not save: {message}",
    "ui.unknownError": "unknown error",
    "finder.placeholder": "Type to find one",
    "finder.aria": "Find",
    "input.notNumber": "{name} is missing or not a number.",
    "input.empty": "{name} is empty.",
    "input.tooLong": "{name} is longer than {max} characters.",
    "input.unbalanced": "{name} has unbalanced parentheses.",
    "rate.againMinutes": "Try again in about {minutes} minutes.",
    "rate.againOneMinute": "Try again in about 1 minute.",
    "rate.againTopOfHour": "Try again after the top of the hour (UTC).",
    "rate.globalQuota": "This app has used up its hourly allowance of Jira calls, which every site that uses it shares.",
    "rate.tenantQuota": "This site has used up the app's hourly allowance of Jira calls.",
    "rate.limiting": "Jira is rate limiting this site right now. Try again in a minute.",
    "error.refused": "Jira refused access. Check that you can see this board or project in Jira, then open the gadget menu and choose Configure to pick one you can see.",
    "error.notFound": "Jira could not find what this gadget points to (a board, sprint or filter). It may have been deleted or you may lack permission. Open the gadget menu, choose Configure, and pick it again.",
    "error.rejected": "Jira rejected the request: {message}",
    "error.ownJql": "Jira rejected the {what}: {why} Open the gadget menu, choose Configure, and fix the JQL.",
    "error.server": "Jira is having trouble right now (error {status}). Try again in a minute.",
    "error.other": "Jira error {status}: {message}",
    "error.unexpected": "The app hit an unexpected problem. Try again in a minute. If it keeps happening, write to support@cooloffapp.com.",
    "board.noSprints": "This board has no sprints.",
    "bugs.agesOldest": "The ages shown cover the oldest {count}, so the median and the age bands lean old.",
    "bugs.openReadFailed": "Open bugs could not be read on their own ({message}), so the ages shown come from the newest bugs only.",
    "bugs.escapeLowerBound": "The escape rate is a lower bound.",
    "notice.bugs.none": 'No bug matched the filter that is still open or was resolved in the last {months}, so there is nothing to measure. Open the gadget menu, choose Configure, and check the JQL (the default is "issuetype = Bug") or choose more months.',
    "notice.bugs.typeHint": 'If your site calls bugs something else, for example Defect or Fault, use that name in the JQL, such as "issuetype = Defect".',
    "notice.bugs.whoOne": "The one bug that matched was not",
    "notice.bugs.whoNone": "None of the {n} bugs that matched was",
    "notice.bugs.noneResolved": "{who} resolved in the last {months}, so time to fix and reopen rate have nothing to measure yet.",
    "notice.estimate.noTime": "{issues} matched, but this site does not seem to track time: none has an original estimate or logged time. What it can show is story points against cycle time, below.",
    "notice.estimate.noneMatched": "No issue matched the filter and was resolved in the last {days} days. Open the gadget menu, choose Configure, and check the JQL or choose a longer period.",
    "notice.estimate.noEstimate": "{issues} matched, but none has both an original estimate and logged time ({estimate} with an estimate, {spent} with logged time). Set Original estimate and log work on issues to see how accurate the estimates are.",
    "notice.sprint.empty": "This sprint has no issues in it, so there is nothing to compare. Add issues to the sprint, or pick another sprint above.",
    "notice.plain.grew": "Work equal to {pct}% of the commitment was added after the sprint started",
    "notice.plain.lessThanOne": "less than 1",
    "notice.plain.noGrowth": "No work was added after the sprint started",
    "notice.plain.moved": "({added} added, {removed} removed)",
    "notice.plain.delivered": "; {pct}% of the original commitment was delivered",
    "notice.estimate.plainTasksOne": "1 task",
    "notice.estimate.plainTasks": "{n} tasks",
    "notice.estimate.plain": "{within}% of the {tasks} with an estimate and logged time ended within 25% of their estimate; the typical task took x{ratio} of its estimate.",
    "licensing.noActiveLicense": "This app has no active license on this site. A site admin can start or renew the subscription in Atlassian Administration (admin.atlassian.com).",
    "jira.cutSlow": "Jira answered slowly, so the report covers only part of the {what}. Try again, or narrow the filter.",
    "jira.cutMore": "More than {limit} {what} matched; the report covers the first {limit}. Narrow the filter for exact numbers.",
    "jira.tooLong": "Jira took too long to answer. Narrow the filter or the period.",
    "jira.answered429": "Jira answered 429 ({reason})",
    "jira.rateLimited": "rate limited",
    "jira.answered": "Jira answered {status}",
    "jira.removedScanFailed": "Removed issues could not be searched ({why}). Committed, removed, churn and delivered figures are understated; treat them as partial.",
    "coverage.spanOne": "on {from}",
    "coverage.spanRange": "{from} to {to}",
    "coverage.window": "issues resolved in the last {days} days",
    "coverage.windowCutOne": "only {issues} was read, resolved {span}; more were resolved in the last {days} days",
    "coverage.windowCutMany": "only {issues} were read, resolved {span}; more were resolved in the last {days} days",
    "coverage.what": "Reopen rate and time to fix",
    "coverage.whatEscape": "Reopen rate, time to fix and escape rate",
    "coverage.head": "{what} use the {bugs} read, created {span}, not every bug of the last {months}.",
    "coverage.agesAll": "Open-bug ages use all {open}.",
    "coverage.agesOldest": "Open-bug ages use the oldest {open}; more are open.",
    "coverage.agesNewest": "Open-bug ages could not be read on their own and cover only the newest bugs.",
    "chart.line": "Line chart",
    "chart.bar": "Bar chart",
    "chart.range": "Range chart",
    "chart.scatter": "Estimate against time spent",
    "chart.noData": "no data",
    "chart.lineSeries": "{name}: {points}",
    "chart.barDetail": "{label} {value}{unit}",
    "chart.rangeTitle": "{label}: {p25}-{p75}{unit}, median {median}{unit}, n={n}",
    "chart.rangeRow": "{label}: median {median}{unit}, {p25} to {p75}{unit}, {n} issues",
    "chart.scatterDetail": "{n} issues, {over} took longer than estimated and {rest} took the same or less",
    "chart.estimateAxis": "estimate (h)",
    "jira.invalidSprint": "Invalid sprint id",
    "jira.whatSprintIssues": "sprint issues",
    "jira.whatRecentChanges": "recently changed board issues",
    "jira.removalsMaybeMissing": "Some removals may be missing.",
    "jira.whyNoFilter": "the board has no filter"
  };

  // ../../shared/strings.js
  var KEYS = Object.keys(strings_en_default);
  function t(key, params2 = {}) {
    const text = strings_en_default[key];
    if (text === void 0) throw new Error(`No string for key "${key}".`);
    return text.replace(/\{([a-z0-9]+)\}/gi, (whole, name) => name in params2 ? String(params2[name]) : whole);
  }

  // ../../shared/jira.js
  var JiraError = class extends Error {
    /** `extra` carries what a 429 tells us: `reason` (RateLimit-Reason) and `retryAfter` (seconds). */
    constructor(status, message, extra = {}) {
      super(message);
      this.name = "JiraError";
      this.status = status;
      Object.assign(this, extra);
    }
  };
  var objectCount = (body) => Array.isArray(body) ? body.length : Array.isArray(body && body.issues) ? body.issues.length : Array.isArray(body && body.values) ? body.values.length : 1;
  var BASE_FIELDS = ["summary", "issuetype", "priority", "status", "assignee", "created", "resolutiondate", "statuscategorychangedate", "timeoriginalestimate", "timespent"];
  var NO_SUBTASKS = "issuetype not in subTaskIssueTypes()";
  var stripOrderBy = (jql) => String(jql || "").replace(/\border\s+by\b[\s\S]*$/i, "").trim();
  var jqlDate = (ms) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, "/");
  var jqlSince = (ms, nowMs) => {
    const minutes = Math.ceil((nowMs - ms) / 6e4) + 5;
    return minutes <= 2880 ? `-${Math.max(minutes, 5)}m` : `-${Math.ceil(minutes / 1440) + 1}d`;
  };
  var cutMessage = (kind, limit, what) => kind === "time" ? t("jira.cutSlow", { what }) : t("jira.cutMore", { limit, what });
  var touchesSprint = (issue, sid) => issue.changelog.some((h) => h.items.some((i) => isSprintItem(i) && (parseIdList(i.from).includes(sid) || parseIdList(i.to).includes(sid))));
  var headerValue = (res, name) => res.headers && typeof res.headers.get === "function" ? res.headers.get(name) : null;
  function makeJira({ requestJira, route: route2, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), budgetMs = 18e3 }) {
    const deadline = now() + budgetMs;
    const timeLeft = () => deadline - now();
    let points = 0;
    async function get(r) {
      for (let attempt = 0; ; attempt++) {
        if (timeLeft() <= 0) throw new JiraError(504, t("jira.tooLong"));
        const res = await requestJira(r);
        if (res.status === 429) {
          const reason = headerValue(res, "ratelimit-reason") || "";
          const retryAfter = Number(headerValue(res, "retry-after")) || 0;
          const wait = Math.min((retryAfter || 1) * 1e3, 3e3);
          if (!reason.startsWith("jira-quota") && attempt === 0 && timeLeft() > wait + 1e3) {
            await sleep(wait);
            continue;
          }
          throw new JiraError(429, t("jira.answered429", { reason: reason || t("jira.rateLimited") }), { reason, retryAfter });
        }
        if (!res.ok) {
          let detail = "";
          try {
            const body2 = await res.json();
            detail = [...body2.errorMessages || [], ...Object.values(body2.errors || {})].join("; ");
          } catch {
          }
          throw new JiraError(res.status, detail || t("jira.answered", { status: res.status }));
        }
        const body = await res.json();
        points += 1 + objectCount(body);
        return body;
      }
    }
    let fieldPromise = null;
    let statusPromise = null;
    function fieldMeta() {
      fieldPromise ?? (fieldPromise = get(route2`/rest/api/3/field`).then((fields) => ({ pointsIds: pointsFieldIds(fields), pointsIdsAny: pointsFieldIdsAny(fields), sprintFieldId: sprintFieldId(fields) })));
      return fieldPromise;
    }
    function statusMeta() {
      statusPromise ?? (statusPromise = get(route2`/rest/api/3/status`).then((statuses) => {
        const statusCategoryById = {};
        for (const s of statuses || []) if (s.statusCategory && s.statusCategory.key) statusCategoryById[s.id] = s.statusCategory.key;
        return { statusCategoryById };
      }));
      return statusPromise;
    }
    async function meta() {
      const [fields, statuses] = await Promise.all([fieldMeta(), statusMeta()]);
      return { ...fields, ...statuses };
    }
    function searchRoute(jql, fields, changelog, token) {
      if (changelog && token) return route2`/rest/api/3/search/jql?jql=${jql}&fields=${fields}&expand=changelog&maxResults=100&nextPageToken=${token}`;
      if (changelog) return route2`/rest/api/3/search/jql?jql=${jql}&fields=${fields}&expand=changelog&maxResults=100`;
      if (token) return route2`/rest/api/3/search/jql?jql=${jql}&fields=${fields}&maxResults=100&nextPageToken=${token}`;
      return route2`/rest/api/3/search/jql?jql=${jql}&fields=${fields}&maxResults=100`;
    }
    async function searchIssues({ jql, changelog = true, maxIssues = 500, reserveMs = 4e3, keysOnly = false, pointsIds }) {
      const ids = keysOnly ? [] : pointsIds || (await fieldMeta()).pointsIds;
      const fields = (keysOnly ? ["summary"] : [...BASE_FIELDS, ...ids]).join(",");
      const raw2 = [];
      let token = null;
      let truncated = null;
      for (; ; ) {
        const page = await get(searchRoute(jql, fields, changelog, token));
        raw2.push(...page.issues || []);
        token = page.nextPageToken || null;
        if (!token) break;
        if (raw2.length > maxIssues) {
          truncated = "count";
          break;
        }
        if (raw2.length === maxIssues) {
          const more = await get(route2`/rest/api/3/search/jql?jql=${jql}&fields=summary&maxResults=1&nextPageToken=${token}`);
          if ((more.issues || []).length) truncated = "count";
          break;
        }
        if (timeLeft() < reserveMs) {
          truncated = "time";
          break;
        }
      }
      return { issues: raw2.slice(0, maxIssues).map((r) => normalizeIssue(r, { pointsIds: ids })), truncated };
    }
    async function hydrateChangelogs(issues, { limit = 15, concurrency = 4, reserveMs = 2e3 } = {}) {
      const todo = issues.map((_, i) => i).filter((i) => issues[i].changelogTruncated).slice(0, limit);
      const out = [...issues];
      let next = 0;
      async function worker() {
        while (next < todo.length && timeLeft() > reserveMs) {
          const idx = todo[next++];
          const issue = issues[idx];
          const histories = [];
          let startAt = 0;
          let complete = true;
          for (; ; ) {
            if (timeLeft() <= reserveMs) {
              complete = false;
              break;
            }
            const page = await get(route2`/rest/api/3/issue/${issue.key}/changelog?startAt=${startAt}&maxResults=100`);
            const values = page.values || [];
            histories.push(...values);
            startAt += values.length;
            if (page.isLast || !values.length || startAt >= (page.total ?? Infinity)) break;
          }
          if (complete) out[idx] = { ...issue, changelog: normalizeHistories(histories), changelogTruncated: false };
        }
      }
      await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker));
      return out;
    }
    async function listBoards({ query = "", maxBoards = 200 } = {}) {
      const all = [];
      let startAt = 0;
      for (; ; ) {
        const page = query ? await get(route2`/rest/agile/1.0/board?name=${query}&startAt=${startAt}&maxResults=50`) : await get(route2`/rest/agile/1.0/board?startAt=${startAt}&maxResults=50`);
        const values = page.values || [];
        all.push(...values);
        startAt += values.length;
        if (page.isLast !== false || !values.length || all.length >= maxBoards) break;
      }
      return all.filter((b) => b.type !== "kanban").map((b) => ({ id: b.id, name: b.name, type: b.type || null, project: b.location && (b.location.projectName || b.location.displayName) || null }));
    }
    async function listSprints(boardId, { closedLimit = 15 } = {}) {
      const all = [];
      let startAt = 0;
      for (; ; ) {
        const page = await get(route2`/rest/agile/1.0/board/${boardId}/sprint?state=active,closed&startAt=${startAt}&maxResults=50`);
        const values = page.values || [];
        all.push(...values);
        startAt += values.length;
        if (page.isLast !== false || !values.length) break;
      }
      const active = all.filter((s) => s.state === "active");
      const closed = all.filter((s) => s.state === "closed").sort((a, b) => Date.parse(b.completeDate || b.endDate || 0) - Date.parse(a.completeDate || a.endDate || 0)).slice(0, closedLimit);
      return [...active, ...closed].map((s) => ({ id: s.id, name: s.name, state: s.state, startDate: s.startDate || null, endDate: s.endDate || null, completeDate: s.completeDate || null }));
    }
    const getSprint = (id) => get(route2`/rest/agile/1.0/sprint/${id}`);
    async function boardConfig(boardId) {
      const cfg = await get(route2`/rest/agile/1.0/board/${boardId}/configuration`);
      return {
        filterId: cfg.filter && cfg.filter.id || null,
        estimationField: cfg.estimation && cfg.estimation.field && cfg.estimation.field.fieldId || null
      };
    }
    async function loadSprintIssues({ boardId, sprint, maxScan = 500 }) {
      const sid = String(sprint.id);
      if (!/^\d+$/.test(sid)) throw new JiraError(400, t("jira.invalidSprint"));
      const warnings2 = [];
      let config2 = { filterId: null, estimationField: null };
      let scanFailed = false;
      const failScan = (why) => {
        scanFailed = true;
        warnings2.push(t("jira.removedScanFailed", { why }));
      };
      try {
        config2 = await boardConfig(boardId);
      } catch (e) {
        if (!(e instanceof JiraError)) throw e;
        failScan(e.message);
      }
      const pointsIds = config2.estimationField ? [config2.estimationField] : (await fieldMeta()).pointsIds;
      const members = await searchIssues({ jql: `sprint = ${sid} AND ${NO_SUBTASKS}`, maxIssues: 500, reserveMs: 9e3, pointsIds });
      if (members.truncated) warnings2.push(cutMessage(members.truncated, 500, t("jira.whatSprintIssues")));
      const byKey = new Map(members.issues.map((i) => [i.key, i]));
      const currentKeys = new Set(byKey.keys());
      const startMs = Date.parse(sprint.startDate);
      if (!Number.isNaN(startMs) && config2.filterId) {
        try {
          const filter = await get(route2`/rest/api/3/filter/${config2.filterId}`);
          const filterJql = stripOrderBy(filter.jql);
          const scan = await searchIssues({ jql: `(${filterJql}) AND ${NO_SUBTASKS} AND updated >= "${jqlSince(startMs, now())}" AND (sprint is EMPTY OR sprint != ${sid})`, maxIssues: maxScan, pointsIds });
          if (scan.truncated) warnings2.push(`${cutMessage(scan.truncated, maxScan, t("jira.whatRecentChanges"))} ${t("jira.removalsMaybeMissing")}`);
          for (const i of scan.issues) if (!byKey.has(i.key) && touchesSprint(i, sid)) byKey.set(i.key, i);
        } catch (e) {
          if (!(e instanceof JiraError)) throw e;
          failScan(e.message);
        }
      } else if (!Number.isNaN(startMs) && !config2.filterId && !scanFailed) {
        failScan(t("jira.whyNoFilter"));
      }
      const issues = await hydrateChangelogs([...byKey.values()]);
      return { issues, currentKeys, pointsIds, warnings: warnings2, scanFailed };
    }
    return { get, meta, fieldMeta, statusMeta, searchIssues, hydrateChangelogs, listBoards, listSprints, getSprint, boardConfig, loadSprintIssues, timeLeft, points: () => points };
  }

  // ../../shared/metrics/sprintScope.js
  function computeSprintScope({ sprint, issues, currentKeys, pointsIds = [], statusCategoryById = {}, now }) {
    const start = ts(sprint.startDate);
    if (start == null || start > now) {
      return { empty: true, reason: "Sprint has not started yet.", sprint: brief(sprint) };
    }
    const plannedEnd = ts(sprint.endDate);
    const closed = sprint.state === "closed";
    const end = closed ? ts(sprint.completeDate) ?? plannedEnd ?? now : now;
    const sid = String(sprint.id);
    const isPoints = isPointsItem(pointsIds);
    const recs = issues.map((issue) => {
      const sChanges = fieldChanges(issue, isSprintItem);
      const pChanges = pointsChanges(issue, isPoints);
      const stChanges = fieldChanges(issue, isStatusItem);
      const member = currentKeys.has(issue.key);
      const inSprint = (t3) => {
        if (issue.created != null && t3 < issue.created) return false;
        const v = valueAt(sChanges, t3, member ? sid : "", parseIdList);
        return v.includes(sid);
      };
      const pointsAt = (t3) => valueAt(pChanges, t3, issue.points, parsePoints) ?? 0;
      const isDoneAt = (t3) => {
        if (stChanges.length) {
          const cat = statusCategoryById[valueAt(stChanges, t3, issue.statusId)];
          if (cat) return cat === "done";
        }
        return issue.resolved != null && issue.resolved <= t3;
      };
      return { issue, sChanges, pChanges, inSprint, pointsAt, isDoneAt };
    });
    const events = [];
    for (const r of recs) {
      for (const c of r.sChanges) {
        if (c.at <= start || c.at > end) continue;
        const after = parseIdList(c.to).includes(sid);
        const was = parseIdList(c.from).includes(sid);
        if (!was && after) events.push({ type: "added", at: c.at, author: c.author, key: r.issue.key });
        else if (was && !after) events.push({ type: "removed", at: c.at, author: c.author, key: r.issue.key });
      }
    }
    for (const r of recs) {
      const created = r.issue.created;
      if (created > start && created <= end && r.inSprint(created) && !events.some((e) => e.key === r.issue.key && e.type === "added")) {
        events.push({ type: "added", at: created, author: null, key: r.issue.key });
      }
    }
    events.sort((a, b) => a.at - b.at);
    const byKey = new Map(recs.map((r) => [r.issue.key, r]));
    const atStart = recs.filter((r) => r.inSprint(start));
    const atEnd = recs.filter((r) => r.inSprint(end));
    const startKeys = new Set(atStart.map((r) => r.issue.key));
    const endKeys = new Set(atEnd.map((r) => r.issue.key));
    const usePoints = atStart.some((r) => r.pointsAt(start) > 0) || atEnd.some((r) => r.pointsAt(end) > 0);
    const weight = (r, t3) => usePoints ? r.pointsAt(t3) : 1;
    const committed = atStart.reduce((s, r) => s + weight(r, start), 0);
    const isDone = (r, t3) => r.isDoneAt(t3);
    const addedWeight = (r, at) => {
      const w = weight(r, at);
      if (!usePoints || w > 0) return w;
      const first = r.pChanges.find((c) => c.at > at && c.at <= end && (parsePoints(c.to) ?? 0) > 0);
      return first ? parsePoints(first.to) : 0;
    };
    const added = [];
    const removed = [];
    const addedThenRemoved = [];
    const addedKeys = /* @__PURE__ */ new Set();
    const removedKeys = /* @__PURE__ */ new Set();
    for (const e of events) {
      if (e.type === "added" && !startKeys.has(e.key)) addedKeys.add(e.key);
      if (e.type === "removed" && startKeys.has(e.key)) removedKeys.add(e.key);
    }
    const span = plannedEnd ?? end;
    for (const k of addedKeys) {
      const r = byKey.get(k);
      const ev = events.find((e) => e.key === k && e.type === "added");
      const row = line(r, ev.at, ev.author, addedWeight(r, ev.at), start, span);
      if (endKeys.has(k)) added.push({ ...row, completed: isDone(r, end) });
      else addedThenRemoved.push(row);
    }
    for (const k of removedKeys) {
      if (endKeys.has(k)) continue;
      const r = byKey.get(k);
      const ev = [...events].reverse().find((e) => e.key === k && e.type === "removed");
      removed.push(line(r, ev.at, ev.author, weight(r, ev.at), start, span));
    }
    const estimateChanges = [];
    let estimateDelta = 0;
    if (usePoints) {
      const addedWeights = new Map(added.map((a) => [a.key, a.weight]));
      for (const r of recs) {
        const k = r.issue.key;
        if (!endKeys.has(k) || !(startKeys.has(k) || addedWeights.has(k))) continue;
        const a = startKeys.has(k) ? r.pointsAt(start) : addedWeights.get(k);
        const b = r.pointsAt(end);
        if (a !== b) {
          estimateDelta += b - a;
          const ch = r.pChanges.filter((c) => c.at > start && c.at <= end).pop();
          estimateChanges.push({ key: k, summary: r.issue.summary, from: a, to: b, at: ch ? ch.at : null, author: ch ? ch.author : null });
        }
      }
    }
    const sumW = (rows) => rows.reduce((s, x) => s + x.weight, 0);
    const addedW = sumW(added);
    const removedW = sumW(removed);
    const finalScope = atEnd.reduce((s, r) => s + weight(r, end), 0);
    const completedRecs = atEnd.filter((r) => isDone(r, end));
    const completed = completedRecs.reduce((s, r) => s + weight(r, end), 0);
    const committedDone = completedRecs.filter((r) => startKeys.has(r.issue.key));
    const committedDoneW = committedDone.reduce((s, r) => s + weight(r, start), 0);
    const duration = Math.max(span - start, DAY);
    const late = added.filter((a) => (a.at - start) / duration > 0.5);
    const series = [];
    for (let d = startOfDay(start); d <= startOfDay(end); d += DAY) {
      const t3 = Math.min(d + DAY - 1, end);
      let scope = 0;
      let done = 0;
      for (const r of recs) {
        if (!r.inSprint(t3)) continue;
        const w = weight(r, t3);
        scope += w;
        if (isDone(r, t3)) done += w;
      }
      series.push({ day: dayKey(d), scope: round1(scope), done: round1(done) });
    }
    const warnings2 = [];
    const trunc = issues.filter((i) => i.changelogTruncated).length;
    if (trunc) warnings2.push(`${trunc} issue(s) have a very long history; older changes were not loaded.`);
    return {
      empty: false,
      sprint: brief(sprint),
      unit: usePoints ? "points" : "issues",
      window: { start, end, plannedEnd, closed },
      summary: {
        committed: round1(committed),
        committedCount: atStart.length,
        added: round1(addedW),
        addedCount: added.length,
        removed: round1(removedW),
        removedCount: removed.length,
        addedThenRemovedCount: addedThenRemoved.length,
        estimateDelta: round1(estimateDelta),
        finalScope: round1(finalScope),
        completed: round1(completed),
        completedCommitted: round1(committedDoneW),
        creepPct: committed > 0 ? round1(addedW / committed * 100) : null,
        churnPct: committed > 0 ? round1((addedW + removedW) / committed * 100) : null,
        deliveredOfCommitmentPct: committed > 0 ? round1(committedDoneW / committed * 100) : null,
        completionOfFinalPct: finalScope > 0 ? round1(completed / finalScope * 100) : null,
        lateAddedCount: late.length
      },
      added: added.sort((a, b) => a.at - b.at),
      removed: removed.sort((a, b) => a.at - b.at),
      addedThenRemoved,
      estimateChanges: estimateChanges.sort((a, b) => (a.at ?? 0) - (b.at ?? 0)),
      series,
      warnings: warnings2
    };
  }
  function line(r, at, author2, weight, start, end) {
    return {
      key: r.issue.key,
      summary: r.issue.summary,
      type: r.issue.type,
      at,
      day: Math.floor((at - start) / DAY) + 1,
      pct: Math.round(Math.min(Math.max((at - start) / Math.max(end - start, DAY), 0), 1) * 100),
      author: author2,
      weight
    };
  }
  function brief(s) {
    return { id: s.id, name: s.name, state: s.state, startDate: s.startDate || null, endDate: s.endDate || null, completeDate: s.completeDate || null };
  }

  // ../../shared/metrics/quality.js
  var AGE_BUCKETS = [
    { label: "0-7 d", max: 7 },
    { label: "8-14 d", max: 14 },
    { label: "15-30 d", max: 30 },
    { label: "31-60 d", max: 60 },
    { label: "61-90 d", max: 90 },
    { label: "91-180 d", max: 180 },
    { label: "181+ d", max: Infinity }
  ];
  var monthKey = (ms) => new Date(ms).toISOString().slice(0, 7);
  function lastMonths(now, n) {
    const d = new Date(now);
    d.setUTCDate(1);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
      out.push(x.toISOString().slice(0, 7));
    }
    return out;
  }
  function computeQuality({ issues, openBugs = null, statusCategoryById, escapedKeys = null, now, months = 6 }) {
    const cat = (id) => statusCategoryById[id] || null;
    const isOpen = (i) => i.statusCategory ? i.statusCategory !== "done" : i.resolved == null;
    const open = (openBugs || issues).filter(isOpen).map((i) => ({ ...i, ageDays: Math.max(0, (now - i.created) / DAY) }));
    const priorities = [...new Set(open.map((i) => i.priority || "None"))].sort();
    const buckets = AGE_BUCKETS.map((b, idx) => {
      const lo = idx === 0 ? -1 : AGE_BUCKETS[idx - 1].max;
      const inB = open.filter((i) => i.ageDays > lo && i.ageDays <= b.max);
      const byPriority = {};
      for (const p of priorities) byPriority[p] = inB.filter((i) => (i.priority || "None") === p).length;
      return { label: b.label, count: inB.length, byPriority };
    });
    const ages = open.map((i) => i.ageDays);
    const aging = {
      openCount: open.length,
      medianDays: ages.length ? round1(median(ages)) : null,
      p85Days: ages.length ? round1(percentile(ages, 85)) : null,
      priorities,
      buckets,
      oldest: [...open].sort((a, b) => b.ageDays - a.ageDays).slice(0, 10).map((i) => ({ key: i.key, summary: i.summary, priority: i.priority, ageDays: Math.round(i.ageDays), assignee: i.assignee }))
    };
    const doneEvents = [];
    const reopenEvents = [];
    let unmapped = 0;
    for (const i of issues) {
      for (const c of fieldChanges(i, isStatusItem)) {
        const from = cat(c.from);
        const to = cat(c.to);
        if (c.from && !from || c.to && !to) unmapped += 1;
        if (to === "done" && from !== "done") doneEvents.push({ at: c.at, key: i.key });
        if (from === "done" && to && to !== "done") reopenEvents.push({ at: c.at, key: i.key, author: c.author });
      }
    }
    const monthList = lastMonths(now, months);
    const windowStart = Date.parse(monthList[0] + "-01T00:00:00Z");
    const reopenedBugs = groupBy(reopenEvents, (e) => e.key);
    const everDone = new Set(doneEvents.map((e) => e.key));
    const doneInWindow = doneEvents.filter((e) => e.at >= windowStart);
    const reopenInWindow = reopenEvents.filter((e) => e.at >= windowStart);
    const reopenedInWindow = groupBy(reopenInWindow, (e) => e.key);
    const reopenTrend = monthList.map((m) => {
      const d = doneInWindow.filter((e) => monthKey(e.at) === m).length;
      const r = reopenInWindow.filter((e) => monthKey(e.at) === m).length;
      return { month: m, resolved: d, reopened: r, ratePct: d > 0 ? round1(r / d * 100) : null };
    });
    const reopen = {
      resolvedEvents: doneInWindow.length,
      reopenEvents: reopenInWindow.length,
      ratePct: doneInWindow.length ? round1(reopenInWindow.length / doneInWindow.length * 100) : null,
      bugsEverResolved: everDone.size,
      bugsEverReopened: reopenedBugs.size,
      trend: reopenTrend,
      worst: [...reopenedInWindow.entries()].map(([key, ev]) => {
        const i = issues.find((x) => x.key === key);
        return { key, summary: i ? i.summary : "", reopens: ev.length, assignee: i ? i.assignee : null };
      }).sort((a, b) => b.reopens - a.reopens).slice(0, 10)
    };
    const fixed = issues.filter((i) => i.resolved != null && !isOpen(i) && i.resolved >= windowStart);
    const leadTrend = monthList.map((m) => {
      const days = fixed.filter((i) => monthKey(i.resolved) === m).map((i) => (i.resolved - i.created) / DAY);
      return { month: m, count: days.length, medianDays: days.length ? round1(median(days)) : null, p85Days: days.length ? round1(percentile(days, 85)) : null };
    });
    const allLead = fixed.map((i) => (i.resolved - i.created) / DAY);
    const lead = {
      fixedCount: fixed.length,
      medianDays: allLead.length ? round1(median(allLead)) : null,
      p85Days: allLead.length ? round1(percentile(allLead, 85)) : null,
      p95Days: allLead.length ? round1(percentile(allLead, 95)) : null,
      trend: leadTrend
    };
    let escape = null;
    if (escapedKeys) {
      const created = issues.filter((i) => i.created >= windowStart);
      const trend = monthList.map((m) => {
        const inM = created.filter((i) => monthKey(i.created) === m);
        const esc3 = inM.filter((i) => escapedKeys.has(i.key)).length;
        return { month: m, created: inM.length, escaped: esc3, ratePct: inM.length ? round1(esc3 / inM.length * 100) : null };
      });
      const esc2 = created.filter((i) => escapedKeys.has(i.key));
      escape = {
        created: created.length,
        escaped: esc2.length,
        ratePct: created.length ? round1(esc2.length / created.length * 100) : null,
        trend,
        recent: [...esc2].sort((a, b) => b.created - a.created).slice(0, 10).map((i) => ({ key: i.key, summary: i.summary, priority: i.priority, createdDay: dayKey(i.created) }))
      };
    }
    const warnings2 = [];
    const trunc = issues.filter((i) => i.changelogTruncated).length;
    if (trunc) warnings2.push(`${trunc} bug(s) have a very long history; reopen counts for them may be low.`);
    if (!Object.keys(statusCategoryById).length) warnings2.push("Status categories were not loaded; reopen rate is unavailable.");
    else if (unmapped) warnings2.push(`${unmapped} status change(s) go through statuses that no longer exist in any workflow; resolutions and reopens through them are not counted.`);
    return { totalBugs: issues.length, windowMonths: months, aging, reopen, lead, escape, warnings: warnings2 };
  }

  // ../../shared/metrics/velocity.js
  var mean = (xs) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
  var stddev = (xs) => {
    if (xs.length < 2) return null;
    const m = mean(xs);
    return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
  };
  function computeVelocity({ scopes }) {
    const warnings2 = [];
    const usable = scopes.filter((s) => s && !s.empty && s.window && s.window.closed);
    if (!usable.length) return { empty: true, reason: "No closed sprint with history on this board yet.", warnings: warnings2 };
    const points = usable.filter((s) => s.unit === "points").length;
    const unit = points * 2 >= usable.length ? "points" : "issues";
    const same = usable.filter((s) => s.unit === unit);
    if (same.length < usable.length) {
      warnings2.push(`${usable.length - same.length} sprint(s) were left out because they were estimated in ${unit === "points" ? "issue counts" : "story points"}, not ${unit}.`);
    }
    const sprints = same.map((s) => {
      const m = s.summary;
      return {
        id: s.sprint.id,
        name: s.sprint.name,
        committed: m.committed,
        completed: m.completed,
        completedCommitted: m.completedCommitted,
        rollover: round1(Math.max(m.committed - m.completedCommitted, 0)),
        added: m.added,
        sayDoPct: m.deliveredOfCommitmentPct
      };
    });
    const done = sprints.map((x) => x.completed);
    const sayDo = sprints.map((x) => x.sayDoPct).filter((x) => x != null);
    const avg = mean(done);
    const sd = stddev(done);
    const last3 = done.slice(-3);
    const prev3 = done.slice(-6, -3);
    const trendPct = prev3.length && mean(prev3) > 0 ? round1((mean(last3) - mean(prev3)) / mean(prev3) * 100) : null;
    return {
      empty: false,
      unit,
      sprints,
      summary: {
        count: sprints.length,
        avgVelocity: round1(avg),
        // A range, not a promise: the average plus or minus one standard deviation, floored at zero.
        rangeLow: sd == null ? null : round1(Math.max(avg - sd, 0)),
        rangeHigh: sd == null ? null : round1(avg + sd),
        avgSayDoPct: sayDo.length ? round1(mean(sayDo)) : null,
        trendPct,
        totalRollover: round1(sprints.reduce((s, x) => s + x.rollover, 0))
      },
      warnings: warnings2
    };
  }

  // ../../shared/metrics/estimateAccuracy.js
  var SIZE_BUCKETS = [
    { label: "up to 2 h", max: 2 },
    { label: "2-4 h", max: 4 },
    { label: "4-8 h", max: 8 },
    { label: "1-3 days", max: 24 },
    { label: ">3 days", max: Infinity }
    // short on purpose: chart labels are held at 10.5 px, so a narrow card leaves little room per bar
  ];
  var WITHIN_LO = 0.75;
  var WITHIN_HI = 1.25;
  function timeStats(rows) {
    const ratios = rows.map((r) => r.ratio);
    const totalEst = rows.reduce((s, r) => s + r.estH, 0);
    const totalSpent = rows.reduce((s, r) => s + r.spentH, 0);
    return {
      n: rows.length,
      medianRatio: ratios.length ? round2(median(ratios)) : null,
      p25Ratio: ratios.length ? round2(percentile(ratios, 25)) : null,
      p75Ratio: ratios.length ? round2(percentile(ratios, 75)) : null,
      // Planning factor: plan the estimate times this and 4 of 5 comparable tasks fit. Needs 5 tasks, else null (EDGE feature C3, 18 Nov).
      p80Ratio: ratios.length >= 5 ? round2(percentile(ratios, 80)) : null,
      withinPct: rows.length ? round1(rows.filter((r) => r.ratio >= WITHIN_LO && r.ratio <= WITHIN_HI).length / rows.length * 100) : null,
      overPct: rows.length ? round1(rows.filter((r) => r.ratio > WITHIN_HI).length / rows.length * 100) : null,
      underPct: rows.length ? round1(rows.filter((r) => r.ratio < WITHIN_LO).length / rows.length * 100) : null,
      biasPct: totalEst > 0 ? round1((totalSpent / totalEst - 1) * 100) : null,
      estimatedHours: round1(totalEst),
      spentHours: round1(totalSpent)
    };
  }
  function spearman(xs, ys) {
    const n = xs.length;
    if (n < 5) return null;
    const rank = (a) => {
      const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
      const r = new Array(n);
      for (let i = 0; i < n; ) {
        let j = i;
        while (j + 1 < n && idx[j + 1][0] === idx[i][0]) j++;
        const avg = (i + j) / 2 + 1;
        for (let k = i; k <= j; k++) r[idx[k][1]] = avg;
        i = j + 1;
      }
      return r;
    };
    const rx = rank(xs);
    const ry = rank(ys);
    const mx = rx.reduce((s, v) => s + v, 0) / n;
    const my = ry.reduce((s, v) => s + v, 0) / n;
    let num2 = 0;
    let dx = 0;
    let dy = 0;
    for (let i = 0; i < n; i++) {
      num2 += (rx[i] - mx) * (ry[i] - my);
      dx += (rx[i] - mx) ** 2;
      dy += (ry[i] - my) ** 2;
    }
    if (dx === 0 || dy === 0) return null;
    return round2(num2 / Math.sqrt(dx * dy));
  }
  var pointsBucket = (p) => {
    const steps = [0.5, 1, 2, 3, 5, 8, 13, 21];
    for (const s of steps) if (p <= s) return String(s);
    return "21+";
  };
  var bucketOrder = (b) => b === "21+" ? 1e9 : Number(b);
  function computeEstimateAccuracy({ issues, statusCategoryById = {}, now }) {
    const pairs = issues.filter((i) => i.estimateSec > 0 && i.spentSec > 0).map((i) => ({
      key: i.key,
      summary: i.summary,
      assignee: i.assignee || "Unassigned",
      type: i.type || "Unknown",
      estH: i.estimateSec / 3600,
      spentH: i.spentSec / 3600,
      ratio: i.spentSec / i.estimateSec
    }));
    const bySize = SIZE_BUCKETS.map((b, idx) => {
      const lo = idx === 0 ? 0 : SIZE_BUCKETS[idx - 1].max;
      const rows = pairs.filter((r) => r.estH > lo && r.estH <= b.max);
      return { label: b.label, ...timeStats(rows) };
    });
    const group = (fn) => [...groupBy(pairs, fn).entries()].filter(([, rows]) => rows.length >= 3).map(([name, rows]) => ({ name, ...timeStats(rows) })).sort((a, b) => b.n - a.n).slice(0, 12);
    const time = {
      ...timeStats(pairs),
      eligible: issues.length,
      withBoth: pairs.length,
      withEstimate: issues.filter((i) => i.estimateSec > 0).length,
      withSpent: issues.filter((i) => i.spentSec > 0).length,
      bySize,
      byAssignee: group((r) => r.assignee),
      byType: group((r) => r.type),
      withHourEstimate: pairs.filter((r) => r.estH >= 1).length,
      // the issues "Biggest overruns" can draw from: tells "none ran over" from "none to judge"
      // Only issues that took longer than estimated, judged as the table shows them (two decimals): a row reading x1 or less is not an overrun.
      worstOverruns: [...pairs].filter((r) => r.estH >= 1 && round2(r.ratio) > 1).sort((a, b) => b.ratio - a.ratio).slice(0, 8).map((r) => ({ key: r.key, summary: r.summary, estH: round1(r.estH), spentH: round1(r.spentH), ratio: round2(r.ratio) })),
      scatter: pairs.slice(0, 300).map((r) => ({ key: r.key, est: round2(r.estH), spent: round2(r.spentH) }))
    };
    const cyc = [];
    let noStart = 0;
    for (const i of issues) {
      if (!(i.points > 0) || i.resolved == null) continue;
      const start = fieldChanges(i, isStatusItem).find((c) => statusCategoryById[c.to] === "indeterminate");
      if (!start) {
        noStart += 1;
        continue;
      }
      const days = (i.resolved - start.at) / DAY;
      if (days >= 0) cyc.push({ key: i.key, points: i.points, days });
    }
    const bucketMap = groupBy(cyc, (r) => pointsBucket(r.points));
    const pointBuckets = [...bucketMap.entries()].sort((a, b) => bucketOrder(a[0]) - bucketOrder(b[0])).map(([label, rows]) => {
      const d = rows.map((r) => r.days);
      return {
        points: label,
        n: rows.length,
        p25: round1(percentile(d, 25)),
        median: round1(median(d)),
        p75: round1(percentile(d, 75)),
        p85: round1(percentile(d, 85))
      };
    });
    const usable = pointBuckets.filter((b) => b.n >= 3);
    const rho = spearman(cyc.map((r) => r.points), cyc.map((r) => r.days));
    const points = {
      eligible: issues.filter((i) => i.points > 0).length,
      withCycle: cyc.length,
      noStart,
      buckets: pointBuckets,
      rank: rho,
      // Verdict reads the numbers; the UI shows the numbers beside it.
      signal: rho == null ? "not enough data" : rho >= 0.5 ? "points track effort" : rho >= 0.25 ? "points are a weak signal" : "points do not predict effort",
      overlapBuckets: usable.length >= 2 ? usable.filter((b, i) => i > 0 && b.p25 < usable[i - 1].median).length : 0
    };
    const warnings2 = [];
    if (pairs.length > 0 && pairs.length < 10) warnings2.push("Fewer than 10 resolved issues have both an original estimate and logged time.");
    if (cyc.length > 0 && cyc.length < 10) warnings2.push("Fewer than 10 resolved issues have story points and an In-Progress start.");
    if (noStart) warnings2.push(`${noStart} resolved issue(s) with story points never moved to an In-Progress status and are left out of the cycle-time chart.`);
    return { analysedIssues: issues.length, time, points, warnings: warnings2 };
  }

  // ../../shared/handlers.js
  var MAX_JQL = 2e3;
  var MAX_OPEN_BUGS = 1e3;
  var InputError = class extends Error {
  };
  var wholeNumber = (v, name) => {
    const s = String(v ?? "").trim();
    if (!/^\d{1,12}$/.test(s)) throw new InputError(t("input.notNumber", { name }));
    return s;
  };
  var balanced = (s) => {
    let depth = 0;
    let quote = null;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (quote) {
        if (ch === "\\") i += 1;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === "(") depth += 1;
      else if (ch === ")" && (depth -= 1) < 0) return false;
    }
    return depth === 0;
  };
  function jqlInput(v, fallback, name) {
    const s = stripOrderBy(v == null || String(v).trim() === "" ? fallback : v);
    if (!s) throw new InputError(t("input.empty", { name }));
    if (s.length > MAX_JQL) throw new InputError(t("input.tooLong", { name, max: MAX_JQL }));
    if (!balanced(s)) throw new InputError(t("input.unbalanced", { name }));
    return s;
  }
  var rateLimitMessage = (e) => {
    const minutes = e.retryAfter > 0 ? Math.ceil(e.retryAfter / 60) : 0;
    const again = minutes === 0 ? t("rate.againTopOfHour") : minutes === 1 ? t("rate.againOneMinute") : t("rate.againMinutes", { minutes });
    if (e.reason === "jira-quota-global-based") return `${t("rate.globalQuota")} ${again}`;
    if (e.reason === "jira-quota-tenant-based") return `${t("rate.tenantQuota")} ${again}`;
    return t("rate.limiting");
  };
  var friendly = (e) => {
    if (e instanceof InputError) return { message: e.message, status: 400 };
    if (e.status === 401 || e.status === 403) return { message: t("error.refused"), status: e.status };
    if (e.status === 404) return { message: t("error.notFound"), status: 404 };
    if (e.status === 400) return { message: t("error.rejected", { message: e.message }), status: 400 };
    if (e.status === 429) return { message: rateLimitMessage(e), status: 429 };
    if (e.status === 504 && /^Jira took too long/.test(e.message)) return { message: e.message, status: 504 };
    if (e.status >= 500) return { message: t("error.server", { status: e.status }), status: e.status };
    return { message: t("error.other", { status: e.status, message: e.message }), status: e.status };
  };
  async function ownJql(what, fn) {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof JiraError && e.status === 400) {
        const why = e.message.replace(/\s*\(line \d+, character \d+\)\.?\s*$/i, "").replace(/\.?$/, ".");
        throw new InputError(t("error.ownJql", { what, why }));
      }
      throw e;
    }
  }
  var NEEDS_AUTHENTICATION = "NEEDS_AUTHENTICATION_ERR";
  var UNEXPECTED = () => ({ message: t("error.unexpected"), status: 500 });
  var scrubbed = (message) => String(message ?? "").replace(/(https?:\/\/|\/rest\/)[\s\S]*/i, "[url]").replace(/\b[A-Z][A-Z0-9_]+-\d+\b/g, "[key]").replace(/\s+/g, " ").trim().slice(0, 120);
  async function safe(fn) {
    try {
      return { ok: true, data: await fn() };
    } catch (e) {
      if (e instanceof InputError || e instanceof JiraError) return { ok: false, error: friendly(e) };
      const ours = e instanceof TypeError || e instanceof RangeError;
      console.error("resolver failed:", e && e.name, e && e.status, ours ? scrubbed(e.message) : "");
      if (e && e.name === NEEDS_AUTHENTICATION) throw e;
      return { ok: false, error: UNEXPECTED() };
    }
  }
  var coverageOf = (issues, dateField, partial) => {
    const range = dayRange(issues.map((i) => i[dateField]));
    return { partial, dateField, from: range ? range.from : null, to: range ? range.to : null, issues: issues.length };
  };
  async function readOpenBugs(jira, base, warnings2) {
    try {
      const open = await jira.searchIssues({
        pointsIds: [],
        // no story-point field, so the field list is never loaded
        changelog: false,
        reserveMs: 1e3,
        // nothing slow follows this read: keep only room to answer
        jql: `(${base}) AND statusCategory != Done ORDER BY created ASC`,
        maxIssues: MAX_OPEN_BUGS
      });
      if (open.truncated) warnings2.push(`${cutMessage(open.truncated, MAX_OPEN_BUGS, "open bugs")} ${t("bugs.agesOldest", { count: open.issues.length })}`);
      return { issues: open.issues, scope: open.truncated ? "oldest" : "all" };
    } catch (e) {
      if (!(e instanceof JiraError)) throw e;
      warnings2.push(t("bugs.openReadFailed", { message: e.message }));
      return null;
    }
  }
  var DEFAULT_BUG_JQL = "issuetype = Bug";
  var DEFAULT_ESTIMATE_JQL = "statusCategory = Done";
  function makeHandlers(jira, clock = () => Date.now()) {
    return {
      listBoards: ({ query } = {}) => safe(() => jira.listBoards({ query: String(query || "").slice(0, 100) })),
      listSprints: ({ boardId } = {}) => safe(async () => {
        const id = wholeNumber(boardId, "Board");
        try {
          return await jira.listSprints(id);
        } catch (e) {
          if (e instanceof JiraError && e.status === 400) throw new InputError(t("board.noSprints"));
          throw e;
        }
      }),
      sprintScope: ({ boardId, sprintId } = {}) => safe(async () => {
        const bid = wholeNumber(boardId, "Board");
        const sid = wholeNumber(sprintId, "Sprint");
        const sprint = await jira.getSprint(sid);
        const loaded = await jira.loadSprintIssues({ boardId: bid, sprint });
        const { statusCategoryById } = await jira.statusMeta();
        const result = computeSprintScope({ sprint, issues: loaded.issues, currentKeys: loaded.currentKeys, pointsIds: loaded.pointsIds, statusCategoryById, now: clock() });
        return { ...result, scopePartial: loaded.scanFailed, warnings: [...loaded.warnings, ...result.warnings || []] };
      }),
      // Velocity and say-do: the sprint-scope engine run over the last closed sprints of a board, one at a time (Jira quota).
      velocity: ({ boardId, count } = {}) => safe(async () => {
        const bid = wholeNumber(boardId, "Board");
        const n = clamp(Math.round(Number(count) || 6), 3, 8);
        const closed = (await jira.listSprints(bid, { closedLimit: n })).filter((s) => s.state === "closed").reverse();
        const { statusCategoryById } = await jira.statusMeta();
        const scopes = [];
        let partial = false;
        for (const s of closed) {
          const sprint = await jira.getSprint(s.id);
          const loaded = await jira.loadSprintIssues({ boardId: bid, sprint });
          partial = partial || loaded.scanFailed;
          scopes.push(computeSprintScope({ sprint, issues: loaded.issues, currentKeys: loaded.currentKeys, pointsIds: loaded.pointsIds, statusCategoryById, now: clock() }));
        }
        const result = computeVelocity({ scopes });
        return { ...result, scopePartial: partial };
      }),
      quality: ({ jql, escapeJql, months } = {}) => safe(async () => {
        const now = clock();
        const m = clamp(Math.round(Number(months) || 6), 1, 12);
        const base = jqlInput(jql, DEFAULT_BUG_JQL, "Bug filter");
        const windowStart = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth() - (m - 1), 1);
        const { statusCategoryById } = await jira.statusMeta();
        const found = await ownJql("bug filter", () => jira.searchIssues({
          pointsIds: [],
          // bugs need no story-point field, so the field list is never loaded
          // The last clause keeps bugs that are Done but never got a resolution date (see normalizeIssue).
          jql: `(${base}) AND (statusCategory != Done OR resolved >= "${jqlDate(windowStart)}" OR (resolution is EMPTY AND statusCategoryChangedDate >= "${jqlDate(windowStart)}"))`,
          maxIssues: 600
        }));
        const issues = await jira.hydrateChangelogs(found.issues);
        const warnings2 = [];
        if (found.truncated) warnings2.push(cutMessage(found.truncated, 600, "bugs"));
        let escapedKeys = null;
        if (escapeJql && String(escapeJql).trim()) {
          const esc2 = jqlInput(escapeJql, "", "Escaped-bug filter");
          const hit = await ownJql("escaped-bug filter", () => jira.searchIssues({ jql: `(${base}) AND (${esc2}) AND created >= "${jqlDate(windowStart)}"`, changelog: false, keysOnly: true, maxIssues: 1e3 }));
          escapedKeys = new Set(hit.issues.map((i) => i.key));
          if (hit.truncated) warnings2.push(`${cutMessage(hit.truncated, 1e3, "escaped bugs")} ${t("bugs.escapeLowerBound")}`);
        }
        const open = found.truncated ? await readOpenBugs(jira, base, warnings2) : null;
        const result = computeQuality({ issues, openBugs: open && open.issues, statusCategoryById, escapedKeys, now, months: m });
        return {
          ...result,
          aging: { ...result.aging, scope: open ? open.scope : found.truncated ? "newest" : "all" },
          coverage: coverageOf(found.issues, "created", !!found.truncated),
          warnings: [...warnings2, ...result.warnings]
        };
      }),
      estimateAccuracy: ({ jql, days } = {}) => safe(async () => {
        const now = clock();
        const d = clamp(Math.round(Number(days) || 90), 14, 365);
        const base = jqlInput(jql, DEFAULT_ESTIMATE_JQL, "Issue filter");
        const { statusCategoryById, pointsIdsAny } = await jira.meta();
        const found = await ownJql("issue filter", () => jira.searchIssues({
          jql: `(${base}) AND (resolved >= "${jqlDate(now - d * DAY)}" OR (statusCategory = Done AND resolution is EMPTY AND statusCategoryChangedDate >= "${jqlDate(now - d * DAY)}"))`,
          maxIssues: 500,
          pointsIds: pointsIdsAny
        }));
        const warnings2 = [];
        if (found.truncated) warnings2.push(cutMessage(found.truncated, 500, "issues"));
        const result = computeEstimateAccuracy({ issues: found.issues, statusCategoryById, now });
        return { ...result, windowDays: d, coverage: coverageOf(found.issues, "resolved", !!found.truncated), warnings: [...warnings2, ...result.warnings] };
      })
    };
  }

  // ../../preview/synthetic.js
  var PREVIEW_NOW = Date.parse("2026-10-03T12:00:00Z");
  var DAY2 = 864e5;
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t3 = a;
      t3 = Math.imul(t3 ^ t3 >>> 15, t3 | 1);
      t3 ^= t3 + Math.imul(t3 ^ t3 >>> 7, t3 | 61);
      return ((t3 ^ t3 >>> 14) >>> 0) / 4294967296;
    };
  }
  var iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
  var pick = (r, list, weights) => {
    if (!weights) return list[Math.floor(r() * list.length)];
    let x = r() * weights.reduce((s, w) => s + w, 0);
    for (let i = 0; i < list.length; i++) if ((x -= weights[i]) <= 0) return list[i];
    return list[list.length - 1];
  };
  var normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  var lognormal = (r, mu, sigma) => Math.exp(mu + sigma * normal(r));
  var PEOPLE = ["Dana Levi", "Avi Cohen", "Maya Ben-David", "Tom Weber", "Noa Katz"];
  var WORDS = ["checkout", "login", "export", "search", "invoice", "webhook", "dashboard", "upload", "sync", "permissions", "billing", "onboarding", "notifications", "report"];
  var title = (r, verb) => `${verb} ${pick(r, WORDS)} ${pick(r, ["flow", "page", "job", "API", "settings", "cache"])}`;
  function previewData() {
    const r = rng(20261003);
    const d = baseData();
    d.boards = [{ id: 7, name: "Acme Scrum", type: "scrum", location: { projectName: "Acme" } }, { id: 9, name: "Platform Scrum", type: "scrum", location: { projectName: "Platform" } }];
    d.boardFilter = { 7: "100", 9: "102" };
    d.filters = { 100: { id: "100", jql: "project = ACME ORDER BY Rank ASC" }, 102: { id: "102", jql: "project = PLAT" } };
    const starts = [Date.parse("2026-08-17T09:00:00Z"), Date.parse("2026-08-31T09:00:00Z"), Date.parse("2026-09-14T09:00:00Z"), Date.parse("2026-09-28T09:00:00Z")];
    const sprints = starts.map((s, i) => ({
      id: 19 + i,
      name: `Sprint ${19 + i}`,
      state: i < 3 ? "closed" : "active",
      startDate: new Date(s).toISOString(),
      endDate: new Date(s + 14 * DAY2).toISOString(),
      ...i < 3 ? { completeDate: new Date(s + 14 * DAY2 + 36e5).toISOString() } : {}
    }));
    d.sprintsByBoard = { 7: sprints, 9: [] };
    let n = 1;
    const issues = [];
    sprints.forEach((sp, si) => {
      const start = Date.parse(sp.startDate);
      const end = Date.parse(sp.endDate);
      const sid = String(sp.id);
      const closed = sp.state === "closed";
      const add = (kind) => {
        const points = pick(r, [1, 2, 3, 5, 8], [3, 5, 5, 3, 1]);
        const key = `ACME-${n++}`;
        const created = start - Math.floor(r() * 10 + 1) * DAY2;
        const hist = [];
        let at = created + 6e4;
        const sprintsNow = [];
        let resolved = null;
        let status = "1";
        if (kind === "committed" || kind === "removed" || kind === "goneAgain") {
          hist.push(hSprint(iso(at), "", sid));
        }
        let when2 = null;
        if (kind === "added" || kind === "goneAgain") {
          when2 = start + Math.floor((0.1 + r() * 0.75) * 14) * DAY2 + 36e5 * (9 + Math.floor(r() * 8));
          hist.push(hSprint(iso(when2), "", sid));
        }
        if (kind === "removed") {
          when2 = start + Math.floor((0.2 + r() * 0.6) * 14) * DAY2 + 36e5 * 10;
          hist.push(hSprint(iso(when2), sid, "", pick(r, PEOPLE)));
        }
        if (kind === "goneAgain") hist.push(hSprint(iso(when2 + (1 + Math.floor(r() * 3)) * DAY2), sid, ""));
        if (kind === "committed" || kind === "added") {
          sprintsNow.push(sid);
          const doneProb = closed ? kind === "added" ? 0.7 : 0.82 : 0.35;
          if (r() < doneProb) {
            const finish = (when2 || start) + Math.floor(r() * 12 + 1) * DAY2;
            if (finish < Math.min(end, PREVIEW_NOW)) {
              resolved = iso(finish);
              status = "5";
            }
          }
        }
        let finalPoints = points;
        if (kind === "committed" && r() < 0.15) {
          finalPoints = Math.max(1, points + pick(r, [-1, 1, 2, 3]));
          hist.push(hPoints(iso(start + Math.floor(r() * 9 + 1) * DAY2 + 4e7), `${points}.0`, `${finalPoints}.0`, pick(r, PEOPLE)));
        }
        issues.push(rawIssue({
          key,
          summary: title(r, pick(r, ["Fix", "Add", "Refactor", "Improve", "Document"])),
          type: pick(r, ["Story", "Task", "Story"], [5, 2, 3]),
          created: iso(created),
          resolved,
          status,
          points: finalPoints,
          sprints: sprintsNow,
          assignee: pick(r, PEOPLE),
          histories: hist
        }));
      };
      const plan = si === 2 ? { committed: 20, added: 5, removed: 3, goneAgain: 2 } : si === 3 ? { committed: 17, added: 2, removed: 1, goneAgain: 0 } : { committed: 18 + si, added: 2 + si, removed: 2, goneAgain: 1 };
      for (const [kind, count] of Object.entries(plan)) for (let i = 0; i < count; i++) add(kind);
    });
    d.issues.push(...issues);
    const open = ["1", "3", "6"];
    for (let i = 1; i <= 120; i++) {
      const created = Date.parse("2026-02-01T08:00:00Z") + Math.floor(r() * 245) * DAY2 + Math.floor(r() * 9) * 36e5;
      if (created > PREVIEW_NOW - DAY2) continue;
      const priority = pick(r, ["Critical", "High", "Medium", "Low"], [1, 4, 6, 4]);
      const hist = [];
      let at = created;
      let status = "1";
      let resolved = null;
      const fixDays = lognormal(r, priority === "Critical" ? 0.8 : priority === "High" ? 1.6 : 2.4, 0.9);
      let finishAt = created + fixDays * DAY2;
      if (finishAt < PREVIEW_NOW && r() > 0.12) {
        at = created + Math.min(fixDays * 0.4, 5) * DAY2;
        hist.push(hStatus(iso(at), "1", "3"));
        hist.push(hStatus(iso(finishAt), "3", "5"));
        resolved = iso(finishAt);
        status = "5";
        if (r() < 0.12 + (created > Date.parse("2026-07-01T00:00:00Z") ? 0.06 : 0)) {
          const back = finishAt + (1 + r() * 6) * DAY2;
          if (back < PREVIEW_NOW) {
            hist.push(hStatus(iso(back), "5", "6"));
            if (r() < 0.6) {
              const again = back + (1 + r() * 5) * DAY2;
              if (again < PREVIEW_NOW) {
                hist.push(hStatus(iso(again), "6", "5"));
                resolved = iso(again);
              } else {
                status = "6";
                resolved = null;
              }
            } else {
              status = "6";
              resolved = null;
            }
          }
        }
      } else {
        status = pick(r, open, [5, 3, 1]);
        if (status === "3") hist.push(hStatus(iso(created + DAY2), "1", "3"));
      }
      d.issues.push(rawIssue({
        key: `BUG-${i}`,
        type: "Bug",
        priority,
        summary: title(r, pick(r, ["Crash in", "Wrong total in", "Timeout on", "Missing data in"])),
        status,
        created: iso(created),
        resolved,
        labels: r() < 0.22 ? ["customer-found"] : [],
        assignee: r() < 0.9 ? pick(r, PEOPLE) : null,
        histories: hist
      }));
    }
    for (let i = 1; i <= 150; i++) {
      const resolvedMs = PREVIEW_NOW - Math.floor(r() * 118) * DAY2 - Math.floor(r() * 8) * 36e5;
      const estH = pick(r, [1, 2, 3, 4, 6, 8, 16, 24], [3, 5, 4, 4, 3, 4, 2, 1]);
      const assignee = pick(r, PEOPLE, [3, 3, 2, 2, 1]);
      const bias = assignee === "Tom Weber" ? 1.7 : assignee === "Noa Katz" ? 0.95 : 1.25;
      const ratio = lognormal(r, Math.log(bias), 0.45);
      const withTime = r() < 0.8;
      const points = r() < 0.65 ? pick(r, [1, 2, 3, 5, 8, 13], [3, 5, 5, 4, 2, 1]) : null;
      const cycleDays = points ? Math.max(0.3, lognormal(r, Math.log(points * 0.9), 0.7)) : 0;
      const created = resolvedMs - (cycleDays + 3) * DAY2;
      const hist = points ? [hStatus(iso(resolvedMs - cycleDays * DAY2), "1", "3"), hStatus(iso(resolvedMs), "3", "5")] : [];
      d.issues.push(rawIssue({
        key: `EST-${i}`,
        type: pick(r, ["Story", "Task", "Bug"], [5, 4, 2]),
        summary: title(r, pick(r, ["Build", "Migrate", "Tune", "Wire up"])),
        status: "5",
        created: iso(created),
        resolved: iso(resolvedMs),
        assignee,
        points,
        estimateSec: withTime || r() < 0.9 ? estH * 3600 : null,
        spentSec: withTime ? Math.round(estH * ratio * 3600 / 60) * 60 : null,
        histories: hist
      }));
    }
    return d;
  }

  // ../../preview/bridgeMock.js
  var params = new URLSearchParams(location.search);
  var fake = makeFakeJira(previewData(), params.get("failscan") ? { fail: { "/rest/api/3/filter": 500 } } : {});
  var handlers = makeHandlers(makeJira({ requestJira: fake.requestJira, route: fake.route, now: () => PREVIEW_NOW }), () => PREVIEW_NOW);
  var delay = (ms) => new Promise((r) => setTimeout(r, ms));
  var config = {};
  try {
    config = JSON.parse(params.get("config") || "{}");
  } catch {
  }
  var entryPoint = params.get("mode") === "edit" ? "edit" : "main";
  var surface = params.get("surface") === "widget" ? "widget" : "gadget";
  if (params.get("autosave") && entryPoint === "edit") {
    setTimeout(() => {
      const form = document.querySelector("form#cfg");
      if (!form) return;
      for (const el of form.querySelectorAll("select")) el.selectedIndex = 0;
      form.requestSubmit();
    }, 800);
  }
  if (params.get("theme") === "dark") {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/dark.css";
    document.head.appendChild(link);
    document.documentElement.setAttribute("data-color-mode", "dark");
    document.documentElement.setAttribute("data-theme", "dark:dark");
    document.documentElement.style.background = "#1D2125";
  }
  if (params.get("clickkey")) {
    setTimeout(() => {
      const a = document.querySelector("a[data-issue]");
      if (a) a.click();
    }, 1500);
  }
  var invoke = async (name, payload) => {
    await delay(120);
    if (typeof handlers[name] !== "function") throw new Error(`No resolver ${name}`);
    return handlers[name](payload);
  };
  var view = {
    theme: { enable: async () => {
    } },
    getContext: async () => surface === "widget" ? { extension: { type: "dashboards:widget", config: Object.keys(config).length ? config : null, context: { dashboardId: "preview-dashboard", widgetId: "preview-widget" }, entryPoint } } : { extension: { gadgetConfiguration: config, entryPoint } },
    submit: async (values) => {
      if (surface === "widget") throw new Error("view is not submittable");
      window.__submitted = values;
      const out = document.createElement("pre");
      out.id = "submitted";
      out.textContent = `view.submit(${JSON.stringify(values)})`;
      document.body.appendChild(out);
    }
  };
  var router = {
    open: async (url) => {
      console.log("[preview] router.open", url);
      let out = document.getElementById("routerOpen");
      if (!out) {
        out = document.createElement("pre");
        out.id = "routerOpen";
        document.body.appendChild(out);
      }
      out.textContent = `router.open(${url})`;
    }
  };

  // src/shared/strings.en.json
  var strings_en_default2 = {
    "kpi.tone.good": "marked as good",
    "kpi.tone.bad": "marked as a concern",
    "table.empty": "Nothing to show.",
    "loading.jira": "Loading Jira data\u2026",
    "form.missing": 'Choose a value for "{label}" first.',
    "form.emptyChoice": "There is nothing to choose from.",
    "ui.readFailed": "The app could not read Jira data.",
    "ui.genericError": "Something went wrong.",
    "ui.nothingMatches": "Nothing matches.",
    "ui.searchFailed": "Search failed: {message}",
    "ui.saving": "Saving...",
    "ui.saveFailed": "Could not save: {message}",
    "ui.unknownError": "unknown error",
    "finder.placeholder": "Type to find one",
    "finder.aria": "Find",
    "input.notNumber": "{name} is missing or not a number.",
    "input.empty": "{name} is empty.",
    "input.tooLong": "{name} is longer than {max} characters.",
    "input.unbalanced": "{name} has unbalanced parentheses.",
    "rate.againMinutes": "Try again in about {minutes} minutes.",
    "rate.againOneMinute": "Try again in about 1 minute.",
    "rate.againTopOfHour": "Try again after the top of the hour (UTC).",
    "rate.globalQuota": "This app has used up its hourly allowance of Jira calls, which every site that uses it shares.",
    "rate.tenantQuota": "This site has used up the app's hourly allowance of Jira calls.",
    "rate.limiting": "Jira is rate limiting this site right now. Try again in a minute.",
    "error.refused": "Jira refused access. Check that you can see this board or project in Jira, then open the gadget menu and choose Configure to pick one you can see.",
    "error.notFound": "Jira could not find what this gadget points to (a board, sprint or filter). It may have been deleted or you may lack permission. Open the gadget menu, choose Configure, and pick it again.",
    "error.rejected": "Jira rejected the request: {message}",
    "error.ownJql": "Jira rejected the {what}: {why} Open the gadget menu, choose Configure, and fix the JQL.",
    "error.server": "Jira is having trouble right now (error {status}). Try again in a minute.",
    "error.other": "Jira error {status}: {message}",
    "error.unexpected": "The app hit an unexpected problem. Try again in a minute. If it keeps happening, write to support@cooloffapp.com.",
    "board.noSprints": "This board has no sprints.",
    "bugs.agesOldest": "The ages shown cover the oldest {count}, so the median and the age bands lean old.",
    "bugs.openReadFailed": "Open bugs could not be read on their own ({message}), so the ages shown come from the newest bugs only.",
    "bugs.escapeLowerBound": "The escape rate is a lower bound.",
    "notice.bugs.none": 'No bug matched the filter that is still open or was resolved in the last {months}, so there is nothing to measure. Open the gadget menu, choose Configure, and check the JQL (the default is "issuetype = Bug") or choose more months.',
    "notice.bugs.typeHint": 'If your site calls bugs something else, for example Defect or Fault, use that name in the JQL, such as "issuetype = Defect".',
    "notice.bugs.whoOne": "The one bug that matched was not",
    "notice.bugs.whoNone": "None of the {n} bugs that matched was",
    "notice.bugs.noneResolved": "{who} resolved in the last {months}, so time to fix and reopen rate have nothing to measure yet.",
    "notice.estimate.noTime": "{issues} matched, but this site does not seem to track time: none has an original estimate or logged time. What it can show is story points against cycle time, below.",
    "notice.estimate.noneMatched": "No issue matched the filter and was resolved in the last {days} days. Open the gadget menu, choose Configure, and check the JQL or choose a longer period.",
    "notice.estimate.noEstimate": "{issues} matched, but none has both an original estimate and logged time ({estimate} with an estimate, {spent} with logged time). Set Original estimate and log work on issues to see how accurate the estimates are.",
    "notice.sprint.empty": "This sprint has no issues in it, so there is nothing to compare. Add issues to the sprint, or pick another sprint above.",
    "notice.plain.grew": "Work equal to {pct}% of the commitment was added after the sprint started",
    "notice.plain.lessThanOne": "less than 1",
    "notice.plain.noGrowth": "No work was added after the sprint started",
    "notice.plain.moved": "({added} added, {removed} removed)",
    "notice.plain.delivered": "; {pct}% of the original commitment was delivered",
    "notice.estimate.plainTasksOne": "1 task",
    "notice.estimate.plainTasks": "{n} tasks",
    "notice.estimate.plain": "{within}% of the {tasks} with an estimate and logged time ended within 25% of their estimate; the typical task took x{ratio} of its estimate.",
    "licensing.noActiveLicense": "This app has no active license on this site. A site admin can start or renew the subscription in Atlassian Administration (admin.atlassian.com).",
    "jira.cutSlow": "Jira answered slowly, so the report covers only part of the {what}. Try again, or narrow the filter.",
    "jira.cutMore": "More than {limit} {what} matched; the report covers the first {limit}. Narrow the filter for exact numbers.",
    "jira.tooLong": "Jira took too long to answer. Narrow the filter or the period.",
    "jira.answered429": "Jira answered 429 ({reason})",
    "jira.rateLimited": "rate limited",
    "jira.answered": "Jira answered {status}",
    "jira.removedScanFailed": "Removed issues could not be searched ({why}). Committed, removed, churn and delivered figures are understated; treat them as partial.",
    "coverage.spanOne": "on {from}",
    "coverage.spanRange": "{from} to {to}",
    "coverage.window": "issues resolved in the last {days} days",
    "coverage.windowCutOne": "only {issues} was read, resolved {span}; more were resolved in the last {days} days",
    "coverage.windowCutMany": "only {issues} were read, resolved {span}; more were resolved in the last {days} days",
    "coverage.what": "Reopen rate and time to fix",
    "coverage.whatEscape": "Reopen rate, time to fix and escape rate",
    "coverage.head": "{what} use the {bugs} read, created {span}, not every bug of the last {months}.",
    "coverage.agesAll": "Open-bug ages use all {open}.",
    "coverage.agesOldest": "Open-bug ages use the oldest {open}; more are open.",
    "coverage.agesNewest": "Open-bug ages could not be read on their own and cover only the newest bugs.",
    "chart.line": "Line chart",
    "chart.bar": "Bar chart",
    "chart.range": "Range chart",
    "chart.scatter": "Estimate against time spent",
    "chart.noData": "no data",
    "chart.lineSeries": "{name}: {points}",
    "chart.barDetail": "{label} {value}{unit}",
    "chart.rangeTitle": "{label}: {p25}-{p75}{unit}, median {median}{unit}, n={n}",
    "chart.rangeRow": "{label}: median {median}{unit}, {p25} to {p75}{unit}, {n} issues",
    "chart.scatterDetail": "{n} issues, {over} took longer than estimated and {rest} took the same or less",
    "chart.estimateAxis": "estimate (h)",
    "jira.invalidSprint": "Invalid sprint id",
    "jira.whatSprintIssues": "sprint issues",
    "jira.whatRecentChanges": "recently changed board issues",
    "jira.removalsMaybeMissing": "Some removals may be missing.",
    "jira.whyNoFilter": "the board has no filter"
  };

  // src/shared/strings.js
  var KEYS2 = Object.keys(strings_en_default2);
  function t2(key, params2 = {}) {
    const text = strings_en_default2[key];
    if (text === void 0) throw new Error(`No string for key "${key}".`);
    return text.replace(/\{([a-z0-9]+)\}/gi, (whole, name) => name in params2 ? String(params2[name]) : whole);
  }

  // src/shared/charts.js
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var W = 520;
  var PAD = { l: 38, r: 10, t: 10, b: 24 };
  function niceMax(v) {
    if (v <= 0) return 1;
    const p = 10 ** Math.floor(Math.log10(v));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }
  function yAxis(max, h) {
    const ticks = [0, 0.5, 1].map((f) => f * max);
    return ticks.map((t3) => {
      const y = PAD.t + h - t3 / max * h;
      return `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${y}" y2="${y}" class="grid"/><text x="${PAD.l - 5}" y="${y + 3}" class="axis" text-anchor="end">${Math.round(t3 * 10) / 10}</text>`;
    }).join("");
  }
  function lineChart({ labels, series, height = 170, label = t2("chart.line") }) {
    const h = height - PAD.t - PAD.b;
    const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values.filter((v) => v != null))));
    const w = W - PAD.l - PAD.r;
    const x = (i) => PAD.l + (labels.length <= 1 ? w / 2 : i / (labels.length - 1) * w);
    const y = (v) => PAD.t + h - v / max * h;
    const paths = series.map((s) => {
      let d = "";
      let pen = false;
      s.values.forEach((v, i) => {
        if (v == null) {
          pen = false;
          return;
        }
        d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
        pen = true;
      });
      const dots = s.values.map((v, i) => v == null ? "" : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.5" class="dot ${s.cls}"><title>${esc(s.name)} ${esc(labels[i])}: ${v}</title></circle>`).join("");
      return `<path d="${d}" class="line ${s.cls}"/>${dots}`;
    }).join("");
    const every = Math.max(1, Math.ceil(labels.length / 7));
    const edge = (v) => Math.min(Math.max(v, PAD.l + 12), W - PAD.r - 12);
    const xt = labels.map((l, i) => i % every === 0 ? `<text x="${edge(x(i)).toFixed(1)}" y="${height - 6}" class="axis" text-anchor="middle">${esc(l)}</text>` : "").join("");
    const detail = series.map((s) => {
      const pts = s.values.map((v, i) => v == null ? "" : `${labels[i]} ${v}`).filter(Boolean);
      return t2("chart.lineSeries", { name: s.name, points: pts.length ? pts.join(", ") : t2("chart.noData") });
    }).join(". ");
    return `<svg viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(`${label}. ${detail}`)}">${yAxis(max, h)}${paths}${xt}</svg>`;
  }
  function barChart({ bars, height = 170, label = t2("chart.bar"), unit = "" }) {
    const h = height - PAD.t - PAD.b;
    const max = niceMax(Math.max(1, ...bars.map((b) => b.parts.reduce((s, p) => s + p.value, 0))));
    const w = W - PAD.l - PAD.r;
    const slot = w / Math.max(bars.length, 1);
    const bw = Math.min(46, slot * 0.7);
    const body = bars.map((b, i) => {
      const cx = PAD.l + slot * i + slot / 2;
      let acc = 0;
      const rects = b.parts.filter((p) => p.value > 0).map((p) => {
        const bh = p.value / max * h;
        const yy = PAD.t + h - (acc + p.value) / max * h;
        acc += p.value;
        return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" class="bar ${p.cls}"><title>${esc(b.label)} ${esc(p.name || "")}: ${p.value}${unit}</title></rect>`;
      }).join("");
      const total = b.parts.reduce((s, p) => s + p.value, 0);
      const val = total > 0 ? `<text x="${cx}" y="${PAD.t + h - total / max * h - 3}" class="axis" text-anchor="middle">${Math.round(total * 10) / 10}</text>` : "";
      return `${rects}${val}<text x="${cx}" y="${height - 6}" class="axis" text-anchor="middle">${esc(b.label)}</text>`;
    }).join("");
    const detail = bars.length ? bars.map((b) => t2("chart.barDetail", { label: b.label, value: Math.round(b.parts.reduce((s, p) => s + p.value, 0) * 10) / 10, unit })).join(", ") : t2("chart.noData");
    return `<svg viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(`${label}. ${detail}`)}">${yAxis(max, h)}${body}</svg>`;
  }

  // src/shared/html.js
  var Raw = class {
    constructor(s) {
      this.s = s;
    }
    toString() {
      return this.s;
    }
  };
  var raw = (s) => new Raw(String(s ?? ""));
  var render = (v) => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(render).join("") : v == null || v === false ? "" : esc(v);
  var html = (strings, ...vals) => raw(strings.reduce((acc, s, i) => acc + s + (i < vals.length ? render(vals[i]) : ""), ""));
  var num = (n, digits = 1) => n == null ? "\u2013" : Number(n).toLocaleString("en-US", { maximumFractionDigits: digits });
  var pct = (n) => n == null ? "\u2013" : `${num(n)}%`;
  var plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  // src/shared/components.js
  var TONE_TEXT = { good: t2("kpi.tone.good"), bad: t2("kpi.tone.bad") };
  var issueLink = (key) => html`<a class="key" href="/browse/${key}" data-issue="${key}">${key}</a>`;
  var kpi = (label, value, sub = "", tone = "") => html`<div class="kpi ${tone}"><div class="kpi-v">${value}${TONE_TEXT[tone] ? html`<span class="sr">, ${TONE_TEXT[tone]}</span>` : ""}</div><div class="kpi-l">${label}</div>${sub ? html`<div class="kpi-s">${sub}</div>` : ""}</div>`;
  var card = (title2, body, note = "") => html`<section class="card"><h3>${title2}</h3>${raw(body)}${note ? html`<p class="note">${note}</p>` : ""}</section>`;
  var banner = (kind, text) => html`<div class="banner ${kind}" role="${kind === "error" ? "alert" : "status"}">${text}</div>`;
  var warnings = (list) => list && list.length ? list.map((w) => banner("warn", w)).join("") : "";
  function table(cols, rows, empty = t2("table.empty")) {
    if (!rows.length) return html`<p class="note">${empty}</p>`;
    const head = cols.map((c) => html`<th class="${c.right ? "r" : ""}">${c.label}</th>`).join("");
    const body = rows.map((r) => `<tr>${cols.map((c) => html`<td class="${c.right ? "r" : ""}">${c.get ? c.get(r) : r[c.key]}</td>`).join("")}</tr>`).join("");
    return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }
  var legend = (items) => html`<div class="legend">${items.map(([cls, name]) => html`<span><i class="sw ${cls}"></i>${name}</span>`)}</div>`;
  var loading = (text = t2("loading.jira")) => html`<div class="loading" role="status">${text}</div>`;
  var firstMissing = (fields, values) => {
    const f = fields.find((x) => x.required && !String(values[x.name] ?? "").trim());
    return f ? f.requiredMessage || t2("form.missing", { label: f.label }) : "";
  };
  var emptyChoiceNote = (field, options) => field.type === "select" && field.required && !options.length ? field.emptyMessage || t2("form.emptyChoice") : "";

  // src/shared/widgetConfig.js
  function readConfig(ctx) {
    const ext = ctx && ctx.extension;
    if (!ext) return {};
    const classic = ext.gadgetConfiguration;
    if (classic && typeof classic === "object") return classic;
    const widget2 = ext.config;
    if (widget2 && typeof widget2 === "object") return widget2;
    return {};
  }

  // src/shared/widgetSave.js
  function isWidgetContext(ctx) {
    const ext = ctx && ctx.extension;
    if (!ext) return false;
    if (ext.type === "dashboards:widget") return true;
    if (ext.type === "jira:dashboardGadget") return false;
    return ext.gadgetConfiguration === void 0 && ext.config !== void 0;
  }
  async function prepareSave(ctx, { view: view3, loadBridge }) {
    if (!isWidgetContext(ctx)) return { surface: "gadget", save: (config2) => view3.submit(config2) };
    const bridge = await loadBridge();
    let latest = null;
    await bridge.widgetEdit.onProductSave(async (config2) => latest ?? config2);
    if (bridge.widgetEdit.onSaveError) bridge.widgetEdit.onSaveError((error) => console.error("Widget save failed:", error && error.message));
    return {
      surface: "widget",
      save: async (config2) => {
        latest = config2;
        await bridge.widgetEdit.updateConfig(config2);
        if (bridge.widget && bridge.widget.setPreviewConfig) bridge.widget.setPreviewConfig(config2);
      }
    };
  }

  // src/shared/issueLinks.js
  var linkOf = (ev) => ev && ev.target && ev.target.closest ? ev.target.closest("a[data-issue]") : null;
  function handleIssueClick(ev, { open, fallback }) {
    const a = linkOf(ev);
    if (!a) return false;
    ev.preventDefault();
    const href = a.getAttribute("href");
    Promise.resolve().then(() => open(href)).catch(() => fallback(href));
    return true;
  }

  // src/shared/ui.js
  async function call(name, payload = {}) {
    const res = await invoke(name, payload);
    if (!res || res.ok !== true) {
      const e = new Error(res && res.error && res.error.message || t2("ui.readFailed"));
      e.status = res && res.error && res.error.status;
      throw e;
    }
    return res.data;
  }
  var root = () => document.getElementById("root");
  var openIssueLinks = (target) => {
    target.addEventListener("click", (ev) => handleIssueClick(ev, {
      open: (href) => router.open(href),
      fallback: (href) => {
        if (typeof window !== "undefined" && window.open) window.open(href, "_blank", "noopener");
      }
    }));
  };
  function fitChartText() {
    for (const svg of root().querySelectorAll("svg[viewBox]")) {
      const width = svg.getBoundingClientRect().width;
      const box = svg.viewBox.baseVal;
      if (width > 0 && box && box.width > 0) svg.style.setProperty("--k", (box.width / width).toFixed(3));
    }
  }
  var watching = false;
  var setView = (markup) => {
    root().innerHTML = markup;
    fitChartText();
    if (!watching && typeof ResizeObserver !== "undefined") {
      watching = true;
      new ResizeObserver(fitChartText).observe(root());
    }
  };
  var showError = (e) => setView(banner("error", e && e.message ? e.message : t2("ui.genericError")));
  var optionTags = (options, current) => options.map((o) => html`<option value="${o.value}" ${String(o.value) === String(current) ? "selected" : ""}>${o.label}</option>`).join("");
  function control(f, value, options) {
    const finder = f.search ? html`<input type="search" class="find" data-for="${f.name}" placeholder="${f.searchPlaceholder || t2("finder.placeholder")}" aria-label="${f.searchPlaceholder || t2("finder.aria")}">` : "";
    if (f.type === "select") return html`${raw(finder)}<select name="${f.name}">${raw(optionTags(options, value))}</select>`;
    if (f.type === "textarea") return html`<textarea name="${f.name}" rows="3" placeholder="${f.placeholder || ""}">${value}</textarea>`;
    return html`<input name="${f.name}" type="${f.type || "text"}" value="${value}" placeholder="${f.placeholder || ""}">`;
  }
  async function runEdit({ title: title2, fields, load, transform }, config2, saver) {
    let extra = load ? await load(config2) : {};
    const rows = fields.map((f) => {
      const value = config2[f.name] ?? f.default ?? "";
      const options = f.options || extra[f.name] || [];
      const empty = emptyChoiceNote(f, options);
      return html`<label class="field"><span>${f.label}</span>${raw(control(f, value, options))}${empty ? html`<small class="problem" role="status">${empty}</small>` : ""}${f.help ? html`<small>${f.help}</small>` : ""}</label>`;
    });
    setView(html`<form id="cfg"><h2>${title2}</h2>${raw(rows.join(""))}<button type="submit" class="primary">Save</button><p id="cfg-status" role="status"></p></form>`);
    const form = document.getElementById("cfg");
    const status = document.getElementById("cfg-status");
    for (const f of fields.filter((x) => x.search)) {
      const box = form.querySelector(`input[data-for="${f.name}"]`);
      const select = form.querySelector(`select[name="${f.name}"]`);
      let timer = null;
      box.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          try {
            const found = await f.search(box.value.trim());
            extra = { ...extra, [f.name]: found };
            select.innerHTML = optionTags(found, select.value);
            status.textContent = found.length ? "" : t2("ui.nothingMatches");
          } catch (e) {
            status.textContent = t2("ui.searchFailed", { message: e && e.message ? e.message : t2("ui.unknownError") });
          }
        }, 300);
      });
    }
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const data = new FormData(form);
      const out = {};
      for (const f of fields) out[f.name] = String(data.get(f.name) ?? "").trim();
      const missing = firstMissing(fields, out);
      if (missing) {
        status.textContent = missing;
        return;
      }
      status.textContent = t2("ui.saving");
      try {
        await saver.save(transform ? transform(out, extra) : out);
        status.textContent = "Saved.";
      } catch (e) {
        status.textContent = t2("ui.saveFailed", { message: e && e.message ? e.message : t2("ui.unknownError") });
      }
    });
  }
  async function bootApp({ main, edit }) {
    openIssueLinks(root());
    try {
      await view.theme.enable();
    } catch {
    }
    setView(loading());
    try {
      const ctx = await view.getContext();
      const config2 = readConfig(ctx);
      if (ctx && ctx.extension && ctx.extension.entryPoint === "edit") {
        const saver = await prepareSave(ctx, { view, loadBridge: () => Promise.resolve().then(() => (init_dashboardsBridgeMock(), dashboardsBridgeMock_exports)) });
        await runEdit(edit, config2, saver);
      } else await main(config2);
    } catch (e) {
      showError(e);
    }
  }

  // src/shared/notices.js
  function sprintNotice(d) {
    const s = d.summary;
    if (s.committedCount === 0 && s.addedCount === 0 && s.removedCount === 0 && s.addedThenRemovedCount === 0 && s.finalScope === 0) return t2("notice.sprint.empty");
    return "";
  }
  function plainSummary(d) {
    const s = d.summary;
    if (d.scopePartial || !s || !s.committedCount || s.creepPct == null) return "";
    const rounded = Math.round(s.creepPct);
    const grew = s.creepPct > 0 ? t2("notice.plain.grew", { pct: rounded < 1 ? t2("notice.plain.lessThanOne") : rounded }) : t2("notice.plain.noGrowth");
    const moved = t2("notice.plain.moved", { added: plural(s.addedCount, "issue"), removed: s.removedCount });
    const done = s.deliveredOfCommitmentPct == null ? "" : t2("notice.plain.delivered", { pct: Math.round(s.deliveredOfCommitmentPct) });
    return `${grew} ${moved}${done}.`;
  }

  // src/ui/main.js
  var shortDay = (iso2) => iso2.slice(5).replace("-", "/");
  var when = (ms) => new Date(ms).toISOString().slice(5, 10).replace("-", "/");
  function view2(d, { plainSentence = false } = {}) {
    const s = d.summary;
    const u = d.unit === "points" ? "pts" : "issues";
    const rows = (list) => list;
    const partial = !!d.scopePartial;
    const partialNote = "incomplete: removed issues not found";
    const creepTone = partial || s.creepPct == null ? "" : s.creepPct > 20 ? "bad" : s.creepPct <= 10 ? "good" : "";
    const kpis = html`<div class="kpis">
    ${raw(kpi("Committed at start", partial ? "\u2013" : num(s.committed), partial ? partialNote : d.unit === "points" ? `${plural(s.committedCount, "issue")}, in points` : plural(s.committedCount, "issue")))}
    ${raw(kpi("Added", `${s.added ? "+" : ""}${num(s.added)}`, `${plural(s.addedCount, "issue")}, ${s.lateAddedCount} in the second half`, creepTone))}
    ${raw(kpi("Removed", partial ? "\u2013" : `${s.removed ? "\u2212" : ""}${num(s.removed)}`, partial ? partialNote : plural(s.removedCount, "issue") + (s.addedThenRemovedCount ? `, ${s.addedThenRemovedCount} came and went` : "")))}
    ${raw(kpi("Scope creep", partial ? "\u2013" : pct(s.creepPct), partial ? partialNote : "added \xF7 committed", creepTone))}
    ${raw(kpi("Churn", partial ? "\u2013" : pct(s.churnPct), partial ? partialNote : "(added + removed) \xF7 committed"))}
    ${raw(kpi("Commitment delivered", partial ? "\u2013" : pct(s.deliveredOfCommitmentPct), partial ? partialNote : `${num(s.completedCommitted)} of ${num(s.committed)} ${u}`))}
  </div>`;
    const labels = d.series.map((p) => shortDay(p.day));
    const trend = card(
      "Scope and completed work, day by day (UTC)",
      lineChart({ labels, series: [{ name: "Scope", values: d.series.map((p) => p.scope), cls: "a" }, { name: "Done", values: d.series.map((p) => p.done), cls: "c" }], label: "Sprint scope and done per day" }) + legend([["a", `Scope (${u})`], ["c", "Done"]]),
      s.estimateDelta ? `Re-estimates inside the sprint moved scope by ${s.estimateDelta > 0 ? "+" : ""}${num(s.estimateDelta)} ${u}.` : ""
    );
    const flow = card(
      "What changed",
      barChart({
        bars: [
          ...partial ? [] : [{ label: "Committed", parts: [{ value: s.committed, cls: "a", name: "committed" }] }],
          { label: "Added", parts: [{ value: s.added, cls: "b", name: "added" }] },
          ...partial ? [] : [{ label: "Removed", parts: [{ value: s.removed, cls: "d", name: "removed" }] }],
          { label: "Final", parts: [{ value: s.finalScope, cls: "a", name: "final scope" }] },
          { label: "Done", parts: [{ value: s.completed, cls: "c", name: "completed" }] }
        ],
        label: partial ? "Added, final and done" : "Committed, added, removed, final and done"
      }),
      partial ? "Committed and removed are not shown: the removed issues could not be searched." : ""
    );
    const cols = (extra) => [
      { label: "Issue", get: (r) => raw(html`${issueLink(r.key)} ${r.summary}`) },
      { label: "Day", right: true, get: (r) => `${r.day}` },
      { label: u, right: true, get: (r) => num(r.weight) },
      ...extra || []
    ];
    const added = card("Added after the start", table(cols([{ label: "By", get: (r) => r.author || "(created in sprint)" }, { label: "Done", right: true, get: (r) => r.completed ? "\u2713" : "" }]), rows(d.added), "Nothing was added after the start."));
    const removed = card("Removed", table(cols([{ label: "By", get: (r) => r.author || "" }]), rows(d.removed), partial ? "Not known: the removed issues could not be searched." : "Nothing was removed."));
    const gone = d.addedThenRemoved.length ? card("Added, then removed again", table(cols([{ label: "By", get: (r) => r.author || "" }]), rows(d.addedThenRemoved))) : "";
    const est = d.estimateChanges.length ? card("Re-estimated while in the sprint", table([
      { label: "Issue", get: (r) => raw(html`${issueLink(r.key)} ${r.summary}`) },
      { label: "From", right: true, get: (r) => num(r.from) },
      { label: "To", right: true, get: (r) => num(r.to) },
      { label: "On", right: true, get: (r) => r.at ? when(r.at) : "" }
    ], d.estimateChanges)) : "";
    const sentence = plainSentence ? plainSummary(d) : "";
    const sentenceHtml = sentence ? html`<p class="note">${sentence}</p>` : "";
    return html`${raw(warnings([sprintNotice(d), ...d.warnings].filter(Boolean)))}${raw(sentenceHtml)}${raw(kpis)}<div class="grid">${raw(trend)}${raw(flow)}</div>${raw(added)}${raw(removed)}${raw(gone)}${raw(est)}`;
  }
  async function render2(config2, viewOpts = {}) {
    const sprints = await call("listSprints", { boardId: config2.boardId });
    if (!sprints.length) return setView(banner("warn", "This board has no active or closed sprints yet."));
    let latest = 0;
    const draw = async (sprint) => {
      const mine = ++latest;
      const opts = sprints.map((s) => html`<option value="${s.id}" ${s.id === sprint.id ? "selected" : ""}>${s.name}${s.state === "active" ? " (active)" : ""}</option>`).join("");
      const head = html`<div class="bar-top"><span class="title">Scope creep &amp; churn</span><select id="sprint" aria-label="Sprint">${raw(opts)}</select><span class="meta">${config2.boardName || ""}</span></div>`;
      const show = (body) => {
        setView(head + body);
        document.getElementById("sprint").addEventListener("change", (e) => draw(sprints.find((s) => String(s.id) === e.target.value)));
      };
      show(loading());
      try {
        const d = await call("sprintScope", { boardId: config2.boardId, sprintId: sprint.id });
        if (mine === latest) show(d.empty ? banner("warn", d.reason) : view2(d, viewOpts));
      } catch (e) {
        if (mine === latest) show(banner("error", e.message));
      }
    };
    await draw(sprints.find((s) => String(s.id) === String(config2.sprintId)) || sprints[0]);
  }
  async function renderMain(config2, { guessFirstBoard = false, plainSentence = false } = {}) {
    if (config2.boardId) return render2(config2, { plainSentence });
    if (!guessFirstBoard) return setView(banner("warn", "Open the gadget menu, choose Configure, and pick a board."));
    const boards = await call("listBoards", {});
    if (!boards.length) return setView(banner("warn", "No Scrum or team-managed board is visible to you. Create one, or ask for access, then open the gadget menu and choose Configure."));
    const first = boards[0];
    await render2({ ...config2, boardId: first.id, boardName: `${first.name} (first board in your list; open the gadget menu and choose Configure to pick another)` }, { plainSentence });
  }

  // src/ui/edit.js
  var toOption = (b) => ({ value: b.id, label: b.project ? `${b.name} (${b.project})` : b.name });
  var editForm = {
    title: "Scope creep & churn: choose a board",
    fields: [
      {
        name: "boardId",
        label: "Scrum board",
        type: "select",
        help: "Scrum and team-managed boards. The list shows the first 200; type part of a name to search them all. You can switch sprint inside the gadget.",
        search: async (text) => (await call("listBoards", { query: text })).map(toOption),
        searchPlaceholder: "Find a board by name",
        required: true,
        requiredMessage: "Choose a board first. If the list is empty, clear the search box. If it is still empty, create a Scrum or team-managed board or ask for access to one.",
        emptyMessage: "No Scrum or team-managed board is visible to you. Create a Scrum or team-managed project with a board, or ask for access to one, then open Configure again."
      }
    ],
    load: async (config2) => {
      const options = (await call("listBoards", {})).map(toOption);
      if (config2.boardId && !options.some((o) => String(o.value) === String(config2.boardId))) {
        options.unshift({ value: config2.boardId, label: config2.boardName || `Board ${config2.boardId}` });
      }
      return { boardId: options };
    },
    transform: (values, loaded) => {
      const hit = loaded.boardId.find((o) => String(o.value) === values.boardId);
      return { ...values, boardName: hit ? hit.label : "" };
    }
  };

  // src/ui/index.js
  bootApp({ main: renderMain, edit: editForm });
})();
