var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};

// packages/jsr/model/src/types/icon-types.ts
var init_icon_types = __esm({
  "packages/jsr/model/src/types/icon-types.ts"() {
  }
});

// packages/jsr/model/src/types/media-types.ts
var imageTypes, assetTypes;
var init_media_types = __esm({
  "packages/jsr/model/src/types/media-types.ts"() {
    imageTypes = [
      "png",
      "jpg",
      "jpeg",
      "gif",
      "svg",
      "PNG",
      "JPG",
      "JPEG",
      "GIF",
      "SVG",
      "mov",
      "mp4"
    ];
    assetTypes = imageTypes.concat([
      "pdf",
      "zip",
      "html",
      "htm",
      "yaml",
      "xls",
      "xlsx",
      "xlsm",
      "csv",
      "pkt",
      "css",
      "kt",
      "json",
      "java",
      "py",
      "js",
      "marp",
      "excalidraw"
    ]);
  }
});

// packages/jsr/model/src/types/calendar-types.ts
var init_calendar_types = __esm({
  "packages/jsr/model/src/types/calendar-types.ts"() {
  }
});

// packages/jsr/model/src/types/learning-objects.ts
var init_learning_objects = __esm({
  "packages/jsr/model/src/types/learning-objects.ts"() {
  }
});

// packages/jsr/model/src/types/type-utils.ts
function isCompositeLo(lo) {
  return loCompositeTypes.includes(lo.type);
}
var simpleTypes, loCompositeTypes, loTypes, preOrder;
var init_type_utils = __esm({
  "packages/jsr/model/src/types/type-utils.ts"() {
    simpleTypes = [
      "note",
      "archive",
      "web",
      "github",
      "panelnote",
      "paneltalk",
      "panelvideo",
      "podcast",
      "talk",
      "book",
      "lab",
      "tutorial",
      "notebook",
      "whiteboard",
      "quiz"
    ];
    loCompositeTypes = ["unit", "side", "topic", "course"];
    loTypes = simpleTypes.concat(loCompositeTypes);
    preOrder = /* @__PURE__ */ new Map([
      ["course", 0],
      ["unit", 1],
      ["side", 2],
      ["topic", 3],
      ["talk", 4],
      ["tutorial", 5],
      ["book", 6],
      ["lab", 7],
      ["note", 8],
      ["web", 9],
      ["github", 10],
      ["archive", 11],
      ["panelnote", 12],
      ["paneltalk", 13],
      ["panelvideo", 14],
      ["podcast", 15],
      ["notebook", 16],
      ["whiteboard", 17],
      ["quiz", 18]
    ]);
  }
});

// packages/jsr/model/src/types/tutors-id-types.ts
var init_tutors_id_types = __esm({
  "packages/jsr/model/src/types/tutors-id-types.ts"() {
  }
});

// packages/jsr/model/src/types/index.ts
var init_types = __esm({
  "packages/jsr/model/src/types/index.ts"() {
    init_icon_types();
    init_media_types();
    init_calendar_types();
    init_learning_objects();
    init_type_utils();
    init_tutors_id_types();
  }
});

// packages/jsr/model/src/utils/lo-utils.ts
function flattenLos(los) {
  let result = [];
  los.forEach((lo) => {
    result.push(lo);
    if ("los" in lo) {
      result = result.concat(flattenLos(lo.los));
    }
  });
  return result;
}
function filterByType(list, type) {
  const los = flattenLos(list);
  return los.filter((lo) => lo.type === type);
}
function filterLos(los, type) {
  const talks = [];
  los.forEach((lo) => {
    if (lo.type === type) talks.push(lo);
  });
  return talks;
}
function fixRoutePaths(lo) {
  if (lo.route && lo.route[0] === "#") {
    lo.route = "/" + lo.route.slice(1);
  }
  if (lo.video && lo.video[0] === "#") {
    lo.video = "/" + lo.video.slice(1);
  }
  if (lo.route.endsWith("md") && lo.video) {
    lo.route = lo.video;
  }
}
function injectCourseUrl(los, id, url) {
  los.forEach((lo) => {
    if (lo.type === "archive") {
      const archive = lo;
      archive.route = `https://${lo.route?.replace(
        "/archive/{{COURSEURL}}",
        url
      )}/${archive.archiveFile}`;
    } else {
      lo.route = lo.route?.replace("{{COURSEURL}}", id);
    }
    lo.img = lo.img?.replace("{{COURSEURL}}", url);
    lo.video = lo.video?.replace("{{COURSEURL}}", id);
    if (lo.type == "talk" || lo.type == "paneltalk") {
      const talk = lo;
      talk.pdf = talk.pdf?.replace("{{COURSEURL}}", url);
    }
    if (lo.type === "tutorial") {
      const tutorial = lo;
      if (tutorial.pdf) {
        tutorial.pdf = tutorial.pdf?.replace("{{COURSEURL}}", url);
      }
    }
    if (lo.type == "lab") {
      const lab = lo;
      lab.pdf = lab.pdf?.replace("{{COURSEURL}}", url);
    }
    if (lo.type === "whiteboard") {
      const whiteboard = lo;
      whiteboard.excalidraw = whiteboard.excalidraw?.replace("{{COURSEURL}}", url);
    }
    fixRoutePaths(lo);
  });
}
function removeUnknownLos(los) {
  for (let i = los.length - 1; i >= 0; i--) {
    if (los[i].type === "unknown") {
      los.splice(i, 1);
    }
  }
}
function allVideoLos(los) {
  const allVideoLos2 = [];
  for (const lo of los) {
    if (lo.video) {
      allVideoLos2.push(lo);
    }
  }
  return allVideoLos2;
}
function removeLeadingHashes(str) {
  const hashIndex = str.lastIndexOf("#");
  return hashIndex >= 0 ? str.substring(hashIndex + 1) : str;
}
function getPanels(los) {
  return {
    panelVideos: filterLos(los, "panelvideo"),
    panelTalks: filterLos(los, "paneltalk"),
    panelNotes: filterLos(los, "panelnote"),
    panelPodcasts: filterLos(los, "podcast")
  };
}
function getUnits(los) {
  let standardLos = los?.filter(
    (lo) => lo.type !== "unit" && lo.type !== "panelvideo" && lo.type !== "paneltalk" && lo.type !== "panelnote" && lo.type !== "side" && lo.type !== "podcast"
  );
  standardLos = sortLos(standardLos);
  return {
    units: los?.filter((lo) => lo.type === "unit"),
    sides: los?.filter((lo) => lo.type === "side"),
    standardLos
  };
}
function hasOrder(lo) {
  const order = lo.frontMatter?.order;
  return order !== void 0 && order !== null && order !== "" && Number.isFinite(Number(order));
}
function sortLos(los) {
  const orderedLos = los.filter((lo) => hasOrder(lo));
  const unOrderedLos = los.filter((lo) => !hasOrder(lo));
  orderedLos.sort(
    (a, b) => a.frontMatter.order - b.frontMatter.order
  );
  return orderedLos.concat(unOrderedLos);
}
function loadIcon(lo) {
  if (lo.frontMatter && lo.frontMatter.icon) {
    return {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      type: lo.frontMatter.icon["type"],
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      color: lo.frontMatter.icon["color"]
    };
  }
  return void 0;
}
function crumbs(lo, los) {
  if (lo) {
    if (lo.route.endsWith("/")) {
      lo.route = lo.route.slice(0, -1);
    }
    crumbs(lo.parentLo, los);
    los.push(lo);
  }
}
function setShowHide(lo, status) {
  lo.hide = status;
  if (isCompositeLo(lo)) {
    const compositeLo = lo;
    for (const childLo of compositeLo.los) {
      setShowHide(childLo, status);
    }
  }
}
function getPanoptoUrls(id) {
  const { host, sessionId } = resolvePanoptoHostAndId(id);
  const embedUrl = `https://${host}/Panopto/Pages/Embed.aspx?id=${sessionId}&autoplay=false&offerviewer=true&showtitle=true&showbrand=true&captions=false&interactivity=all`;
  const viewerUrl = `https://${host}/Panopto/Pages/Viewer.aspx?id=${sessionId}`;
  return { embedUrl, viewerUrl };
}
function resolvePanoptoHostAndId(id) {
  const trimmed = id.trim();
  if (trimmed.includes("|")) {
    const [host, sessionId] = trimmed.split("|", 2);
    return { host, sessionId };
  }
  try {
    const url = new URL(trimmed);
    return { host: url.hostname, sessionId: url.searchParams.get("id") ?? "" };
  } catch {
    return { host: "", sessionId: trimmed };
  }
}
var init_lo_utils = __esm({
  "packages/jsr/model/src/utils/lo-utils.ts"() {
    init_types();
  }
});

// packages/jsr/model/src/utils/course-utils.ts
function createCompanions(course) {
  course.companions = {
    show: true,
    bar: []
  };
  const companionsList = [
    {
      key: "slack",
      type: "slack",
      target: "_blank",
      tip: "Go to module Slack channel"
    },
    {
      key: "zoom",
      type: "zoom",
      target: "_blank",
      tip: "Go to module Zoom meeting"
    },
    {
      key: "moodle",
      type: "moodle",
      target: "_blank",
      tip: "Go to module Moodle page"
    },
    {
      key: "youtube",
      type: "youtube",
      target: "_blank",
      tip: "Go to module YouTube channel"
    },
    {
      key: "teams",
      type: "teams",
      target: "_blank",
      tip: "Go to module Teams meeting"
    },
    {
      key: "podcast",
      type: "podcast",
      target: "_blank",
      tip: "Go to module Podcast"
    }
  ];
  companionsList.forEach((companionItem) => {
    const { key, type, target, tip } = companionItem;
    if (course.properties?.[key]) {
      course.companions.bar.push({
        link: course.properties[key],
        type,
        target,
        tip
      });
    }
  });
  if (course.properties?.companions) {
    for (const [key, value] of Object.entries(course.properties.companions)) {
      const companion = value;
      course.companions.bar.push({
        link: companion.link,
        type: key,
        target: "_blank",
        tip: companion.title
      });
    }
  }
  course.companions.show = course.companions.bar.length > 0;
}
function createWalls(course) {
  course.walls = [];
  course.wallMap = /* @__PURE__ */ new Map();
  ["talk", "tutorial", "note", "lab", "notebook", "podcast", "web", "archive", "github", "quiz"].forEach((type) => addWall(course, type));
  course.wallBar = {
    show: true,
    bar: []
  };
  course.walls?.forEach((wall) => {
    course.wallBar.bar.push(createWallLink(wall[0].type, course));
  });
}
function pluraliseLoType(type) {
  const irregular = irregularPlurals[type.toLowerCase()];
  if (irregular) return irregular;
  return /(s|x|z|ch|sh)$/i.test(type) ? `${type}es` : `${type}s`;
}
function createWallLink(type, course) {
  return {
    link: `/wall/${type}/${course.courseId}`,
    type,
    tip: `All ${pluraliseLoType(type)} in the course`,
    target: ""
  };
}
function addWall(course, type) {
  let los = filterByType(course.los, type);
  los = los.filter((lo) => lo.hide === false);
  if (los.length > 0) {
    course.walls?.push(filterByType(course.los, type));
  }
  if (los.length > 0) {
    course.wallMap?.set(type, los);
  }
}
function loadPropertyFlags(course) {
  course.isPortfolio = course.properties?.portfolio === true;
  course.llm = course.properties?.llm;
  course.isPrivate = course.properties?.private === 1;
  course.areVideosHidden = course.properties?.hideVideos === true;
  course.footer = course.properties?.footer;
  course.areLabStepsAutoNumbered = course.properties?.labStepsAutoNumber === true;
  course.authLevel = course.properties?.auth;
  course.defaultPdfReader = "adobe";
  if (course.properties?.defaultPdfReader) {
    course.defaultPdfReader = course.properties.defaultPdfReader;
  }
  course.pdfOrientation = "landscape";
  if (course.properties?.pdfOrientation) {
    course.pdfOrientation = course.properties.pdfOrientation;
  }
  if (course.enrollment) {
    course.hasEnrollment = true;
  }
  if (course.calendar) {
    course.hasCalendar = true;
  }
  course.hasWhiteboard = course.properties?.whiteboard === 1;
  course.ignorePin = course.properties?.ignorepin?.toString();
  if (course.properties?.icon && typeof course.properties.icon === "object") {
    const icon = course.properties.icon;
    if (icon.type && icon.color) {
      course.icon = {
        type: icon.type,
        color: icon.color
      };
    }
  }
  course.los.forEach((lo) => {
    if (lo.hide) {
      setShowHide(lo, true);
    }
  });
}
function initCalendar(course, today = Date.now()) {
  try {
    if (!course.calendar) return;
    const calendarObj = course.calendar;
    const weeks = [];
    if (Array.isArray(calendarObj.weeks)) {
      for (const weekObj of calendarObj.weeks) {
        if (weekObj.date) {
          const isBreak = weekObj.week == null;
          const assessment = weekObj.assessment && typeof weekObj.assessment === "object" ? { name: weekObj.assessment.name, due: weekObj.assessment.due, percentage: weekObj.assessment.percentage, submission: weekObj.assessment.submission } : void 0;
          weeks.push({
            date: weekObj.date,
            title: weekObj.topic,
            type: isBreak ? "break" : "topic",
            dateObj: new Date(weekObj.date),
            weekNumber: weekObj.week ?? void 0,
            assessment
          });
        } else {
          const date = Object.keys(weekObj)[0];
          const weekData = weekObj[date];
          weeks.push({
            date,
            title: weekData.title,
            type: weekData.type,
            dateObj: new Date(date)
          });
        }
      }
    }
    if (weeks.length === 0) return;
    const currentWeek = weeks.find(
      (week, i) => today > Date.parse(week.date) && today <= Date.parse(weeks[i + 1]?.date)
    );
    course.courseCalendar = {
      title: calendarObj.title,
      year: calendarObj.year ? Number(calendarObj.year) : void 0,
      weeks,
      currentWeek
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn("Error loading calendar", { error: message });
  }
}
var irregularPlurals;
var init_course_utils = __esm({
  "packages/jsr/model/src/utils/course-utils.ts"() {
    init_lo_utils();
    irregularPlurals = {
      quiz: "quizzes"
    };
  }
});

// packages/jsr/model/src/utils/markdown-plugins.ts
function parseAttributes(raw) {
  const attrs = {};
  for (const match of raw.matchAll(ATTR_REGEX)) {
    attrs[match[1]] = match[2];
  }
  return attrs;
}
function resolveMime(src, requested) {
  if (requested) return requested;
  const ext = src.split(".").pop()?.toLowerCase() ?? "";
  return MIME_MAP[ext] ?? MIME_MAP.mp4;
}
function renderVideo(attrs) {
  const src = attrs.src ?? "";
  const type = resolveMime(src, attrs.type);
  const poster = attrs.poster ? ` poster="${attrs.poster}"` : "";
  if (src.includes("img")) {
    return `<div class="relative mx-auto w-full mb-4 border rounded-lg overflow-hidden" style="aspect-ratio: 16/9; ">
      <video controls class="absolute inset-0 h-full w-full"${poster}>
        <source src="${src}" type="${type}">
        Your browser does not support the video tag.
      </video>
    </div>`;
  } else {
    return `<div class="relative mx-auto w-full mb-4 border rounded-lg overflow-hidden" style="aspect-ratio: 16/9; ">
      <iframe title="title" class="absolute inset-0 h-full w-full" src="https://www.youtube.com/embed/${src}" 
        allow="encrypted-media" allowfullscreen></iframe>
      </div>`;
  }
}
function renderPodcast(attrs) {
  const episodeId = attrs.src ?? attrs.episode ?? "";
  const title2 = attrs.title ?? "Podcast Episode";
  if (!episodeId) {
    return `<div class="error">Podcast player requires episodeId attribute</div>`;
  }
  return `<iframe
    title="${title2}"
    data-testid="embed-iframe"
    style="border-radius:12px"
    src="https://open.spotify.com/embed/episode/${episodeId}?utm_source=generator?utm_source=generator"
    width="100%"
    height="152"
    frameBorder="0"
    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    loading="lazy"
  ></iframe>`;
}
function videoPlayer(md2) {
  md2.inline.ruler.before("text", "custom_video", (state, _silent) => {
    if (!state.src.startsWith(VIDEO_TOKEN, state.pos)) return false;
    const closeIdx = state.src.indexOf(VIDEO_CLOSE, state.pos + VIDEO_TOKEN.length);
    if (closeIdx === -1) return false;
    const token = state.push("custom_video", "", 0);
    token.content = state.src.slice(state.pos + VIDEO_TOKEN.length, closeIdx);
    token.markup = "::video";
    state.pos = closeIdx + VIDEO_CLOSE.length;
    return true;
  });
  md2.renderer.rules.custom_video = (tokens, idx, options2, env2, self) => {
    const attrs = parseAttributes(tokens[idx].content);
    return renderVideo(attrs);
  };
}
function podcastPlayer(md2) {
  md2.inline.ruler.before("text", "custom_podcast", (state, _silent) => {
    if (!state.src.startsWith(PODCAST_TOKEN, state.pos)) return false;
    const closeIdx = state.src.indexOf(PODCAST_CLOSE, state.pos + PODCAST_TOKEN.length);
    if (closeIdx === -1) return false;
    const token = state.push("custom_podcast", "", 0);
    token.content = state.src.slice(state.pos + PODCAST_TOKEN.length, closeIdx);
    token.markup = "::podcast";
    state.pos = closeIdx + PODCAST_CLOSE.length;
    return true;
  });
  md2.renderer.rules.custom_podcast = (tokens, idx, options2, env2, self) => {
    const attrs = parseAttributes(tokens[idx].content);
    return renderPodcast(attrs);
  };
}
function quote_open() {
  return '<div class="custom-blockquote" style="border-left: 3px solid #ccc; padding-left: 10px; font-style: italic;">';
}
function quote_close() {
  return "</div>";
}
function link_open(tokens, idx, options2, _env, self) {
  const token = tokens[idx];
  const attrs = token?.attrs ?? [];
  const aIndex = token.attrIndex("target");
  if (aIndex < 0) {
    if (attrs.length > 0 && attrs[0][1] === "header-anchor") {
    } else {
      if (attrs.length > 0 && !attrs[0][1].startsWith("/lab")) {
        token.attrPush?.(["target", "_blank"]);
      }
    }
  } else if (token.attrs && aIndex < token.attrs.length) {
    token.attrs[aIndex][1] = "_blank";
  }
  return self.renderToken(tokens, idx, options2);
}
var VIDEO_TOKEN, VIDEO_CLOSE, PODCAST_TOKEN, PODCAST_CLOSE, ATTR_REGEX, MIME_MAP;
var init_markdown_plugins = __esm({
  "packages/jsr/model/src/utils/markdown-plugins.ts"() {
    VIDEO_TOKEN = "::video[";
    VIDEO_CLOSE = "]::";
    PODCAST_TOKEN = "::podcast[";
    PODCAST_CLOSE = "]::";
    ATTR_REGEX = /(\w+)=["']([^"']+)["']/g;
    MIME_MAP = {
      mp4: "video/mp4",
      mov: "video/mp4"
    };
  }
});

// packages/jsr/model/src/utils/markdown-utils.ts
import MarkdownIt from "markdown-it";
import anchor from "markdown-it-anchor";
import toc from "markdown-it-table-of-contents";
import { full as emoji } from "markdown-it-emoji";
import sub from "markdown-it-sub";
import sup from "markdown-it-sup";
import mark from "markdown-it-mark";
import footnote from "markdown-it-footnote";
import deflist from "markdown-it-deflist";
import { addCopyButton } from "shiki-transformer-copy-button";
function loadMath() {
  mathLoading ??= import("@mdit/plugin-katex").then(({ katex }) => {
    markdownIt.use(katex);
  });
  return mathLoading;
}
function convertMdToHtml(md2, codeTheme = "ayu-dark") {
  currentTheme = codeTheme;
  return markdownIt.render(md2);
}
function convertLabToHtml(course, lab, protocol = "https://") {
  const url = lab.route.replace(`/lab/${course.courseId}`, course.courseUrl);
  lab.los?.forEach((step) => {
    if (course.courseUrl) {
      step.contentMd = filter(step.contentMd, url, protocol);
    }
    step.contentHtml = markdownIt.render(step.contentMd);
    step.parentLo = lab;
    step.type = "step";
  });
}
function convertNoteToHtml(course, note, protocol = "https://") {
  const url = note.route.replace(`/note/${course.courseId}`, course.courseUrl);
  if (course.courseUrl) {
    note.contentMd = filter(note.contentMd, url, protocol);
  }
  note.contentHtml = convertMdToHtml(note.contentMd);
}
function convertLoSummaryToHtml(lo, codeTheme = "ayu-dark") {
  if (lo.summary) lo.summary = convertMdToHtml(lo.summary, codeTheme);
}
function convertLoToHtml(course, lo, protocol = "https://") {
  convertLoSummaryToHtml(lo);
  if (lo.type === "lab") {
    convertLabToHtml(course, lo, protocol);
  } else if (lo.type == "note") {
    convertNoteToHtml(course, lo, protocol);
  } else {
    if (lo.type === "talk" && lo.frontMatter?.marp) return;
    let md2 = lo.contentMd;
    if (md2) {
      if (course.courseUrl) {
        const url = lo.route.replace(`/${lo.type}/${course.courseId}`, course.courseUrl);
        md2 = filter(md2, url, protocol);
      }
      lo.contentHtml = convertMdToHtml(md2);
    }
  }
}
function replaceAll(str, find2, replace) {
  return str.replace(new RegExp(find2, "g"), replace);
}
function filter(src, url, protocol = "https://") {
  let filtered = replaceAll(src, "./img\\/", `img/`);
  filtered = replaceAll(filtered, "img\\/", `${protocol}${url}/img/`);
  filtered = replaceAll(filtered, "./archives\\/", `archives/`);
  filtered = replaceAll(filtered, "(?<!/)archives\\/", `${protocol}${url}/archives/`);
  filtered = replaceAll(filtered, "(?<!/)archive\\/(?!refs)", `${protocol}${url}/archive/`);
  filtered = replaceAll(filtered, "\\]\\(\\#", `](${protocol}${url}#/`);
  return filtered;
}
var options, currentTheme, customHighlighter, markdownIt, tocOptions, mathLoading;
var init_markdown_utils = __esm({
  "packages/jsr/model/src/utils/markdown-utils.ts"() {
    init_markdown_plugins();
    options = {
      // delay time from "copied" state back to normal state
      toggle: 2e3
    };
    currentTheme = "ayu-dark";
    markdownIt = new MarkdownIt({
      html: true,
      // Enable HTML tags in source
      xhtmlOut: false,
      // Use '/' to close single tags (<br />).
      breaks: false,
      // Convert '\n' in paragraphs into <br>
      langPrefix: "language-",
      // CSS language prefix for fenced blocks. Can be
      linkify: false,
      // Autoconvert URL-like text to links
      typographer: true,
      quotes: "\u201C\u201D\u2018\u2019",
      highlight: function(str, lang) {
        try {
          return customHighlighter?.codeToHtml(str, { lang, theme: currentTheme, transformers: [addCopyButton(options)] });
        } catch (e) {
          return customHighlighter?.codeToHtml(str, {
            lang: "",
            theme: currentTheme,
            transformers: [addCopyButton(options)]
          });
        }
      }
    });
    tocOptions = { includeLevel: [1, 2, 3] };
    markdownIt.use(anchor, {
      permalink: anchor.permalink.headerLink()
    });
    markdownIt.use(toc, tocOptions);
    markdownIt.use(emoji);
    markdownIt.use(sub);
    markdownIt.use(sup);
    markdownIt.use(mark);
    markdownIt.use(footnote);
    markdownIt.use(deflist);
    markdownIt.use(videoPlayer);
    markdownIt.use(podcastPlayer);
    markdownIt.renderer.rules.blockquote_open = quote_open;
    markdownIt.renderer.rules.blockquote_close = quote_close;
    markdownIt.renderer.rules.link_open = link_open;
  }
});

// packages/jsr/model/src/services/lo-tree.ts
function decorateCourseTree(course, courseId = "", courseUrl = "") {
  course.courseId = courseId;
  course.courseUrl = courseUrl;
  course.route = `/course/${courseId}`;
  const allLos = flattenLos(course.los);
  allLos.push(course);
  injectCourseUrl(allLos, courseId, courseUrl);
  removeUnknownLos(course.los);
  decorateLoTree(course, course);
  course.loIndex = /* @__PURE__ */ new Map();
  allLos.forEach((lo) => course.loIndex.set(lo.route, lo));
  const videoLos = allVideoLos(allLos);
  videoLos.forEach((lo) => course.loIndex.set(lo.video, lo));
  course.topicIndex = /* @__PURE__ */ new Map();
  const topicLos = filterByType(allLos, "topic");
  topicLos.forEach((lo) => course.topicIndex.set(lo.route, lo));
  loadPropertyFlags(course);
  createCompanions(course);
  createWalls(course);
  initCalendar(course);
}
function decorateLoTree(course, lo) {
  lo.parentCourse = course;
  lo.icon = loadIcon(lo);
  lo.breadCrumbs = [];
  crumbs(lo, lo.breadCrumbs);
  if (lo.breadCrumbs?.length > 2) {
    if (lo.breadCrumbs[1].type === "unit" || lo.breadCrumbs[1].type === "side") {
      lo.breadCrumbs[1].route = lo.breadCrumbs[1].route.replace(
        /^\/topic(?=\/|$)/,
        "/course"
      );
    }
  }
  convertLoToHtml(course, lo);
  if (isCompositeLo(lo)) {
    const compositeLo = lo;
    compositeLo.panels = getPanels(compositeLo.los);
    compositeLo.units = getUnits(compositeLo.los);
    compositeLo.toc = [];
    compositeLo.toc.push(
      ...compositeLo?.panels?.panelVideos,
      ...compositeLo?.panels?.panelTalks,
      ...compositeLo?.panels?.panelNotes,
      ...compositeLo?.units?.units,
      ...compositeLo?.units?.standardLos,
      ...compositeLo?.units?.sides
    );
    for (const childLo of compositeLo.los) {
      childLo.parentLo = lo;
      if (compositeLo.los) {
        decorateLoTree(course, childLo);
      }
    }
  }
}
var init_lo_tree = __esm({
  "packages/jsr/model/src/services/lo-tree.ts"() {
    init_type_utils();
    init_lo_utils();
    init_course_utils();
    init_markdown_utils();
  }
});

// packages/jsr/model/src/services/search.ts
var init_search = __esm({
  "packages/jsr/model/src/services/search.ts"() {
    init_lo_utils();
  }
});

// packages/jsr/model/src/tutors.ts
var init_tutors = __esm({
  "packages/jsr/model/src/tutors.ts"() {
    init_types();
    init_course_utils();
    init_lo_tree();
    init_search();
    init_markdown_utils();
    init_lo_utils();
  }
});

// packages/jsr/gen/src/utils/file-utils.ts
import * as fs4 from "node:fs";
import * as path4 from "node:path";
import * as yaml4 from "js-yaml";
import { ZipArchive } from "archiver";
function removeFirstLine(str) {
  return str.split("\n").slice(1).join("\n");
}
function writeFile(folder, filename, contents) {
  if (!fs4.existsSync(folder)) {
    fs4.mkdirSync(folder, { recursive: true });
  }
  return fs4.writeFileSync(folder + "/" + filename, contents);
}
function findLastMatchingString(loTypes2, path9, courseRoot) {
  path9 = path9.replace(courseRoot, "");
  const segments = path9.split("/");
  const sortedTypes = [...loTypes2].sort((a, b) => b.length - a.length);
  for (let i = segments.length - 1; i >= 0; i--) {
    for (let j = 0; j < sortedTypes.length; j++) {
      const loType = sortedTypes[j].slice(1);
      if (segments[i].startsWith(loType)) {
        return loType;
      }
    }
  }
  return "unknown";
}
function getFileName(filePath) {
  const fileName = filePath.replace(/^.*[\\\/]/, "");
  return fileName;
}
function getFileType(fileName) {
  if (fileName.includes(".")) {
    return fileName.split(".").pop();
  } else {
    return "";
  }
}
function readWholeFile(path9) {
  if (fs4.existsSync(path9)) {
    const array = fs4.readFileSync(path9).toString();
    return array;
  } else {
    process.stderr.write(`unable to locate ${path9}
`);
  }
  return "";
}
function readFirstLineFromFile(path9) {
  if (fs4.existsSync(path9)) {
    const array = fs4.readFileSync(path9).toString().split("\n");
    return array[0].replace("\r", "");
  } else {
    process.stderr.write(`unable to locate ${path9}
`);
  }
  return "";
}
function getHeaderFromBody(body) {
  let header2 = "";
  const array = body.split("\n");
  if (array[0][0] === "#") {
    header2 = array[0].substring(1);
  } else {
    header2 = array[0];
  }
  return header2.trim();
}
function withoutHeaderFromBody(body) {
  let content = body;
  const line1 = content.indexOf("\n");
  content = content.substring(line1 + 1, content.length);
  content = content.trim();
  const line2 = content.indexOf("\n");
  if (line2 > -1) {
    content = content.substring(0, line2);
  }
  return content;
}
function copyFolder(src, dest) {
  try {
    if (fs4.existsSync(dest)) {
      fs4.rmSync(dest, { recursive: true, force: true });
    }
    const stats = fs4.statSync(src);
    if (stats.isDirectory()) {
      fs4.mkdirSync(dest, { recursive: true });
      fs4.cpSync(src, dest, { recursive: true });
    } else {
      fs4.mkdirSync(path4.dirname(dest), { recursive: true });
      fs4.copyFileSync(src, dest);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error copying folder from ${src} to ${dest}: ${message}
`);
    throw error;
  }
}
function isSameCopy(src, dest) {
  try {
    const [from, to] = [fs4.statSync(src), fs4.statSync(dest)];
    return from.isFile() && to.isFile() && from.size === to.size && Math.trunc(from.mtimeMs) === Math.trunc(to.mtimeMs);
  } catch {
    return false;
  }
}
function copyFileToFolder(src, dest) {
  try {
    if (fs4.existsSync(src)) {
      const target = path4.join(dest, path4.basename(src));
      if (isSameCopy(src, target)) return;
      fs4.mkdirSync(dest, { recursive: true });
      fs4.cpSync(src, target, {
        recursive: true,
        force: true,
        preserveTimestamps: true
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error copying file from ${src} to folder ${dest}: ${message}
`);
    throw error;
  }
}
function readYamlFile(yamlFilePath) {
  let yamlData = null;
  try {
    yamlData = yaml4.load(fs4.readFileSync(yamlFilePath, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Tutors encountered an error reading ${yamlFilePath}: ${message}. Review this file and try again.`,
      { cause: error }
    );
  }
  return yamlData;
}
function zipEntries(zipPath) {
  let fd;
  try {
    fd = fs4.openSync(zipPath, "r");
    const size = fs4.fstatSync(fd).size;
    const tailLength = Math.min(size, 22 + 65535);
    const tail = Buffer.alloc(tailLength);
    fs4.readSync(fd, tail, 0, tailLength, size - tailLength);
    for (let end = tailLength - 22; end >= 0; end--) {
      if (tail.readUInt32LE(end) !== 101010256) continue;
      const count = tail.readUInt16LE(end + 10);
      const directoryLength = tail.readUInt32LE(end + 12);
      const directoryAt = tail.readUInt32LE(end + 16);
      if (directoryAt + directoryLength > size) return null;
      const directory = Buffer.alloc(directoryLength);
      fs4.readSync(fd, directory, 0, directoryLength, directoryAt);
      const entries = /* @__PURE__ */ new Map();
      let at = 0;
      for (let i = 0; i < count; i++) {
        if (at + 46 > directoryLength || directory.readUInt32LE(at) !== 33639248) return null;
        const nameLength = directory.readUInt16LE(at + 28);
        const extraLength = directory.readUInt16LE(at + 30);
        const commentLength = directory.readUInt16LE(at + 32);
        entries.set(directory.toString("utf8", at + 46, at + 46 + nameLength), directory.readUInt32LE(at + 24));
        at += 46 + nameLength + extraLength + commentLength;
      }
      return entries;
    }
    return null;
  } catch {
    return null;
  } finally {
    if (fd !== void 0) fs4.closeSync(fd);
  }
}
function isZipUpToDate(files, outputPath) {
  try {
    const entries = zipEntries(outputPath);
    if (entries === null) return false;
    const present = files.flatMap((file, index) => fs4.existsSync(file) ? [{ file, name: zipEntryName(file, index) }] : []);
    if (entries.size !== present.length) return false;
    const written = fs4.statSync(outputPath).mtimeMs;
    return present.every(({ file, name }) => {
      const stat = fs4.statSync(file);
      return entries.get(name) === stat.size && stat.mtimeMs <= written;
    });
  } catch {
    return false;
  }
}
async function compressToZip(files, outputPath) {
  if (isZipUpToDate(files, outputPath)) return;
  fs4.mkdirSync(path4.dirname(outputPath), { recursive: true });
  const output = fs4.createWriteStream(outputPath);
  const archive = new ZipArchive({
    zlib: { level: 9 }
    // Maximum compression level
  });
  const written = new Promise((done, fail) => {
    output.once("close", () => done());
    output.once("error", fail);
  });
  archive.pipe(output);
  for (const [index, file] of files.entries()) {
    if (fs4.existsSync(file)) archive.file(file, { name: zipEntryName(file, index) });
  }
  await archive.finalize();
  await written;
}
var zipEntryName;
var init_file_utils = __esm({
  "packages/jsr/gen/src/utils/file-utils.ts"() {
    zipEntryName = (file, index) => `${index.toString().padStart(2, "0")}-${path4.basename(file)}`;
  }
});

// packages/jsr/gen/src/utils/lr-utils.ts
import path5 from "node:path";
import frontMatterModule from "front-matter";
import * as fs5 from "node:fs";
import * as yaml5 from "js-yaml";
function getFileWithName(lr, file) {
  let foundFilePath = "";
  lr.files.forEach((filePath) => {
    const fileName = filePath.replace(/^.*[\\\/]/, "");
    if (fileName === file) {
      foundFilePath = filePath;
    }
  });
  return foundFilePath;
}
function getRoute(lr) {
  return `/${lr.type}/{{COURSEURL}}${lr.route.replace(lr.courseRoot, "")}`;
}
function getFileWithType(lr, types) {
  const files = lr.files.filter((file) => types.includes(getFileType(file)));
  if (files.length) {
    return files[0];
  } else {
    return "";
  }
}
function getFilesWithType(lr, type) {
  const files = lr.files.filter((file) => type === getFileType(file));
  return files;
}
function getFilesWithTypes(lr, types) {
  const files = lr.files.filter((file) => types.includes(getFileType(file)));
  return files;
}
function getId(lr) {
  return path5.basename(lr.route);
}
function getImage(lr) {
  let imageFile = getFileWithType(lr, imageTypes);
  if (imageFile) {
    imageFile = `https://{{COURSEURL}}${imageFile.replace(lr.courseRoot, "")}`;
  }
  return imageFile;
}
function getImageFile(lr) {
  let imageFile = getFileWithType(lr, imageTypes);
  return imageFile.replace(/^.*[\\\/]/, "");
}
function getArchiveFile(lr) {
  let archiveFile = getFileWithType(lr, ["zip"]);
  return archiveFile.replace(/^.*[\\\/]/, "");
}
function getWebLink(lr) {
  const webLinkFile = getFileWithName(lr, "weburl");
  return readFirstLineFromFile(webLinkFile);
}
function getPodcastEpisode(lr) {
  const episodeFile = getFileWithName(lr, "episode");
  const podcastConfig = { service: "spotify", id: "" };
  if (episodeFile) {
    const entry = readFirstLineFromFile(episodeFile);
    if (entry !== "" && entry.includes("=")) {
      const nameValue = entry.split("=");
      const name = nameValue[0].trim().replace("\r", "");
      const value = nameValue[1].trim().replace("\r", "");
      podcastConfig.service = name;
      podcastConfig.id = value;
    }
  }
  return podcastConfig;
}
function getGitLink(lr) {
  const webLinkFile = getFileWithName(lr, "githubid");
  return readFirstLineFromFile(webLinkFile);
}
function getLabImage(lr) {
  let foundFilePath = "";
  const imageLrs = lr.lrs.filter((lr2) => lr2.id === "img");
  if (imageLrs.length > 0) {
    const imageFiles = getFilesWithTypes(imageLrs[0], imageTypes);
    imageFiles.forEach((filePath) => {
      if (filePath.includes("/img/main")) {
        foundFilePath = `https://{{COURSEURL}}${filePath.replace(
          lr.courseRoot,
          ""
        )}`;
      }
    });
  }
  return foundFilePath;
}
function getLabImageFile(lr) {
  let foundFilePath = "";
  const imageLrs = lr.lrs.filter((lr2) => lr2.id === "img");
  if (imageLrs.length > 0) {
    const imageFiles = getFilesWithTypes(imageLrs[0], imageTypes);
    imageFiles.forEach((filePath) => {
      if (filePath.includes("/img/main")) {
        foundFilePath = filePath.replace(/^.*[\\\/]/, "");
      }
    });
  }
  return foundFilePath;
}
function getPdf(lr) {
  let pdfFile = getFileWithType(lr, ["pdf"]);
  if (pdfFile) {
    pdfFile = `https://{{COURSEURL}}${pdfFile.replace(lr.courseRoot, "")}`;
  }
  return pdfFile;
}
function getPdfFile(lr) {
  let pdfFile = getFileWithType(lr, ["pdf"]);
  return pdfFile.replace(/^.*[\\\/]/, "");
}
function getVideo(lr, id) {
  let videoId = "";
  if (id) {
    videoId = `/video/{{COURSEURL}}${lr.route.replace(
      lr.courseRoot,
      ""
    )}/${id}`;
  }
  return videoId;
}
function getMarkdown(lr, keyFileName = "") {
  let mdFile = "";
  if (keyFileName) {
    mdFile = getFileWithName(lr, keyFileName);
  } else {
    mdFile = getFileWithType(lr, ["md"]);
  }
  if (mdFile) {
    const contents = frontMatter(readWholeFile(mdFile));
    const frontMatterSection = contents.attributes;
    const title2 = getHeaderFromBody(contents.body);
    const summary = withoutHeaderFromBody(contents.body);
    const contentsMd = contents.body;
    return [title2, summary, contentsMd, frontMatterSection];
  } else {
    return ["", "", "", {}];
  }
}
function parseProperty(nv) {
  const idx = nv.indexOf("=");
  return {
    service: nv.slice(0, idx).replace("\r", ""),
    id: nv.slice(idx + 1).replace("\r", "")
  };
}
function readVideoIds(lr) {
  const videos = {
    videoid: "",
    videoIds: []
  };
  const videoIdFile = getFileWithName(lr, "videoid");
  if (videoIdFile) {
    const entries = fs5.readFileSync(videoIdFile).toString().split("\n");
    entries.forEach((entry) => {
      if (entry !== "") {
        if (entry.includes("heanet") || entry.includes("vimp") || entry.includes("panopto")) {
          videos.videoIds.push(parseProperty(entry));
        } else {
          videos.videoid = entry;
          videos.videoIds.push({ service: "youtube", id: entry });
        }
      }
    });
  }
  if (videos.videoIds.length > 0) {
    videos.videoid = videos.videoIds[videos.videoIds.length - 1].id;
  }
  return videos;
}
function removeLeadingHashes2(str) {
  const hashIndex = str.lastIndexOf("#");
  return hashIndex >= 0 ? str.substring(hashIndex + 1) : str;
}
var frontMatter;
var init_lr_utils = __esm({
  "packages/jsr/gen/src/utils/lr-utils.ts"() {
    init_tutors();
    init_file_utils();
    frontMatter = frontMatterModule.default || frontMatterModule;
  }
});

// packages/jsr/gen/src/services/resource-builder.ts
import * as fs6 from "node:fs";
import path6 from "node:path";
function getLoType(route) {
  let lotype = findLastMatchingString(loSignatures, route, root);
  if (lotype === "book") {
    lotype = "lab";
  } else if (lotype === "") {
    lotype = "unknown";
  }
  return lotype;
}
function namesItsKind(lr) {
  return findLastMatchingString(loSignatures, lr.id, "") !== "unknown";
}
function build(dir) {
  const tree = {
    courseRoot: root,
    route: dir,
    type: getLoType(dir),
    lrs: [],
    files: [],
    id: path6.basename(dir)
  };
  const files = fs6.readdirSync(dir).sort();
  if (files.length > 0) {
    for (const file of files) {
      const filePath = `${dir}/${file}`;
      const stat = fs6.statSync(filePath);
      if (stat.isDirectory() && !(file.startsWith(".") || file === "json" || file === "html")) {
        tree.lrs.push(build(filePath));
      } else {
        tree.files.push(filePath);
      }
    }
  }
  return tree;
}
function pruneTree(lr) {
  lr.lrs = lr.lrs.filter((resource) => resource.type !== "unknown");
  lr.lrs.forEach((resource) => pruneTree(resource));
}
function buildUnprunedTree(dir) {
  root = dir;
  const mainLr = build(dir);
  mainLr.type = "course";
  return mainLr;
}
function buildTree(dir) {
  const mainLr = buildUnprunedTree(dir);
  pruneTree(mainLr);
  return mainLr;
}
function copyAssetFiles(lr, dest) {
  lr.files.forEach((file) => {
    if (assetTypes.includes(getFileType(file))) {
      const fileName = getFileName(file);
      const filePath = file.replace(lr.courseRoot, "");
      const destPath = `${dest}${filePath.replace(fileName, "")}`;
      copyFileToFolder(file, destPath);
    }
  });
  lr.lrs.forEach((lr2) => copyAssetFiles(lr2, dest));
}
var loSignatures, root;
var init_resource_builder = __esm({
  "packages/jsr/gen/src/services/resource-builder.ts"() {
    init_file_utils();
    init_tutors();
    loSignatures = [];
    loTypes.forEach((type) => loSignatures.push(`/${type}`));
    root = "";
  }
});

// packages/jsr/gen/src/services/course-builder.ts
import frontMatterModule2 from "front-matter";
function buildTalk(lo, lr) {
  const talk = lo;
  talk.pdf = getPdf(lr);
  talk.pdfFile = getPdfFile(lr);
  if (!talk.pdf && lo.video) {
    talk.route = lo.video;
  }
  const marpFiles = getFilesWithType(lr, "marp");
  if (marpFiles.length > 0) {
    const contents = frontMatter2(readWholeFile(marpFiles[0]));
    lo.contentMd = contents.body;
    lo.frontMatter = {
      ...contents.attributes,
      ...lo.frontMatter
    };
  }
}
function buildTutorial(lo, lr) {
  const tutorial = lo;
  tutorial.pdf = getPdf(lr);
  tutorial.pdfFile = getPdfFile(lr);
}
function buildArchive(lo, lr) {
  const archive = lo;
  archive.archiveFile = getArchiveFile(lr);
}
function buildPanelvideo(lo) {
  lo.route = lo.video;
}
function buildWeb(lo, lr) {
  lo.route = getWebLink(lr);
}
function buildPodcast(lo, lr) {
  const podcast = lo;
  podcast.episode = getPodcastEpisode(lr);
}
function buildGithub(lo, lr) {
  lo.route = getGitLink(lr);
}
function buildLab(lo, lr) {
  const lab = lo;
  lab.los = [];
  const mdFiles = getFilesWithType(lr, "md");
  const title2 = lo.title;
  lo.title = "";
  mdFiles.forEach((chapterName) => {
    const wholeFile = readWholeFile(chapterName);
    const contents = frontMatter2(wholeFile);
    let theTitle = contents.body.substring(0, contents.body.indexOf("\n"));
    theTitle = removeLeadingHashes2(theTitle).trim();
    const fileName = getFileName(chapterName);
    const shortTitle = fileName.substring(
      fileName.indexOf(".") + 1,
      fileName.lastIndexOf(".")
    );
    if (lab.title == "") lab.title = shortTitle;
    const labStep = {
      title: theTitle,
      shortTitle,
      contentMd: contents.body,
      route: `${getRoute(lr)}/${shortTitle}`,
      id: shortTitle,
      type: "step"
    };
    lab.los.push(labStep);
  });
  lab.img = getLabImage(lr);
  lab.imgFile = `img/${getLabImageFile(lr)}`;
  if (!lab.img) {
    lab.img = getImage(lr);
    lab.imgFile = getImageFile(lr);
    lab.title = title2;
    lab.pdf = getPdf(lr);
    lab.pdfFile = getPdfFile(lr);
  }
  return lo;
}
function buildNotebook(lo, lr) {
  const notebook = lo;
  const ipynbFiles = getFilesWithType(lr, "ipynb");
  if (ipynbFiles.length === 0) return;
  const ipynbContent = readWholeFile(ipynbFiles[0]);
  const nb = JSON.parse(ipynbContent);
  notebook.kernelLanguage = nb.metadata?.kernelspec?.language || nb.metadata?.language_info?.name || "python";
  notebook.kernelName = nb.metadata?.kernelspec?.display_name || notebook.kernelLanguage;
  notebook.cells = (nb.cells || []).map((cell, index) => {
    const source = Array.isArray(cell.source) ? cell.source.join("") : cell.source || "";
    const outputs = (cell.outputs || []).map((output) => {
      const result = {
        outputType: output.output_type
      };
      if (output.name) result.name = output.name;
      if (output.execution_count != null) result.executionCount = output.execution_count;
      if (output.text) {
        result.text = Array.isArray(output.text) ? output.text.join("") : output.text;
      }
      if (output.traceback) {
        result.traceback = output.traceback;
      }
      if (output.data) {
        const data = {};
        for (const [mime, content] of Object.entries(output.data)) {
          const value = Array.isArray(content) ? content.join("") : content;
          data[mime] = value;
        }
        result.data = data;
      }
      return result;
    });
    return {
      cellType: cell.cell_type,
      source,
      outputs,
      executionCount: cell.execution_count ?? null,
      metadata: cell.metadata || {},
      id: cell.id || `cell-${index}`
    };
  });
  notebook.img = getLabImage(lr);
  notebook.imgFile = `img/${getLabImageFile(lr)}`;
  if (!notebook.img) {
    notebook.img = getImage(lr);
    notebook.imgFile = getImageFile(lr);
  }
}
function buildWhiteboard(lo, lr) {
  const whiteboard = lo;
  const excalidrawFiles = getFilesWithType(lr, "excalidraw");
  if (excalidrawFiles.length > 0) {
    whiteboard.excalidrawFile = excalidrawFiles[0].substring(excalidrawFiles[0].lastIndexOf("/") + 1);
    whiteboard.excalidraw = `https://{{COURSEURL}}${excalidrawFiles[0].replace(lr.courseRoot, "")}`;
  }
}
function buildSimpleLo(lo, lr) {
  switch (lo.type) {
    case "lab":
      buildLab(lo, lr);
      break;
    case "notebook":
      buildNotebook(lo, lr);
      break;
    case "whiteboard":
      buildWhiteboard(lo, lr);
      break;
    case "talk":
      buildTalk(lo, lr);
      break;
    case "tutorial":
      buildTutorial(lo, lr);
      break;
    case "paneltalk":
      buildTalk(lo, lr);
      break;
    case "panelvideo":
      buildPanelvideo(lo);
      break;
    case "web":
      buildWeb(lo, lr);
      break;
    case "podcast":
      buildPodcast(lo, lr);
      break;
    case "github":
      buildGithub(lo, lr);
      break;
    case "archive":
      buildArchive(lo, lr);
      break;
    default:
  }
  return lo;
}
function buildUnit(lo) {
  lo.route = lo.route.substring(0, lo.route.lastIndexOf("/")) + "/";
  lo.route = lo.route.replace("/unit", "/topic");
}
function buildSide(lo) {
  lo.route = lo.route.substring(0, lo.route.lastIndexOf("/")) + "/";
  lo.route = lo.route.replace("/side", "/topic");
}
function buildCompositeLo(lo, lr, level) {
  const compositeLo = lo;
  compositeLo.los = [];
  switch (compositeLo.type) {
    case "unit":
      buildUnit(compositeLo);
      break;
    case "side":
      buildSide(compositeLo);
      break;
    default:
  }
  lr.lrs.filter(namesItsKind).forEach((lr2) => {
    const subLo = buildLo(lr2, level + 1);
    if (subLo.type !== "unknown") compositeLo.los.push(subLo);
  });
  compositeLo.los.sort((a, b) => {
    const aOrder = preOrder.get(a.type) ?? Number.MAX_SAFE_INTEGER;
    const bOrder = preOrder.get(b.type) ?? Number.MAX_SAFE_INTEGER;
    return aOrder - bOrder;
  });
  return lo;
}
function buildDefaultLo(lr, keyFileName = "") {
  const [title2, summary, contentMd, frontMatter3] = getMarkdown(lr, keyFileName);
  const videoids = readVideoIds(lr);
  const lo = {
    route: getRoute(lr),
    type: lr.type,
    title: title2,
    summary,
    contentMd,
    frontMatter: frontMatter3,
    id: getId(lr),
    img: getImage(lr),
    imgFile: getImageFile(lr),
    video: getVideo(lr, videoids.videoid),
    videoids,
    hide: false,
    authLevel: 0
  };
  return lo;
}
function buildLo(lr, level, keyFileName = "") {
  let lo = buildDefaultLo(lr, keyFileName);
  if (!silentGlobal) process.stdout.write(`${"-".repeat(level * 2)}: ${lo.id} : ${lo.title}
`);
  if (isCompositeLo(lo)) {
    lo = buildCompositeLo(lo, lr, level);
  } else {
    lo = buildSimpleLo(lo, lr);
  }
  return lo;
}
function buildCourse(lr, silent = false) {
  silentGlobal = silent;
  const course = buildLo(lr, 0, "course.md");
  course.type = "course";
  course.route = "/";
  const propertiesFile = getFileWithName(lr, "properties.yaml");
  if (propertiesFile) {
    course.properties = readYamlFile(propertiesFile);
    const ignoreList2 = course.properties?.ignore;
    if (ignoreList2) {
      const los = course.los.filter((lo) => ignoreList2.indexOf(lo.id) >= 0);
      los.forEach((lo) => {
        if ("type" in lo) lo.hide = true;
      });
    }
  }
  const calendarFile = getFileWithName(lr, "calendar.yaml");
  if (calendarFile) {
    course.calendar = readYamlFile(calendarFile);
  }
  const enrollmentFile = getFileWithName(lr, "enrollment.yaml");
  if (enrollmentFile) {
    course.enrollment = readYamlFile(enrollmentFile);
  }
  return course;
}
var frontMatter2, silentGlobal;
var init_course_builder = __esm({
  "packages/jsr/gen/src/services/course-builder.ts"() {
    init_lr_utils();
    init_tutors();
    init_file_utils();
    init_resource_builder();
    frontMatter2 = frontMatterModule2.default || frontMatterModule2;
    silentGlobal = false;
  }
});

// packages/jsr/gen/src/utils/netlify.ts
import * as fs7 from "node:fs";
function writeFile2(folder, filename, contents) {
  if (!fs7.existsSync(folder)) {
    fs7.mkdirSync(folder);
  }
  return fs7.writeFileSync(folder + "/" + filename, contents);
}
function redirectHtmlFile() {
  const netlifyHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title> Tutors Reader </title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
      </head>
      <body>
        <script>
          const host = window.location.host;
          window.location = "https://tutors.dev/course/" + host;
        </script>
      </body>
    </html>`;
  return netlifyHtml;
}
function generateNetlifyToml(site) {
  writeFile2(site, "netlify.toml", netlifyToml3);
  writeFile2(site, "index.html", redirectHtmlFile());
}
var netlifyToml3;
var init_netlify = __esm({
  "packages/jsr/gen/src/utils/netlify.ts"() {
    netlifyToml3 = `#
# The following redirect is intended for use with most SPAs that handle
# routing internally.
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  # Define which paths this specific [[headers]] block will cover.
  for = "/*"
    [headers.values]
    Access-Control-Allow-Origin = "*"
`;
  }
});

// packages/jsr/gen/src/utils/llms.ts
function toSnakeCase(str) {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, "-");
}
function printLo(lo, level) {
  const title2 = removeLeadingHashes(lo.title);
  const contentMd = removeFirstLine(lo.contentMd);
  return `${"#".repeat(level)} ${lo.type.charAt(0).toUpperCase() + lo.type.slice(1)} : ${title2}

 ${contentMd}`;
}
function generateLo(lo, llmsTxt, level) {
  if (lo.hide) return;
  llmsTxt.push(printLo(lo, level));
  if (lo.hasOwnProperty("los")) {
    const compositeLo = lo;
    compositeLo.los?.forEach((childLo) => {
      generateLo(childLo, llmsTxt, level + 1);
    });
  }
}
function flattenVisibleLos(los) {
  return los.flatMap((lo) => {
    if (lo.hide) return [];
    return [lo, ...flattenVisibleLos(lo.los ?? [])];
  });
}
function generateAll(course) {
  const allTxt = [];
  allTxt.push(header);
  allTxt.push(`# ${course.title}

${course.contentMd}`);
  generateLo(course, allTxt, 1);
  return allTxt;
}
function generatePdfs(pdfs, folder) {
  let pdfFiles = [];
  for (const pdf of pdfs) {
    const relativeRoute = pdf.route.substring(
      pdf.route.indexOf("{{COURSEURL}}") + "{{COURSEURL}}".length
    );
    pdfFiles.push(`./${relativeRoute}/${pdf.pdfFile}`);
  }
  compressToZip(pdfFiles, folder);
}
function generateLlmsByTopic(course, folder) {
  const topicLos = filterByType(course.los, "topic");
  const visibleLos = new Set(flattenVisibleLos(course.los));
  topicLos.forEach((lo, index) => {
    if (lo.type === "topic" && visibleLos.has(lo)) {
      const topic = lo;
      let allTxt = [];
      header = `<SYSTEM> This is the Tutors course ${course.title} topic ${topic.title} by ${course.properties.credits}</SYSTEM>

`;
      allTxt.push(header);
      generateLo(topic, allTxt, 1);
      const paddedIndex = index.toString().padStart(2, "0");
      const title2 = `${paddedIndex}-${toSnakeCase(topic.title)}`;
      writeFile(folder, `${title2}-llms.txt`, allTxt.join("\n"));
      const allLos = flattenVisibleLos(topic.los);
      const talks = allLos.filter((lo2) => lo2.type === "talk");
      generatePdfs(talks, `${folder}/${title2}-pdfs.zip`);
    }
  });
}
function generateLlms(course, folder) {
  const llm = course.properties.llm;
  if (llm === 0 || llm === void 0) return;
  const llmFolder = `${folder}/llms`;
  header = `<SYSTEM> This is the Tutors course ${course.title} by ${course.properties.credits}</SYSTEM>

`;
  const allLos = flattenVisibleLos(course.los);
  const pdfs = allLos.filter((lo) => lo.type === "talk");
  const fileName = toSnakeCase(course.title);
  const completeTxt = generateAll(course);
  generatePdfs(pdfs, `${llmFolder}/${fileName}-complete-pdfs.zip`);
  writeFile(llmFolder, `${fileName}-complete-llms.txt`, completeTxt.join("\n"));
  generateLlmsByTopic(course, `${llmFolder}/topics`);
}
var header;
var init_llms = __esm({
  "packages/jsr/gen/src/utils/llms.ts"() {
    init_file_utils();
    init_tutors();
    header = "";
  }
});

// packages/jsr/gen/src/templates/styles.ts
function getIconType(type) {
  if (type in icons2) {
    return icons2[type];
  }
  return icons2.course;
}
function loBorderColour(type) {
  return loColours[type]?.border ?? "#37919b";
}
function loBackgroundColour(type) {
  return loColours[type]?.background ?? "#37919b";
}
var icons2, loColours;
var init_styles = __esm({
  "packages/jsr/gen/src/templates/styles.ts"() {
    icons2 = {
      "course": "fluent:notebook-24-filled",
      "topic": "fluent:bookmark-24-filled",
      "talk": "fluent:presenter-24-filled",
      "paneltalk": "fluent:presenter-24-filled",
      "reference": "fluent:document-copy-24-filled",
      "lab": "fluent:beaker-24-filled",
      "archive": "fluent:archive-24-filled",
      "panelvideo": "fluent:video-clip-24-regular",
      "video": "fluent:video-clip-24-filled",
      "github": "fluent:code-circle-20-filled",
      "moduleHome": "fluent:home-24-filled",
      "web": "fluent:bookmark-24-regular",
      "unit": "fluent:dual-screen-group-24-filled",
      "side": "fluent:dual-screen-group-24-filled",
      "note": "fluent:notepad-16-regular",
      "tutorial": "fluent:arrow-clockwise-dashes-settings-24-regular",
      "panelnote": "fluent:notepad-16-regular",
      "moodle": "fluent:hat-graduation-24-filled",
      "slack": "fluent:chat-24-filled",
      "youtube": "fluent:video-clip-24-filled",
      "zoom": "fluent:video-24-filled",
      "teams": "logos:microsoft-teams",
      "toc": "fluent:line-horizontal-3-20-filled",
      "info": "fluent:info-28-regular",
      "podcast": "fluent:mic-20-filled",
      "notebook": "fluent:notebook-24-regular",
      "quiz": "fluent:quiz-new-24-filled"
    };
    loColours = {
      "course": { border: "#37919b", background: "#37919b" },
      "topic": { border: "#53a878", background: "#d9eee0" },
      "talk": { border: "#cb9d00", background: "#f4ecce" },
      "paneltalk": { border: "#cb9d00", background: "#f4ecce" },
      "reference": { border: "#37919b", background: "#37919b" },
      "lab": { border: "#d00034", background: "#fac5c8" },
      "archive": { border: "#d00034", background: "#fac5c8" },
      "panelvideo": { border: "#ff0032", background: "#ff0032" },
      "video": { border: "#ff0032", background: "#ff0032" },
      "github": { border: "#cb9d00", background: "#f4ecce" },
      "moduleHome": { border: "#37919b", background: "#37919b" },
      "web": { border: "#008c8f", background: "#d6e9e9" },
      "unit": { border: "#37919b", background: "#37919b" },
      "side": { border: "#37919b", background: "#37919b" },
      "note": { border: "#53a878", background: "#d9eee0" },
      "tutorial": { border: "#008c8f", background: "#d6e9e9" },
      "panelnote": { border: "#37919b", background: "#37919b" },
      "moodle": { border: "#37919b", background: "#37919b" },
      "slack": { border: "#37919b", background: "#37919b" },
      "youtube": { border: "#37919b", background: "#37919b" },
      "zoom": { border: "#37919b", background: "#37919b" },
      "teams": { border: "#37919b", background: "#37919b" },
      "toc": { border: "#37919b", background: "#37919b" },
      "info": { border: "#37919b", background: "#37919b" },
      "podcast": { border: "#008c8f", background: "#d6e9e9" },
      "notebook": { border: "#557927", background: "#d9eee0" },
      "quiz": { border: "#6366f1", background: "#e0e7ff" }
    };
  }
});

// packages/jsr/gen/src/templates/utils.ts
function stripProtocol(url) {
  if (!url || !url.includes("//")) return url;
  if (url.includes("///")) {
    return url.substring(url.indexOf("///") + 3);
  }
  return url.substring(url.indexOf("//") + 2);
}
function generateLink(lo, isAbsolute = false) {
  if (lo.type === "web" || lo.type === "github") {
    return `${lo.route}`;
  }
  if (isAbsolute) {
    switch (lo.type) {
      case "talk":
      case "lab":
      case "note":
      case "topic":
      case "unit":
        if (lo.parentLo && lo.parentLo.type === "course") {
          return "index.html";
        }
        return `${stripProtocol(lo.route)}/index.html`;
      case "archive":
        return stripProtocol(lo.route);
      default:
        return lo.route;
    }
  }
  if (lo.type === "archive") {
    const archive = lo;
    const archiveFile = archive.archiveFile || "";
    return `${lo.id}/${archiveFile}`;
  } else {
    const hasParentUnit = lo.parentLo && (lo.parentLo.type === "unit" || lo.parentLo.type === "side");
    const prefix = hasParentUnit ? `./${lo?.parentLo?.id}/` : `./`;
    return `${prefix}${lo.id}/index.html`;
  }
}
function generateImg(lo, isAbsolute = false) {
  if (isAbsolute) {
    return stripProtocol(lo.img);
  } else {
    const hasParentUnit = lo.parentLo && (lo.parentLo.type === "unit" || lo.parentLo.type === "side");
    const prefix = hasParentUnit ? `./${lo?.parentLo?.id}/` : `./`;
    return `${prefix}${lo.id}/${lo.imgFile}`;
  }
}
function wallLink(lo) {
  let depth2 = 0;
  if (lo.route && lo.route.includes("//")) {
    const pathPart = lo.route.substring(lo.route.indexOf("//") + 2);
    depth2 = (pathPart.match(/\//g) || []).length + 1;
  }
  const url = depth2 > 0 ? "../".repeat(depth2) : "./";
  return url;
}
function tocLink(fromlo, lo) {
  let depth2 = 0;
  let pathPart = "";
  if (fromlo.route && fromlo.route.includes("//")) {
    pathPart = fromlo.route.substring(fromlo.route.indexOf("//") + 2);
    depth2 = (pathPart.match(/\//g) || []).length + 1;
  }
  const url = depth2 > 0 ? "../".repeat(depth2) : "./";
  const link = `${url}${generateLink(lo, true)}`;
  return link;
}
function generateRefLink(lo, path9) {
  if (lo.type === "panelvideo") {
    return `../../index.html`;
  }
  if (lo.type === "web" || lo.type === "github") {
    return `${lo.route}`;
  } else if (lo.type === "archive") {
    const archive = lo;
    const archiveFile = archive.archiveFile || "";
    return `${path9}/${lo.id}/${archiveFile}`;
  } else {
    return `${path9}${lo.id}/index.html`;
  }
}
function generateVideoLink(lo) {
  const lastVideo = lo?.videoids?.videoIds?.[lo.videoids.videoIds.length - 1];
  if (lastVideo?.service === "panopto") {
    return getPanoptoUrls(lastVideo.id).viewerUrl;
  }
  const id = lo?.videoids?.videoid;
  if (!id) return "";
  let url = `https://www.youtube.com/watch?v=${id}`;
  const src = lo.video || "";
  const startMatch = src.match(/[?&]start=(\d+)/);
  if (startMatch) {
    url += `&t=${startMatch[1]}s`;
    return url;
  }
  const tMatch = src.match(/[?&]t=([0-9hms]+)/);
  if (tMatch) {
    url += `&t=${tMatch[1]}`;
  }
  return url;
}
function panoptoEmbedUrl(id) {
  return getPanoptoUrls(id).embedUrl;
}
function panoptoViewerUrl(id) {
  return getPanoptoUrls(id).viewerUrl;
}
function generateCrumbLink(index, lo) {
  let url;
  if (lo.parentLo?.type === "course") {
    index++;
    url = "../".repeat(index) + "index.html";
    return url;
  }
  if (lo.type === "unit" || lo.type === "side") {
    url = `../../index.html`;
  } else {
    url = "../".repeat(index) + `index.html`;
  }
  return url;
}
var init_utils = __esm({
  "packages/jsr/gen/src/templates/utils.ts"() {
    init_tutors();
  }
});

// packages/jsr/gen/src/templates/template-engine.ts
import * as fs8 from "node:fs";
import vento from "ventojs";
import autoTrim from "ventojs/plugins/auto_trim.js";
function initTemplateEngine(folder) {
  env = vento({
    dataVarname: "it",
    autoDataVarname: true,
    includes: `${folder}/vento`,
    autoescape: false
  });
  env.filters.iconType = getIconType;
  env.filters.loBorderColour = loBorderColour;
  env.filters.loBackgroundColour = loBackgroundColour;
  env.filters.generateLink = generateLink;
  env.filters.generateImg = generateImg;
  env.filters.generateRefLink = generateRefLink;
  env.filters.generateCrumbLink = generateCrumbLink;
  env.filters.wallLink = wallLink;
  env.filters.generateVideoLink = generateVideoLink;
  env.filters.panoptoEmbedUrl = panoptoEmbedUrl;
  env.filters.panoptoViewerUrl = panoptoViewerUrl;
  env.filters.tocLink = tocLink;
  env.use(autoTrim());
}
function writeFile3(folder, filename, contents) {
  if (!fs8.existsSync(folder)) {
    fs8.mkdirSync(folder, { recursive: true });
  }
  return fs8.writeFileSync(folder + "/" + filename, contents);
}
async function publishTemplate(path9, file, template, lo) {
  const result = await env.run(`${template}.vto`, { lo });
  writeFile3(path9, file, result.content);
}
var env;
var init_template_engine = __esm({
  "packages/jsr/gen/src/templates/template-engine.ts"() {
    init_styles();
    init_utils();
  }
});

// packages/jsr/gen/src/services/marp-renderer.ts
import { Marp } from "@marp-team/marp-core";
function isMarpContent(lo) {
  const marpValue = lo.frontMatter?.marp;
  if (marpValue != null && String(marpValue).toLowerCase() === "true") {
    return true;
  }
  if (lo.contentMd && /^---\s*\nmarp:\s*true/m.test(lo.contentMd)) {
    return true;
  }
  return false;
}
function buildMarpMarkdown(lo) {
  if (lo.contentMd.trimStart().startsWith("---")) {
    return lo.contentMd;
  }
  const fm = lo.frontMatter ?? {};
  const lines = ["---", "marp: true"];
  if (fm.theme) lines.push(`theme: ${fm.theme}`);
  if (fm.paginate) lines.push(`paginate: ${fm.paginate}`);
  lines.push("---", "");
  return lines.join("\n") + lo.contentMd;
}
function renderMarpToStaticHtml(lo) {
  const markdown = buildMarpMarkdown(lo);
  const { html, css } = marp.render(markdown);
  return { slidesHtml: html, css };
}
var marp;
var init_marp_renderer = __esm({
  "packages/jsr/gen/src/services/marp-renderer.ts"() {
    marp = new Marp({
      container: { tag: "div", class: "marp-slides" },
      html: true
    });
  }
});

// packages/jsr/gen/src/services/course-emitter.ts
async function emitTalk(lo, path9) {
  const talkPath = `${path9}/${lo.id}`;
  if (isMarpContent(lo)) {
    const { slidesHtml, css } = renderMarpToStaticHtml(lo);
    await publishTemplate(talkPath, "index.html", "Talk", { ...lo, marpHtml: slidesHtml, marpCss: css });
  } else {
    await publishTemplate(talkPath, "index.html", "Talk", lo);
  }
}
async function emitNote(lo, path9) {
  const notePath = `${path9}/${lo.id}`;
  await publishTemplate(notePath, "index.html", "Note", lo);
}
async function emitTutorial(lo, path9) {
  const tutorialPath = `${path9}/${lo.id}`;
  await publishTemplate(tutorialPath, "index.html", "Tutorial", lo);
}
async function emitLab(lo, path9) {
  const labPath = `${path9}/${lo.id}`;
  for (let index = 0; index < lo.los.length; index++) {
    const step = lo.los[index];
    const nextStep = index < lo.los.length - 1 ? lo.los[index + 1] : null;
    const prevStep = index > 0 ? lo.los[index - 1] : null;
    if (index === 0) {
      await publishTemplate(labPath, "index.html", "Lab", { lab: lo, labStep: step, nextStep, prevStep });
    } else {
      await publishTemplate(labPath, `${step.shortTitle}.html`, "Lab", { lab: lo, labStep: step, nextStep, prevStep });
    }
  }
}
async function emitLoPage(lo, path9) {
  if (lo.type == "lab") {
    await emitLab(lo, path9);
  }
  if (lo.type == "note" || lo.type == "panelnote") {
    await emitNote(lo, path9);
  }
  if (lo.type == "tutorial") {
    await emitTutorial(lo, path9);
  }
  if (lo.type == "topic") {
    await emitComposite(lo, `${path9}`);
  }
  if (lo.type == "talk") {
    await emitTalk(lo, `${path9}`);
  }
}
async function emitUnit(lo, path9) {
  for (const loItem of lo.los) {
    await emitLoPage(loItem, path9);
  }
}
async function emitLo(lo, path9) {
  if (lo.type == "unit" || lo.type == "side") {
    const unitPath = `${path9}/${lo.id}`;
    await emitUnit(lo, unitPath);
  } else {
    await emitLoPage(lo, path9);
  }
}
async function emitComposite(lo, path9) {
  const topicPath = `${path9}/${lo.id}`;
  if (lo.los) {
    for (const loItem of lo.los) {
      await emitLo(loItem, topicPath);
    }
  }
  await publishTemplate(topicPath, "index.html", "Composite", lo);
}
async function emitWalls(path9, lo) {
  if (lo.walls) {
    for (const los of lo.walls) {
      await publishTemplate(path9, `${los[0].type}.html`, "Wall", { course: lo, los });
    }
  }
}
async function emitStaticCourse(path9, lo) {
  if (lo.los) {
    for (const loItem of lo.los) {
      await emitComposite(loItem, path9);
    }
  }
  await publishTemplate(path9, "index.html", "Composite", lo);
  await emitWalls(path9, lo);
}
var init_course_emitter = __esm({
  "packages/jsr/gen/src/services/course-emitter.ts"() {
    init_template_engine();
    init_marp_renderer();
  }
});

// packages/jsr/gen/src/templates/vento-templates.ts
var ventoTemplates;
var init_vento_templates = __esm({
  "packages/jsr/gen/src/templates/vento-templates.ts"() {
    ventoTemplates = {
      "Composite.vto": '{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}\n{{ import { compositeCard } from "/components/cards/CompositeCard.vto" }}\n\n{{ layout "layouts/main.vto" }}\n  {{ mainNavigator(lo, null) }}\n  {{ compositeCard(lo) }}\n{{ /layout }}\n  ',
      "Lab.vto": `{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}
{{ import { loContext } from "/components/navigators/LoContext.vto" }}


{{ layout "layouts/main.vto" }}
    <script>hljs.highlightAll();</script>
  {{ mainNavigator(lo.lab) }}

  <div class="mx-10 flex justify-between gap-6">
    <!-- Main Content Area -->
    <div class="flex-1 pb-14">
      <div class="flex gap-4">
        <!-- Lab Navigation Sidebar - Desktop -->
        <aside class="hidden w-72 lg:block">
          <div class="bg-[rgb(245,245,245)] sticky top-14 rounded-xl py-4">
            <ul class="menu menu-compact">
              {{> index=0 }}
              {{ for chapter of lo.lab.los }}
                <a class="p-4 py-3 text-base {{ lo.labStep.shortTitle === chapter.shortTitle ? 'font-bold bordered' : '' }}" 
                   href="{{ index === 0 ? './index.html' : \`./\${chapter.shortTitle}.html\` }}">
                  {{ chapter.title }}
                </a>
                {{> index++ }}
              {{ /for }}
            </ul>
          </div>
        </aside>
        
        <!-- Lab Content -->
        <article class="prose flex-1 max-w-[65ch] 2xl:max-w-[120ch] prose-pre:overflow-x-auto">
          {{ lo.labStep.contentHtml }}
        </article>
      </div>
      
      <!-- Mobile Navigation Bar -->
      <nav class="bg-[rgb(245,245,245)] fixed bottom-0 left-0 z-50 w-full p-2 flex justify-between lg:hidden">
        <a class="btn btn-sm text-base capitalize" 
           href="{{ lo.prevStep?.shortTitle === lo.lab.los[0].shortTitle ? 'index' : lo.prevStep?.shortTitle }}.html">
           {{ lo.prevStep?.title }}
        </a>
        <a class="btn btn-sm text-base capitalize" 
           href="{{ lo.nextStep?.shortTitle }}.html">
           {{ lo.nextStep?.title }}
        </a>
      </nav>
    </div>
    
    <!-- Context Sidebar -->
    {{ loContext(lo.lab) }}
  </div>
{{ /layout }}
`,
      "Note.vto": '{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}\n{{ import { noteCard } from "/components/cards/NoteCard.vto" }}\n{{ import { loContext } from "/components/navigators/LoContext.vto" }}\n\n{{ layout "layouts/main.vto" }}\n  {{ mainNavigator(lo) }}\n  <div class="mr-10 ml-10 flex justify-between">\n    <div class="w-full">\n      {{ noteCard(lo) }}\n    </div>\n    {{ loContext(lo) }}\n  </div>\n\n{{ /layout }}\n',
      "Talk.vto": '{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}\n{{ import { talkCard } from "/components/cards/TalkCard.vto" }}\n{{ import { loContext } from "/components/navigators/LoContext.vto" }}\n\n{{ layout "layouts/main.vto" }}\n  {{ mainNavigator(lo) }}\n  <div class="mr-10 ml-10 flex justify-between">\n    <div class="w-full">\n    {{ talkCard(lo) }}\n    </div>\n    {{ loContext(lo) }}\n  </div>\n\n{{ /layout }}\n',
      "Topic.vto": '{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}\n{{ import { compositeCard } from "/components/cards/CompositeCard.vto" }}\n\n{{ layout "layouts/main.vto" }}\n  {{ mainNavigator(lo) }}\n  {{ compositeCard(lo) }}\n{{ /layout }}\n',
      "Tutorial.vto": '{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}\n{{ import { noteCard } from "/components/cards/NoteCard.vto" }}\n{{ import { loContext } from "/components/navigators/LoContext.vto" }}\n{{ import { talkCard } from "/components/cards/TalkCard.vto" }}\n\n{{ layout "layouts/main.vto" }}\n  {{ mainNavigator(lo) }}\n  <div class="mr-10 ml-10 flex justify-between">\n    <div class="w-full">\n      {{ noteCard(lo) }}\n      {{ if lo.pdfFile }}\n        {{ talkCard(lo) }}\n      {{ /if }}\n    </div>\n    {{ loContext(lo) }}\n  </div>\n\n{{ /layout }}\n',
      "Wall.vto": '{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}\n{{ import { card } from "/components/cards/Card.vto" }}\n\n{{ layout "layouts/main.vto" }}\n  {{ mainNavigator(lo.course, true) }}\n  <div class="bg-base-100 rounded-xl shadow-lg">\n    <div class="flex flex-wrap justify-center">\n      {{ for item of lo.los }}\n        {{ card(item, true) }} \n      {{ /for }}\n    </div>\n  </div>\n{{ /layout }}\n',
      "components/cards/Card.vto": `{{ import { icon } from "/components/iconography/Icon.vto" }}

{{ export function card(lo, isAbsolute = false) }}
  <div class="card compact bg-[{{ lo.type |> loBackgroundColour }}]  text-center shadow-2xl rounded-box card-corner bg-base-100 m-2 border-t-8 border-b-8 z-0 w-60 border-[1px] border-[{{ lo.type |> loBorderColour }}] w-60 h-[23rem] transition-all hover:scale-[1.10]">
    <a href="{{ lo, isAbsolute|> generateLink }}">
      <div class="flex flex-row justify-between items-center p-3">
        <h3 class="card-title text-md font-normal">{{ lo.title }}</h3>
        {{ icon(lo.type, 30, "", "") }}
      </div>
      <figure class="flex justify-center">
        {{ if lo.icon }}
          <span class="iconify" data-icon="{{ lo.icon.type }}" data-width="164" style="color:{{ lo.icon.color }};"></span>
        {{ else }}
          <img loading="lazy" class="object-scale-down w-full h-40" src="{{ lo, isAbsolute |> generateImg }}" alt="{{ lo.title }}">
        {{ /if }}
      </figure>
      <div class="card-body">
        <div>
          {{ if lo.videoid && lo.videoid !== 'none' }}
            <div class="flex justify-center">
              {{ if lo.videoids.videoIds.length > 0 && lo.videoids.videoIds[lo.videoids.videoIds.length - 1].service === 'heanet' }}
                {{ icon("video", 30, "https://media.heanet.ie/page/" + lo.videoids.videoIds[lo.videoids.videoIds.length - 1].id, "Play") }}
              {{ else if lo.videoids.videoIds.length > 0 && lo.videoids.videoIds[lo.videoids.videoIds.length - 1].service === 'vimp' }}
                {{ icon("video", 30, "https://vimp.oth-regensburg.de/media/embed?key=" + lo.videoids.videoIds[lo.videoids.videoIds.length - 1].id, "Play") }}
              {{ else if lo.videoids.videoIds.length > 0 && lo.videoids.videoIds[lo.videoids.videoIds.length - 1].service === 'panopto' }}
                {{ set panoptoUrl = lo.videoids.videoIds[lo.videoids.videoIds.length - 1].id |> panoptoViewerUrl }}
                {{ icon("video", 30, panoptoUrl, "Play") }}
              {{ else }}
                {{ icon("video", 30, "https://www.youtube.com/watch?v=" + lo.videoid, "Play") }}
              {{ /if }}
            </div>
          {{ /if }}
          <div class="prose line-clamp-3">
            {{ lo.summary }}
          </div>
        </div>
      </div>
    </a>
  </div>
{{ /export }}
`,
      "components/cards/CardDeck.vto": '{{ import { card } from "/components/cards/Card.vto" }}\n\n{{ export function cardDeck(los) }}\n  <div class="flex flex-wrap justify-center">\n    {{ for lo of los }}\n      {{ card(lo) }}\n    {{ /for }}\n  </div>\n{{ /export }}\n',
      "components/cards/CompositeCard.vto": '{{ import { cardDeck } from "/components/cards/CardDeck.vto" }}\n{{ import { unitCard } from "/components/cards/UnitCard.vto" }}\n{{ import { panelCards } from "/components/cards/PanelCards.vto" }}\n{{ import { mainNavigator } from "/components/navigators/MainNavigator.vto" }}\n\n{{ export function compositeCard(lo) }}\n  {{ if lo.units.sides.length > 0 }}\n    <div class="block md:flex w-11/12 mx-auto">\n      <div class="w-full">\n        {{ panelCards(lo.panels, "./") }}\n        {{ for unit of lo.units.units }}\n          <div class="mt-2">\n            {{ unitCard(unit) }}\n          </div>\n        {{ /for }}\n        {{ cardDeck(lo.units.standardLos) }}\n      </div>\n      <div class="block w-full md:w-[30rem] md:ml-2">\n        {{ for side of lo.units.sides }}\n          {{ unitCard(side) }}\n        {{ /for }}\n      </div>\n    </div>\n  {{ else }}\n    {{ panelCards(lo.panels, "./") }}\n    {{ for unit of lo.units.units }}\n      <div class="w-11/12 mx-auto mt-2">\n        {{ unitCard(unit) }}\n      </div>\n    {{ /for }}\n    {{ cardDeck(lo.units.standardLos) }}\n  {{ /if }}\n{{ /export }}\n',
      "components/cards/Image.vto": '{{ export function image(lo, path) }}\n  {{ if lo.icon }}\n    <span class="iconify" data-icon="{{ lo.icon.type }}" data-width="164" style="color:{{ lo.icon.color }};"></span>\n  {{ else }}\n      <img loading="lazy" class="object-scale-down w-full h-40" src="{{ path }}/{{ lo.id }}/{{ lo.imgFile }}" alt="{{ lo.title }}">\n  {{ /if }}\n{{ /export }}\n',
      "components/cards/NoteCard.vto": '{{ export function noteCard(lo) }}\n  <div class="prose w-full max-w-none break-words p-4">\n    {{ lo.contentHtml }}\n  </div>\n{{ /export }}\n',
      "components/cards/PanelCards.vto": '{{ import { videoCard } from "/components/cards/VideoCard.vto" }}\n{{ import { talkCard } from "/components/cards/TalkCard.vto" }}\n{{ import { noteCard } from "/components/cards/NoteCard.vto" }}\n\n{{ export function panelCards(lo, path) }}\n  {{ for video of lo.panelVideos }}\n    {{ videoCard(video, path) }}\n  {{ /for }}\n  {{ for talk of lo.panelTalks }}\n    {{ talkCard(talk, path) }}\n  {{ /for }}\n  {{ for note of lo.panelNotes }}\n    {{ noteCard(note, path) }}\n  {{ /for }}\n{{ /export }}\n',
      "components/cards/TalkCard.vto": `{{ export function talkCard(lo) }}
  {{ if lo.marpHtml }}
    <style>
      .marp-container {
        position: relative;
        width: 100%;
        max-width: 960px;
        margin: 0 auto;
      }
      .marp-slide-wrapper {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        overflow: hidden;
        background: white;
        border-radius: 0.5rem;
        box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
      }
      .marp-slide-wrapper svg[data-marpit-svg] {
        width: 100%;
        height: 100%;
        display: block;
      }
      .marp-nav {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 1rem;
        padding: 0.75rem;
      }
      .marp-nav button {
        padding: 0.5rem 1rem;
        border-radius: 0.375rem;
        border: 1px solid #d1d5db;
        background: white;
        cursor: pointer;
        font-size: 0.875rem;
      }
      .marp-nav button:hover {
        background: #f3f4f6;
      }
      .marp-nav button:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .marp-slide-counter {
        font-size: 0.875rem;
        color: #6b7280;
        min-width: 5rem;
        text-align: center;
      }
    </style>
    <div class="bg-base-100 rounded-xl shadow-lg p-4 my-4">
      <div class="marp-container" id="marp-presentation">
        <div class="marp-slide-wrapper marp-slides" id="marp-viewport"></div>
        <div class="marp-nav">
          <button id="marp-prev" onclick="marpNav(-1)" disabled>&larr; Previous</button>
          <span class="marp-slide-counter" id="marp-counter">1 / 1</span>
          <button id="marp-next" onclick="marpNav(1)">Next &rarr;</button>
        </div>
      </div>
    </div>
    <script id="marp-source" type="text/html">{{ lo.marpHtml }}</script>
    <script id="marp-css-source" type="text/css">{{ lo.marpCss }}</script>
    <script>
      (function() {
        var sourceEl = document.getElementById('marp-source');
        var cssEl = document.getElementById('marp-css-source');
        var container = document.createElement('div');
        container.innerHTML = sourceEl.textContent;
        var wrapper = container.querySelector('.marp-slides') || container;
        var nodes = wrapper.querySelectorAll('svg[data-marpit-svg]');
        if (nodes.length === 0) nodes = wrapper.querySelectorAll(':scope > section');
        var slides = Array.from(nodes).map(function(s) { return s.outerHTML; });
        var css = cssEl.textContent;
        sourceEl.remove();
        cssEl.remove();
        if (slides.length === 0) return;
        var styleTag = document.createElement('style');
        styleTag.textContent = css;
        document.head.appendChild(styleTag);
        var idx = 0;
        var viewport = document.getElementById('marp-viewport');
        viewport.innerHTML = slides[0];
        update();
        function update() {
          document.getElementById('marp-counter').textContent = (idx + 1) + ' / ' + slides.length;
          document.getElementById('marp-prev').disabled = idx === 0;
          document.getElementById('marp-next').disabled = idx === slides.length - 1;
        }
        window.marpNav = function(dir) {
          var next = idx + dir;
          if (next >= 0 && next < slides.length) {
            idx = next;
            viewport.innerHTML = slides[idx];
            update();
          }
        };
        document.addEventListener('keydown', function(e) {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); marpNav(1); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); marpNav(-1); }
        });
      })();
    </script>
  {{ else }}
    <div class="bg-base-100 rounded-xl shadow-lg p-4 my-4">
      <iframe src="./{{ lo.pdfFile }}" width="100%" height="800px"></iframe>
    </div>
  {{ /if }}
{{ /export }}
`,
      "components/cards/UnitCard.vto": '{{ import { image } from "/components/cards/Image.vto" }}\n{{ import { cardDeck } from "/components/cards/CardDeck.vto" }}\n{{ import { videoCard } from "/components/cards/VideoCard.vto" }}\n{{ import { talkCard } from "/components/cards/TalkCard.vto" }}\n{{ import { noteCard } from "/components/cards/NoteCard.vto" }}\n{{ import { panelCards } from "/components/cards/PanelCards.vto" }}\n\n{{ export function unitCard(lo) }}\n    <div class="bg-zinc-100 mb-2 w-full overflow-hidden rounded-xl border-[1px] p-4">\n    <div class="flex justify-between w-full">\n      <h2 class="p-2 text-xl font-semibold">\n        {{ lo.title }}\n      </h2>\n    </div>\n    {{ panelCards(lo.panels, "./") }}\n    <div class="flex flex-wrap justify-center">\n      {{ cardDeck(lo.units.standardLos) }}\n    </div>\n  </div>\n{{ /export }}\n',
      "components/cards/VideoCard.vto": `{{ export function videoCard(lo) }}
  <div class="bg-base-100 rounded-xl shadow-lg p-4 my-4">
    {{ if lo.videoids.videoIds.length > 0 && lo.videoids.videoIds[lo.videoids.videoIds.length - 1].service === 'heanet' }}
      <vime-player controls cross-origin="true">
        <vime-hls version="latest" cross-origin="true">
          <source
            data-src="https://media.heanet.ie/m3u8/{{ lo.videoids.videoIds[lo.videoids.videoIds.length - 1].id }}"
            type="application/x-mpegURL"/>
        </vime-hls>
      </vime-player>
    {{ else if lo.videoids.videoIds.length > 0 && lo.videoids.videoIds[lo.videoids.videoIds.length - 1].service === 'vimp' }}
      <div class="mx-auto block h-[405px] w-[720px]">
        <iframe
          title="{{ lo.title }}"
          src="https://vimp.oth-regensburg.de/media/embed?key={{ lo.videoids.videoIds[lo.videoids.videoIds.length - 1].id }}&autoplay=false&controls=true"
          class="iframeLoaded"
          width="720"
          height="405"
          aria-label="media embed code"
          allowtransparency="true"
          allowfullscreen></iframe>
      </div>
    {{ else if lo.videoids.videoIds.length > 0 && lo.videoids.videoIds[lo.videoids.videoIds.length - 1].service === 'panopto' }}
      <div class="relative mx-auto aspect-video w-4/5" style="padding-top: 40%;">
        <iframe
          title="{{ lo.title }}"
          class="absolute inset-0 w-full h-full"
          src="{{ lo.videoids.videoIds[lo.videoids.videoIds.length - 1].id |> panoptoEmbedUrl }}"
          allow="autoplay"
          allowfullscreen></iframe>
      </div>
    {{ else }}
      <div class="relative mx-auto aspect-video w-4/5" style="padding-top: 40%;">
        <iframe 
          title="{{ lo.title }}" 
          class="absolute inset-0 w-full h-full" 
          src="https://www.youtube.com/embed/{{ lo.videoids.videoid }}" 
          allow="encrypted-media" 
          allowfullscreen 
          uk-responsive></iframe>
      </div>
    {{ /if }}
  </div>
{{ /export }}
`,
      "components/iconography/Icon.vto": '{{ export function icon (type, size, link, tip, blankWindow) }}\n  {{ if (link === "") }}\n    <div>\n  {{ else }}\n    {{ if blankWindow }}\n      <a href="{{ link }}" target="_blank" ">\n    {{ else }}\n      <a href="{{ link }}">\n    {{ /if }}\n    <div class="tooltip tooltip-bottom" data-tip="{{ tip }}">\n  {{ /if }}\n   <span class="mx-2 iconify" data-icon="{{ type |> iconType }}" data-height="{{ size }}" style="color:{{ type |> loBorderColour}}"></span>\n  </div> \n  {{ if (link != "") }}\n    </a>\n  {{ /if }}\n{{ /export }}\n\n{{ export function customicon (iconifytype, colour, size, link, tip) }}\n  {{ if (link === "") }}\n    <div>\n  {{ else }}\n    <a href="{{ link }}" target="_blank">\n      <div class="tooltip tooltip-bottom" data-tip="{{ tip }}">\n  {{ /if }}\n    <span class="mx-2 iconify" data-icon="{{ iconifytype }}" data-height="{{ size }}" style="color:{{ colour }}"></span>\n  </div>\n  {{ if (link != "") }}\n     </a>\n  {{ /if }}\n{{ /export }}',
      "components/navigators/LoContext.vto": '{{ import { loReference } from "/components/navigators/LoReference.vto" }}\n{{ import { image } from "/components/cards/Image.vto" }}\n\n{{ export function loContext (lo) }}\n\n  {{ set topic = lo.parentLo }}\n  {{ if topic.type !== "course" && topic.type !== "topic" }}\n    {{ set topic = topic.parentLo }}\n  {{/if}} \n\n\n  <div class="hidden xl:block card w-80 min-w-80 max-w-80 p-4 text-center shadow-2xl rounded-box bg-[{{ "web" |> loBackgroundColour }}] m-2 h-auto overflow-y-auto self-start sticky top-20">\n    <h3 class="font-bold mb-2">{{lo.title}}</h3>\n    \n    {{ if lo.icon }}\n      <div class="flex justify-center items-center">\n        <span class="iconify" data-icon="{{ lo.icon.type }}" data-width="164" style="color:{{ lo.icon.color }};"></span>\n      </div>\n    {{ else }}\n      <img loading="lazy" class="rounded-xl object-scale-down h-32 mx-auto" src="{{ lo.imgFile }}" alt="{{ lo.title }}">\n    {{ /if }}\n    \n    <div class="mt-4 text-left">\n      {{ for loref of topic?.toc }}\n        {{ loReference(loref, "../", 0) }}\n        {{ for loref2 of loref?.toc }}\n          {{ loReference(loref2, `../../` + loref.id + "/", 4) }}\n           {{ for loref3 of loref2?.toc }}\n            {{ loReference(loref3, `../../../` + loref.id + "/", 8) }}\n           {{/for}}\n        {{/for}}\n      {{/for}}\n    </div>\n  </div>\n\n{{/export}}',
      "components/navigators/LoReference.vto": '{{ import { icon } from "/components/iconography/Icon.vto" }}\n\n{{ export function loReference (lo, prefix, indent) }}\n  <div class="flex py-1 ml-{{indent}}">\n    <a href="{{ lo, prefix |> generateRefLink }}" class="flex">\n    {{ icon(lo.type, 30, "", "") }}\n    <span class="mb-1 ml-2"> {{ lo.title }} </span>\n  </a>\n  {{ if lo.video && lo.type != "panelvideo"}}\n    <a class="flex pl-4" href="{{ lo |> generateVideoLink }}" target="_blank">\n      {{ icon("video", 24, "", "") }}\n    </a>\n  {{/if}}\n</div>\n{{ /export }}',
      "components/navigators/MainNavigator.vto": '{{ import { titleCard }   from "/components/navigators/support/TitleCard.vto"}}\n{{ import { breadcrumbs } from "/components/navigators/support/Breadcrumbs.vto"}}\n{{ import { companions } from "/components/navigators/support/Companions.vto"}}\n{{ import { walls } from "/components/navigators/support/Walls.vto"}}\n{{ import { toc } from "/components/navigators/support/Toc.vto"}}\n{{ import { tocButton } from "/components/navigators/support/TocButton.vto"}}\n{{ import { icon } from "/components/iconography/Icon.vto"}}  \n{{ import { infoButton } from "/components/navigators/support/InfoButton.vto"}}\n{{ import { info } from "/components/navigators/support/Info.vto"}}\n\n\n{{ export function mainNavigator (lo, isWall) }}\n  <div class="p-3 shadow-lg bg-zinc-100 text-base-content rounded-box nav-corner mb-1 justify-start z-40 flex items-center mt-2">\n    <div class="ml-0">{{ infoButton() }}</div>\n    <div class="ml-2">{{ titleCard(lo) }}</div>\n    <div class="ml-auto">{{ tocButton() }}</div>\n  </div>\n  <div class="flex flex-wrap lg:flex-nowrap mb-2">\n   {{ breadcrumbs(lo, isWall) }}\n   {{ companions(lo?.parentCourse?.properties) }}\n   {{ walls(lo) }}   \n   {{ toc(lo) }}\n   {{ info(lo) }}\n  </div>\n{{ /export }}  ',
      "components/navigators/support/Breadcrumbs.vto": '{{ import { icon } from "/components/iconography/Icon.vto"}}\n\n{{ export function breadcrumbs (lo, isWall) }}\n  <div class="pl-3 shadow-lg text-black bg-[rgb(225,239,240)] rounded-box nav-corner horizontal text-neutral-content text-sm breadcrumbs flex flex-auto content-center h-12">\n    <ul>\n      {{ if isWall }}\n        <li class="">\n          <a href="./index.html">\n            {{ icon("moduleHome", 20, "", "") }}\n            <span class="hidden text-xs lg:block ">\n              {{ lo.title }}\n            </span>\n          </a>\n        </li>\n      {{ else }}\n        {{> let loopIndex = 0 }}\n        {{> let loopLength = lo.breadCrumbs.length-1 }}\n        {{ for l of lo.breadCrumbs }}\n          <li class="">\n            <a href="{{ loopLength, l |> generateCrumbLink }}">\n              {{ if l.type == "course" }}\n                {{ icon("moduleHome", 20, "", "") }}\n              {{ else }}\n                {{ icon("topic", 20, "") }}\n              {{ /if }}\n              <span class="hidden text-xs lg:block -m-1">\n                {{ l.title }}\n              </span>\n            </a>\n            {{> loopLength-- }}\n          </li>\n        {{ /for }}\n      {{ /if }}\n    </ul>\n  </div>\n{{ /export }}',
      "components/navigators/support/Companions.vto": '{{ import { icon, customicon } from "/components/iconography/Icon.vto" }}\n\n{{ export function companions(properties) }}\n  {{ if properties?.moodle || properties?.slack || properties?.youtube || properties?.teams }}\n    <div class="hidden xl:block p-3 flex-wrap lg:flex-none shadow-lg bg-[rgb(225,239,240)]  text-neutral-content rounded-box nav-corner horizontal h-12">\n      {{ if properties.moodle }}\n        {{ icon("moodle", 20, properties.moodle, "To Moodle ...", true) }}\n      {{ /if }}\n      {{ if properties.slack }}\n        {{ icon("slack", 20, properties.slack, "To Slack ...", true) }}\n      {{ /if }}\n      {{ if properties.youtube }}\n        {{ icon("youtube", 20, properties.youtube, "To Youtube ...", true) }}\n      {{ /if }}\n      {{ for key, value of properties.companions }}\n        {{ customicon(value.icon.icon, value.icon.colour, 20, value.link, value.title) }}\n      {{ /for }}\n    </div>\n  {{ /if }}\n{{ /export }}\n',
      "components/navigators/support/Info.vto": '{{ import { loContext } from "/components/navigators/LoContext.vto" }}\n{{ import { icon } from "/components/iconography/Icon.vto" }}\n\n\n{{ export function info (lo) }}\n  <el-dialog>\n\n    <dialog id="infodrawer" aria-labelledby="drawer-title" class="fixed inset-0 size-auto max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-transparent">\n        <div tabindex="0" class="absolute inset-0 pr-10 focus:outline-none sm:pr-16 flex">\n          <el-dialog-panel class="block size-full max-w-md transform transition duration-500 ease-in-out data-closed:-translate-x-full sm:duration-700">\n            <div class="relative flex h-full flex-col overflow-y-auto bg-white py-6 shadow-xl dark:bg-gray-800 dark:after:absolute dark:after:inset-y-0 dark:after:right-0 dark:after:w-px dark:after:bg-white/10">\n            <div class="px-4 sm:px-6">\n                <div class="flex items-start justify-between">\n                <h2 id="drawer-title" class="text-base font-semibold text-gray-900 dark:text-white">Course Info</h2>\n                <div class="ml-3 flex h-7 items-center">\n                    <button type="button" command="close" commandfor="infodrawer" class="relative rounded-md text-gray-400 hover:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:hover:text-white dark:focus-visible:outline-indigo-500">\n                    <span class="absolute -inset-2.5"></span>\n                    <span class="sr-only">Close panel</span>\n                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" data-slot="icon" aria-hidden="true" class="size-6">\n                        <path d="M6 18 18 6M6 6l12 12" stroke-linecap="round" stroke-linejoin="round" />\n                    </svg>\n                    </button>\n                </div>\n              </div>\n            </div>\n            <div class="relative mt-6 flex-1 px-4 sm:px-6">\n              <article>\n                <prose class="prose dark:prose-invert">\n                  {{lo?.parentCourse?.contentHtml }}\n                </prose>\n              </article>\n            </div>\n          </el-dialog-panel>\n        </div>\n    </dialog>\n  </el-dialog>\n{{ /export }}',
      "components/navigators/support/InfoButton.vto": ' {{ import { icon } from "/components/iconography/Icon.vto"}}\n\n{{ export function infoButton }}\n   <button command="show-modal" commandfor="infodrawer" class="ml-auto rounded-md bg-gray-950/5 px-2.5 py-1.5 hover:bg-gray-950/10 dark:bg-white/10 dark:inset-ring dark:inset-ring-white/5 dark:hover:bg-white/20">\n    {{ icon("info", 20, "", "Open Course Information  ...", true) }} \n  </button> \n{{ /export }}',
      "components/navigators/support/TitleCard.vto": '{{ export function titleCard (lo) }}\n  <div class="flex flex-row">\n    <div>\n      {{ if (lo?.icon) }}\n        <span class="iconify" data-icon="{{ lo.icon.type }}" data-width="50" style="color:{{ lo.icon.color }};"></span>\n      {{ else }}\n        <img loading="lazy" class="h-12" src="./{{ lo.imgFile }}" alt="{{ lo.title }}"/>\n      {{ /if }}\n    </div>\n    <div class="ml-4 flex-nowrap">\n      <h2 class="mr-4 font-bold">{{ lo.title }}</h2>\n      <h2>\n        {{ if (lo.type == "course") }}\n          {{ lo?.properties?.credits }}\n        {{ else }}\n          {{ lo?.parentLo?.title }}\n        {{ /if }}\n      </h2>\n    </div>\n  </div>\n{{ /export }}',
      "components/navigators/support/Toc.vto": '{{ import { loContext } from "/components/navigators/LoContext.vto" }}\n{{ import { icon } from "/components/iconography/Icon.vto" }}\n\n{{ export function loReference (fromlo, lo, indent) }}\n  <div class="flex py-1 ml-{{indent}}">\n    <a href="{{ fromlo, lo |> tocLink }}" class="flex">\n      {{ icon(lo?.type, 30, "", "") }}\n      <span class="mb-1 ml-2"> {{ lo?.title }} </span>\n    </a> \n    {{ if lo.video && lo.type != "panelvideo"}}\n      <a class="flex pl-4" href="{{ lo |> generateVideoLink }}" target="_blank">\n        {{ icon("video", 24, "", "") }}\n      </a>\n    {{/if}} \n  </div>\n{{ /export }}\n\n{{ export function toc (lo) }}\n  <el-dialog>\n    <dialog id="tocdrawer" aria-labelledby="drawer-title" class="fixed inset-0 size-auto max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-transparent">\n        <div tabindex="0" class="absolute inset-0 pl-10 focus:outline-none sm:pl-16">\n        <el-dialog-panel class="ml-auto block size-full max-w-md transform transition duration-500 ease-in-out data-closed:translate-x-full sm:duration-700">\n            <div class="relative flex h-full flex-col overflow-y-auto bg-white py-6 shadow-xl dark:bg-gray-800 dark:after:absolute dark:after:inset-y-0 dark:after:left-0 dark:after:w-px dark:after:bg-white/10">\n            <div class="px-4 sm:px-6">\n                <div class="flex items-start justify-between">\n                <h2 id="drawer-title" class="text-base font-semibold text-gray-900 dark:text-white">Course Contents</h2>\n                <div class="ml-3 flex h-7 items-center">\n                    <button type="button" command="close" commandfor="tocdrawer" class="relative rounded-md text-gray-400 hover:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:hover:text-white dark:focus-visible:outline-indigo-500">\n                    <span class="absolute -inset-2.5"></span>\n                    <span class="sr-only">Close panel</span>\n                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" data-slot="icon" aria-hidden="true" class="size-6">\n                        <path d="M6 18 18 6M6 6l12 12" stroke-linecap="round" stroke-linejoin="round" />\n                    </svg>\n                    </button>\n                </div>\n                </div>\n            </div>\n            <div class="relative mt-6 flex-1 px-4 sm:px-6">\n              {{ for topic of lo.parentCourse.toc }}\n                {{ loReference(lo,topic, 0) }}\n                  {{ for loref of topic?.toc }}\n                   {{ loReference(lo, loref, 4) }}\n                   {{ for loref2 of loref?.toc }}\n                     {{ loReference(lo, loref2, 8) }}\n                     {{ for loref3 of loref2?.toc }}\n                       {{ loReference(lo, loref3, 12) }}\n                    {{/for}}\n                  {{/for}}\n                {{/for}}   \n              {{ /for }}\n            </div>\n            </div>\n        </el-dialog-panel>\n        </div>\n    </dialog>\n  </el-dialog>\n{{ /export }}',
      "components/navigators/support/TocButton.vto": ' {{ import { icon } from "/components/iconography/Icon.vto"}}\n\n{{ export function tocButton }}\n   <button command="show-modal" commandfor="tocdrawer" class="ml-auto rounded-md bg-gray-950/5 px-2.5 py-1.5 hover:bg-gray-950/10 dark:bg-white/10 dark:inset-ring dark:inset-ring-white/5 dark:hover:bg-white/20">\n    {{ icon("toc", 20, "", "Open Table of Contents ...", true) }} \n  </button> \n{{ /export }}',
      "components/navigators/support/Walls.vto": `{{ import { icon } from "/components/iconography/Icon.vto"}}

{{ export function walls(lo) }}
  <div class="hidden xl:block p-3 flex-wrap lg:flex-none shadow-lg bg-[rgb(225,239,240)] text-neutral-content rounded-box nav-corner horizontal h-12">
    {{ for wall of lo.parentCourse.walls }}
      {{ set type = wall[0].type }}
      {{ set path = lo |> wallLink }}
      {{ icon(type, 20, path + type + ".html", "All " + type + "'s in module") }}
    {{ /for }}
  </div>
{{ /export }}
`,
      "layouts/main.vto": '<!DOCTYPE html>\n<html>\n  <head>\n    <meta charset="UTF-8" />\n    <link rel="icon" href="/favicon.ico" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>Tutors</title>\n    <link rel="stylesheet" href="/global.css" />\n    <link rel="preconnect" href="https://fonts.googleapis.com" />\n    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />\n    <link href="https://cdn.jsdelivr.net/npm/daisyui@5" rel="stylesheet" type="text/css" />\n    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>\n    <link rel="stylesheet" href="https://unpkg.com/@tailwindcss/typography@0.4.1/dist/typography.min.css" />\n    \n    <link href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/base16/chalk.min.css" rel="stylesheet" />\n    <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js"></script>\n\n    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@vime/core@^4/themes/default.css" />\n    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@vime/core@^4/themes/light.css" />\n    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.18.1/dist/katex.min.css" />\n    <script type="module" src="https://cdn.jsdelivr.net/npm/@vime/core@^4/dist/vime/vime.esm.js"></script>\n    <script src="https://cdn.jsdelivr.net/npm/@tailwindplus/elements@1" type="module"></script>\n  </head>\n\n  <body>\n    <div class="flex h-screen flex-col" data-theme="light">\n    {{ content }}\n    </div>\n    <script src="https://code.iconify.design/2/2.1.2/iconify.min.js"></script>\n\n  </body>\n</html>\n'
    };
  }
});

// packages/jsr/gen/src/templates/template-writer.ts
import * as fs9 from "node:fs";
import * as path7 from "node:path";
function writeVentoTemplates(folder, srcVentoFolder = "") {
  const destVentoDir = path7.join(folder, "vento");
  if (srcVentoFolder) {
    copyFolder(srcVentoFolder, destVentoDir);
    return;
  }
  for (const [name, text2] of Object.entries(ventoTemplates)) {
    const target = path7.join(destVentoDir, name);
    fs9.mkdirSync(path7.dirname(target), { recursive: true });
    fs9.writeFileSync(target, text2);
  }
}
var init_template_writer = __esm({
  "packages/jsr/gen/src/templates/template-writer.ts"() {
    init_file_utils();
    init_vento_templates();
  }
});

// packages/jsr/gen/src/tutors.ts
function parseCourse(folder, silent = false) {
  const lr = buildTree(folder);
  const course = buildCourse(lr, silent);
  return [course, lr];
}
function copyAssets(lr, folder) {
  copyAssetFiles(lr, folder);
}
function generateDynamicCourse(lo, folder) {
  writeFile(folder, "tutors.json", JSON.stringify(lo));
  generateNetlifyToml(folder);
  generateLlms(lo, folder);
  return true;
}
async function generateStaticCourse(course, destFolder, srcVentoFolder = "") {
  try {
    writeVentoTemplates(destFolder, srcVentoFolder);
    decorateCourseTree(course);
    initTemplateEngine(destFolder);
    await emitStaticCourse(destFolder, course);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error generating static course: ${message}
`);
    return false;
  }
}
var init_tutors2 = __esm({
  async "packages/jsr/gen/src/tutors.ts"() {
    init_course_builder();
    init_tutors();
    init_file_utils();
    init_netlify();
    init_llms();
    init_course_emitter();
    init_template_writer();
    init_template_engine();
    init_resource_builder();
    await loadMath();
  }
});

// packages/jsr/tutors/package.json
var package_default3;
var init_package = __esm({
  "packages/jsr/tutors/package.json"() {
    package_default3 = {
      name: "@tutors/tutors",
      version: "5.3.0",
      license: "MIT",
      private: true,
      type: "module",
      description: "Builds the course in the current folder into json/ for the Tutors reader",
      exports: {
        ".": "./main.ts"
      },
      dependencies: {
        "@tutors/tutors-gen-lib": "workspace:*"
      }
    };
  }
});

// packages/jsr/tutors/main.ts
var main_exports = {};
import * as fs10 from "node:fs";
import process3 from "node:process";
var versionStr;
var init_main = __esm({
  async "packages/jsr/tutors/main.ts"() {
    await init_tutors2();
    init_package();
    versionStr = `tutors: ${package_default3.version}`;
    if (!fs10.existsSync("course.md")) {
      process3.stdout.write("Cannot locate course.md. Please change to course folder and try again.\n");
    } else {
      const srcFolder = process3.cwd();
      const destFolder = `${srcFolder}/json`;
      const [course, lr] = parseCourse(srcFolder);
      generateDynamicCourse(course, destFolder);
      copyAssets(lr, destFolder);
    }
    process3.stdout.write(`${versionStr}
`);
  }
});

// packages/jsr/tutors-lite/src/run.ts
import * as fs11 from "node:fs";
import * as path8 from "node:path";
import process4 from "node:process";
async function runTutorsLite(srcFolder, srcVentoFolder = "", generator = defaultGenerator) {
  if (!fs11.existsSync(path8.join(srcFolder, "course.md"))) {
    process4.stderr.write("Cannot locate course.md. Please change to course folder and try again.\n");
    return 1;
  }
  const destFolder = `${srcFolder}/html`;
  const [course, lr] = generator.parseCourse(srcFolder);
  if (!await generator.generateStaticCourse(course, destFolder, srcVentoFolder)) {
    process4.stderr.write("tutors-lite: static generation failed; html/ is incomplete and assets were not copied.\n");
    return 1;
  }
  generator.copyAssets(lr, destFolder);
  return 0;
}
var defaultGenerator;
var init_run = __esm({
  async "packages/jsr/tutors-lite/src/run.ts"() {
    await init_tutors2();
    defaultGenerator = { parseCourse, generateStaticCourse, copyAssets };
  }
});

// packages/jsr/tutors-lite/package.json
var package_default4;
var init_package2 = __esm({
  "packages/jsr/tutors-lite/package.json"() {
    package_default4 = {
      name: "@tutors/tutors-lite",
      version: "5.3.0",
      license: "MIT",
      private: true,
      type: "module",
      description: "Builds the course in the current folder into html/, a website of its own",
      exports: {
        ".": "./main.ts"
      },
      dependencies: {
        "@tutors/tutors-gen-lib": "workspace:*"
      }
    };
  }
});

// packages/jsr/tutors-lite/src/version.ts
var versionLine;
var init_version = __esm({
  "packages/jsr/tutors-lite/src/version.ts"() {
    init_package2();
    versionLine = `tutors-lite: ${package_default4.version}`;
  }
});

// packages/jsr/tutors-lite/main.ts
var main_exports2 = {};
import process5 from "node:process";
var init_main2 = __esm({
  async "packages/jsr/tutors-lite/main.ts"() {
    await init_run();
    init_version();
    process5.exitCode = await runTutorsLite(process5.cwd());
    process5.stdout.write(`${versionLine}
`);
  }
});

// packages/jsr/tutors-cli/src/run.ts
import process6 from "node:process";

// packages/jsr/course-rules/src/ports.ts
function joinPath(...parts) {
  return parts.filter((part) => part !== "").join("/");
}
async function readText(fs12, path9) {
  return new TextDecoder().decode(await fs12.read(path9));
}

// packages/jsr/course-rules/src/finding.ts
var ruleCatalogue = [
  { id: "V001", severity: "error", summary: "The course folder has a course.md" },
  { id: "V002", severity: "error", summary: "Every folder that holds course material has a name that starts with a learning-object kind" },
  { id: "V003", severity: "error", summary: "Every unit, side and topic has a descriptor .md" },
  { id: "V004", severity: "error", summary: "Talks, notes and labs hold the files their kind needs" },
  { id: "V005", severity: "error", summary: "Web and GitHub links hold a URL or repository in their link file" },
  { id: "V006", severity: "error", summary: "properties.yaml, calendar.yaml, enrollment.yaml and badges.yaml parse and have the expected shape" },
  { id: "V007", severity: "warn", summary: "Folder names are lower-case ASCII with no spaces, and file names are ASCII with no spaces" },
  { id: "V008", severity: "warn", summary: "Every card's .md has a title on its first line" },
  { id: "V009", severity: "warn", summary: "Images a .md file or Marp deck shows exist and are under 2 MB" },
  { id: "V010", severity: "warn", summary: "Topics side by side are numbered in sequence (topic-01, topic-02, ...)" },
  { id: "V011", severity: "warn", summary: "A netlify.toml publishes the generated json or html folder" },
  { id: "V012", severity: "info", summary: "A unit, side or topic holds something" },
  { id: "V013", severity: "error", summary: "Every question in a quiz reaches students: each has text, two or more answers and a right answer that exists" },
  { id: "V014", severity: "warn", summary: "A quiz's settings are read as written: one quiz block, and a time limit in whole seconds" },
  { id: "V015", severity: "error", summary: "A Marp deck starts with marp: true, so Tutors shows it as slides" },
  { id: "V016", severity: "warn", summary: "A Talk has one Marp deck, on a theme Tutors has, with no script the reader removes" },
  { id: "V017", severity: "error", summary: "Every Mermaid diagram draws (checked where a shell supplies a diagram checker)" },
  { id: "V018", severity: "warn", summary: "A folder Tutors leaves out holds working files (code, scripts, slide sources), not course material" },
  { id: "V019", severity: "warn", summary: "A lab's steps start at 00 or 01 and skip no number" },
  { id: "V020", severity: "error", summary: "A published tutors.json matches the course data schema (published-course checks)" },
  { id: "V021", severity: "warn", summary: "A topic's or learning object's pages show and link only to files inside its own folder, so it can be copied into another course" }
];
function severityOf(rule) {
  return ruleCatalogue.find((info) => info.id === rule).severity;
}

// packages/jsr/course-rules/src/messages.ts
var kindNames = {
  talk: "Talk",
  paneltalk: "Panel talk",
  note: "Note",
  panelnote: "Panel note",
  lab: "Lab",
  web: "Web link",
  github: "GitHub link",
  unit: "Unit",
  side: "Side unit",
  topic: "Topic",
  quiz: "Quiz"
};
var kindName = (kind) => kindNames[kind] ?? kind;
var quizReasons = {
  "no-text": () => "it has no question text. Start it with question: and the question.",
  "too-few-options": (count) => `it has ${count === 1 ? "one answer" : `${count} answers`} to choose from. A question needs at least two.`,
  "no-answer": () => "it doesn't say which answer is right. Add correct: and the number of the right answer, counting the first as 0.",
  "answer-out-of-range": (count, answer) => `its right answer is number ${answer}, but its answers are numbered 0 to ${count - 1}. Answers are counted from 0, so the first is 0.`,
  "answer-not-true-false": (_count, answer) => `it is a true-or-false question whose right answer is "${answer}". Write correct: true or correct: false.`
};
var quizDraftReasons = {
  "no-questions": "Add a question before saving the quiz.",
  "no-text": "type the question.",
  "too-few-options": "add at least two answers to choose from.",
  "empty-option": "one of the answers is blank. Type it, or remove it.",
  "answer-out-of-range": "pick the right answer.",
  unreadable: `something in this question can't be saved as you typed it. A line starting with "options:" is the usual cause; reword that line.`
};
var messages = {
  V001: () => "This folder has no course.md, so Tutors can't tell it is a course. Add a course.md whose first line is the course title, like # Web Development.",
  V002: (name, suggestion) => `The folder "${name}" won't appear in your course, nor will anything inside it, because its name doesn't start with a kind Tutors knows (topic, unit, talk, note, lab and so on).` + (suggestion ? ` Rename it to ${suggestion}.` : " Rename it so it starts with the kind of content it holds, like talk-, note- or lab-."),
  V018: (name, suggestion) => `The folder "${name}" isn't part of your course, because its name doesn't start with a kind Tutors knows, so students won't see it. That's fine for working files such as code, scripts or slide sources.` + (suggestion ? ` If it holds course material, rename it to ${suggestion}.` : " If it holds course material, rename it so it starts with the kind of content it holds, like talk- or note-."),
  V003: (kind) => `This ${kindName(kind)} has no .md file, so its card has no title. Add one, like ${kind}.md, whose first line is the title.`,
  talkMissingDescriptor: () => "This Talk has no .md file, so it has no title. Add a talk.md whose first line is the talk's title.",
  talkNoSlides: () => "This Talk has no slides. A Talk needs one PDF (or a Marp .marp deck, or a videoid file). Drop the PDF in this folder.",
  talkTwoPdfs: (pdfs) => `This Talk holds ${pdfs.length} PDFs (${pdfs.join(", ")}), but Tutors shows only the first. Keep one, and give each other deck its own talk- folder.`,
  noteMissing: () => "This Note has no .md file, so it is empty. Add one .md file with the note's text.",
  noteTwoFiles: (files) => `This Note holds ${files.length} .md files (${files.join(", ")}), but Tutors shows only the first. Keep one, and give each other its own note- folder.`,
  labNoSteps: () => "This Lab has no steps. Add the steps as numbered files: 00.Setup.md, 01.Step-01.md, 02.Step-02.md and so on.",
  labStepName: (file, suggestion) => `"${file}" is in a Lab but isn't named as a step, so students see it as a step with no title or address of its own.` + (suggestion ? ` Rename it to ${suggestion}.` : " Name each step with two digits, a dot and a title, like 01.Setup.md."),
  labStepOrder: (expected, found2) => `The Lab's steps skip a number: step ${expected} is missing before ${found2}. Students still see every step, in file-name order; number them 00, 01, 02 and so on so the order stays easy to follow.`,
  labFirstStep: (found2) => `The Lab's first step is ${found2}. Students still see every step; start the steps at 00 or 01 so the order stays easy to follow.`,
  linkMissing: (kind, file) => `This ${kindName(kind)} has no ${file} file. Add a file named ${file} whose first line is the ${kind === "web" ? "web address" : "repository address"}.`,
  linkEmpty: (kind, file) => `The ${file} file of this ${kindName(kind)} doesn't start with ${kind === "web" ? "a web address (https://\u2026)" : "a repository (https://github.com/owner/repo or owner/repo)"}. Put the address on its first line and nothing else.`,
  yamlBroken: (file, detail) => `${file} can't be read: ${detail}. Check the indentation (spaces, not tabs) and that every "name: value" line has a space after the colon.`,
  yamlShape: (file, expected) => `${file} is readable but not in the expected shape: ${expected}.`,
  folderName: (name, suggestion) => `The folder "${name}" has capitals, spaces or accents in its name, which break links when the course moves between Windows, a Mac and the web. Rename it to ${suggestion}.`,
  fileName: (name, suggestion) => `The file "${name}" has spaces or accents in its name, which break links when the course moves between Windows, a Mac and the web. Rename it to ${suggestion}.`,
  noTitle: (file) => `${file} has no title, so its card shows a blank heading. Put the title on the first line, like # Week 1.`,
  imageMissing: (src) => `This page shows the image "${src}", but there is no such file next to it, so readers see a broken image. Add the image or fix the name.`,
  reachesOutside: (src) => `This page uses "${src}", which is outside its own folder, so the link breaks when this is copied into another course. Move the file into this folder and link to it there.`,
  imageLarge: (src, megabytes) => `The image "${src}" is ${megabytes} MB, so the page is slow to open on a phone. Shrink it below 2 MB (a screenshot saved as .jpg usually is).`,
  topicUnnumbered: (name) => `The topic "${name}" has no number, so it sits in alphabetical order among its numbered neighbours. Name the topics topic-01, topic-02 and so on.`,
  topicOutOfSequence: (expected, found2) => `The topics here skip from ${expected} to ${found2}, so the reader may show them in an order you don't expect. Number them in sequence with two digits: topic-01, topic-02 and so on.`,
  netlifyMissing: () => "This course has no netlify.toml, so Netlify won't know how to build and publish it. Add the standard one (tutors validate --fix writes it).",
  netlifyPublish: () => `netlify.toml doesn't publish the folder Tutors generates, so the site deploys to a "Page not found". Set publish = "json" under [build] (or "html" for tutors-lite).`,
  quizNoFile: () => "This Quiz has no .md file, so it is empty. Add one .md file whose first line is the quiz's title, with the questions in a quiz block.",
  quizNoBlock: () => "This Quiz has no questions: the reader looks for them in a quiz block (a fence that opens with ```quiz) and finds none. Add the questions in a quiz block.",
  quizEmpty: () => "This Quiz's quiz block holds no questions yet. Add at least one before students see it.",
  quizQuestion: (number, excerpt, problem, optionCount = 0, answer = "") => `Question ${number}${excerpt ? ` ("${excerpt}")` : ""} won't appear in the quiz, because ${quizReasons[problem](optionCount, answer)}`,
  /** Why Studio's quiz designer can't save a quiz yet; `question` is 1-based, null for the quiz as a whole. */
  quizDraft: (question, problem) => (question === null ? "" : `Question ${question}: `) + (quizDraftReasons[problem] ?? quizDraftReasons.unreadable),
  quizSecondBlock: () => "This Quiz has a second quiz block, which the reader ignores and shows as code. Move its questions into the first quiz block.",
  quizTimeLimit: (value) => `The quiz's time limit is "${value}", which isn't a whole number of seconds, so the quiz runs untimed. Write it as a number, like time_limit: 30.`,
  marpNotSlides: (file) => `${file} is a Marp deck, but it doesn't start with marp: true, so Tutors won't show it as slides. Put three lines at the very top: ---, then marp: true, then ---.`,
  marpTwoDecks: (decks) => `This Talk holds ${decks.length} Marp decks (${decks.join(", ")}), but Tutors shows only one of them. Keep one, and give each other deck its own talk- folder.`,
  marpTheme: (file, theme) => `${file} asks for the Marp theme "${theme}", which Tutors doesn't have, so the slides use the default theme. Use default, gaia or uncover.`,
  marpScript: (file, slide) => `Slide ${slide} of ${file} has a script, an on...= handler or a javascript: link. The reader removes these to keep students safe, so that part of the slide won't work.`,
  diagramBroken: (file, line, diagramLine, text2) => `The diagram starting on line ${line} of ${file} won't draw, so students see "Failed to render diagram" instead.` + (diagramLine === void 0 ? " Check it in the Mermaid live editor (mermaid.live)." : ` Mermaid stopped at line ${diagramLine} of the diagram${text2 ? `: ${text2}` : ""}. Check the brackets and arrows there.`),
  diagramUnknown: (file, line, first) => `The diagram starting on line ${line} of ${file} won't draw: its first line, "${first}", isn't a kind of diagram Mermaid knows. Start it with one, like flowchart TD, sequenceDiagram or pie.`,
  rewireMissing: (path9) => `There is nothing called "${path9 === "" ? "the course" : path9}" in the course to change.`,
  rewireMixedKinds: () => "Tutors shows a folder's items grouped by kind (talks, then labs, then notes and so on), so only items of the same kind can be put in a new order.",
  rewireWholeKind: (kind) => `Give every ${kindName(kind)} in the folder, each once, in its new order.`,
  rewireIntoItself: () => "A folder can't be moved into itself or into a folder inside it.",
  rewireCantHold: (kind, target, holders) => `Tutors won't show a ${kindName(kind)} inside a ${kindName(target)}. A ${kindName(kind)} can go ${holders.map((holder) => holder === "course" ? "at the top of the course" : `in a ${kindName(holder)}`).join(" or ")}.`,
  rewireNoTitle: () => "Give the new title at least one word.",
  rewireNoPage: (kind) => `This ${kind} has no page to hold its title yet. Add its page first.`,
  rewireHideTopOnly: (kind) => `Tutors can hide only a whole topic or unit at the top of the course, not a ${kind} inside one. To keep it from students, remove it: it goes to the bin and can be put back.`,
  rewireLinked: (name) => `A page in the course links to "${name}" by name. After this change, update that link so it still works.`,
  rewireShownAfterMove: (name) => `"${name}" was hidden from students. Tutors can hide only a whole topic or unit at the top of the course, so once it is inside another folder it is shown again. To keep it from students, remove it: it goes to the bin and can be put back.`,
  rewireStopped: () => "An earlier change could not be made, so the rest of this change was stopped. The course is as it was, apart from the changes listed above.",
  rewireNotInBin: (name) => `The bin holds nothing called "${name}".`,
  rewireTaken: (path9) => `"${path9}" is already in the course, so the item can't go back under that name. Rename or move the one there first.`,
  empty: (kind) => `This ${kindName(kind)} is empty so far. That's fine while you are building the course; add content before students see it.`
};

// packages/jsr/course-rules/src/tree.ts
init_tutors();
var kindsByLength = [...loTypes].filter((type) => type !== "course").sort((a, b) => b.length - a.length);
function kindOf(folderName) {
  const kind = kindsByLength.find((type) => folderName.startsWith(type));
  if (kind === void 0) return null;
  return kind === "book" ? "lab" : kind;
}
function isSkippedFolder(name) {
  return name.startsWith(".") || name === "json" || name === "html";
}
function extensionOf(name) {
  const dot = name.lastIndexOf(".");
  return dot <= 0 ? "" : name.slice(dot + 1);
}
function isImage(name) {
  return imageTypes.includes(extensionOf(name));
}
var byName = (a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
async function buildCourseTree(fs12, root2 = "") {
  return await buildNode(fs12, root2, "", "course");
}
async function buildNode(fs12, root2, path9, kind) {
  const entries = (await fs12.list(joinPath(root2, path9))).sort(byName);
  const node = { name: path9.slice(path9.lastIndexOf("/") + 1), path: path9, kind, files: [], children: [] };
  for (const entry of entries) {
    const childPath = joinPath(path9, entry.name);
    if (entry.kind === "dir") {
      if (!isSkippedFolder(entry.name)) node.children.push(await buildNode(fs12, root2, childPath, kindOf(entry.name)));
    } else {
      node.files.push({ name: entry.name, path: childPath, size: entry.size });
    }
  }
  return node;
}
var STEP_NAME = /^\d+\..+\.md$/;
var MATERIAL = ["pdf", "marp"];
var KIND_PAGES = loTypes.map((type) => `${type}.md`);
function holdsCourseMaterial(node) {
  const material = node.files.some((file) => MATERIAL.includes(extensionOf(file.name)) || file.name === "videoid" || STEP_NAME.test(file.name) || KIND_PAGES.includes(file.name));
  const page = node.kind !== null && node.files.some((file) => extensionOf(file.name) === "md");
  return material || page || node.children.some(holdsCourseMaterial);
}
function holdsOnlyImages(node) {
  return node.files.every((file) => isImage(file.name)) && node.children.every((child2) => child2.kind === null && holdsOnlyImages(child2));
}

// packages/jsr/course-rules/src/validate.ts
import yaml2 from "js-yaml";

// packages/jsr/course-rules/src/rich.ts
import yaml from "js-yaml";

// packages/jsr/course-rules/src/quiz/content.ts
var OPEN_FENCE = /^\s*(`{3,}|~{3,})\s*quiz\s*$/i;
var CODE_FENCE = /^\s*(?:-\s+)?(`{3,}|~{3,})/;
function closes(line, fence) {
  return new RegExp(`^\\s*${fence[0]}{${fence.length},}\\s*$`).test(line);
}
function extractQuizBlock(contentMd) {
  const prose = [];
  const quiz = [];
  let openedWith = null;
  let nested = null;
  let found2 = false;
  for (const line of contentMd.split("\n")) {
    if (openedWith !== null) {
      if (nested !== null) {
        if (closes(line, nested)) nested = null;
        quiz.push(line);
      } else if (closes(line, openedWith)) {
        openedWith = null;
      } else {
        nested = line.match(CODE_FENCE)?.[1] ?? null;
        quiz.push(line);
      }
      continue;
    }
    const open = found2 ? null : line.match(OPEN_FENCE);
    if (open) {
      openedWith = open[1];
      found2 = true;
    } else {
      prose.push(line);
    }
  }
  return {
    prose: prose.join("\n").trim(),
    quizSource: found2 ? quiz.join("\n") : null
  };
}

// packages/jsr/course-rules/src/quiz/parser.ts
function hasQuestionText(section) {
  return extractBlockField(section, "question") !== null || extractBlockField(section, "text") !== null;
}
function readQuestion(section, index) {
  const text2 = extractBlockField(section, "question") ?? extractBlockField(section, "text");
  if (!text2) return { problem: "no-text" };
  const type = extractField(section, "type") === "true-false" ? "true-false" : "multiple-choice";
  const options2 = type === "true-false" ? ["True", "False"] : extractListField(section, "options");
  if (options2.length < 2) return { problem: "too-few-options", optionCount: options2.length };
  const answer = extractField(section, "correct");
  if (answer === null) return { problem: "no-answer" };
  const correctIndex = resolveCorrectIndex(type, answer);
  if (correctIndex < 0 || correctIndex >= options2.length) {
    return type === "true-false" ? { problem: "answer-not-true-false", answer } : { problem: "answer-out-of-range", optionCount: options2.length, answer };
  }
  return { id: `q${index + 1}`, type, text: text2, options: options2, correctIndex };
}
function resolveCorrectIndex(type, correct) {
  if (type === "true-false") {
    const value = correct.toLowerCase();
    if (value === "true" || value === "0") return 0;
    if (value === "false" || value === "1") return 1;
    return -1;
  }
  return /^\d+$/.test(correct) ? parseInt(correct, 10) : -1;
}
var FENCE = /^\s*(?:-\s+)?(`{3,}|~{3,})/;
var FIELD = /^(title|time_limit|question|text|type|options|correct):(.*)$/i;
var FenceTracker = class {
  fence = null;
  get open() {
    return this.fence !== null;
  }
  /** Returns true when the line is part of a fence, its opening and closing lines included. */
  step(line) {
    const fence = line.match(FENCE)?.[1];
    if (this.fence === null) {
      if (fence) this.fence = fence;
      return fence !== void 0;
    }
    if (fence && fence[0] === this.fence[0] && fence.length >= this.fence.length && line.trim() === fence) this.fence = null;
    return true;
  }
};
function splitSections(source) {
  const sections = [[]];
  const fences = new FenceTracker();
  for (const line of source.split("\n")) {
    if (!fences.step(line) && line === "---") sections.push([]);
    else sections[sections.length - 1].push(line);
  }
  return sections.map((lines) => lines.join("\n"));
}
function fieldsOf(section) {
  const fields = /* @__PURE__ */ new Map();
  const fences = new FenceTracker();
  let current = null;
  for (const line of section.split("\n")) {
    const match = fences.step(line) ? null : line.match(FIELD) ?? line.trimStart().match(/^(options):(.*)$/i);
    if (match) {
      current = { value: match[2].trim(), lines: [] };
      const key = match[1].toLowerCase();
      if (!fields.has(key)) fields.set(key, current);
    } else {
      current?.lines.push(line);
    }
  }
  return fields;
}
function extractField(section, key) {
  const value = fieldsOf(section).get(key)?.value;
  return value ? stripQuotes(value) : null;
}
function extractBlockField(section, key) {
  const field2 = fieldsOf(section).get(key);
  if (!field2) return null;
  return joinBlock(field2.value, field2.lines) || null;
}
function extractListField(section, key) {
  const lines = fieldsOf(section).get(key)?.lines ?? [];
  const items = [];
  const fences = new FenceTracker();
  for (const line of lines) {
    const current = items[items.length - 1];
    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();
    if (current && (fences.open || indent > current.indent || !trimmed && (current.first || current.rest.length))) {
      fences.step(line);
      current.rest.push(line);
    } else if (!trimmed) {
      continue;
    } else if (trimmed.startsWith("- ")) {
      const first = trimmed.slice(2).trim();
      fences.step(first);
      items.push({ first, rest: [], indent });
    } else if (!trimmed.includes(":")) {
      fences.step(trimmed);
      items.push({ first: trimmed, rest: [], indent });
    } else {
      break;
    }
  }
  return items.map((item) => joinBlock(item.first, item.rest));
}
function joinBlock(first, rest) {
  const head = first === "|" || first === ">" ? "" : stripQuotes(first);
  return `${head}
${dedent(rest)}`.trim();
}
function dedent(lines) {
  const indents = lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length);
  const common = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(common)).join("\n").trimEnd();
}
function stripQuotes(value) {
  return value.replace(/^["']|["']$/g, "");
}

// packages/jsr/course-rules/src/quiz/diagnose.ts
function excerptOf(section) {
  const lines = section.split("\n");
  const at = lines.findIndex((line) => /^(question|text):/i.test(line));
  if (at < 0) return "";
  const first = lines[at].replace(/^(question|text):\s*[|>]?/i, "").trim() || (lines[at + 1] ?? "").trim();
  return first.length > 60 ? `${first.slice(0, 57)}...` : first;
}
function diagnoseQuiz(contentMd) {
  const { prose, quizSource } = extractQuizBlock(contentMd.replace(/\r\n?/g, "\n"));
  if (quizSource === null) return [{ kind: "no-block" }];
  const found2 = [];
  const sections = splitSections(quizSource).map((section) => section.trim()).filter(Boolean);
  if (sections.length === 0) found2.push({ kind: "empty-block" });
  const header2 = sections.length > 0 && !hasQuestionText(sections[0]) ? sections[0] : "";
  const questions = header2 ? sections.slice(1) : sections;
  if (header2 && questions.length === 0) found2.push({ kind: "empty-block" });
  questions.forEach((section, index) => {
    const read = readQuestion(section, index);
    if ("problem" in read) found2.push({ kind: "question", number: index + 1, excerpt: excerptOf(section), ...read });
  });
  const limit = extractField(header2, "time_limit");
  if (limit !== null && !(/^\d+$/.test(limit) && Number(limit) > 0)) found2.push({ kind: "time-limit", value: limit });
  if (prose.split("\n").some((line) => OPEN_FENCE.test(line))) found2.push({ kind: "second-block" });
  return found2;
}

// packages/jsr/course-rules/src/templates.ts
var netlifyToml = `# Build & publish this Tutors course straight from Git.
# Connect the repository in Netlify; no other settings needed.
# The build checks the course first: a course with errors fails to deploy,
# and the deploy log says what to fix.

[build]
  command = "npx --yes tutors@5 validate && npx --yes tutors@5 build"
  publish = "json"

# The tutors program needs Node 22 or later.
[build.environment]
  NODE_VERSION = "22"

# The site is read by the tutors.dev reader, which fetches tutors.json
# cross-origin - allow that, and bounce direct visits to the reader.
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    Access-Control-Allow-Origin = "*"
`;

// packages/jsr/course-rules/src/trim.ts
function trimRuns(text2, char, start = true) {
  let from = 0;
  let to = text2.length;
  if (start) while (text2[from] === char) from++;
  while (text2[to - 1] === char) to--;
  return text2.slice(from, to);
}

// packages/jsr/course-rules/src/warnings.ts
var compositeKinds = ["unit", "side", "topic"];
var STEP = /^(\d{2})\.[^.].*\.md$/;
var MEGABYTE = 1024 * 1024;
var IMAGE_LIMIT_BYTES = 2 * MEGABYTE;
function warning(rule, path9, message, extra = {}) {
  return { rule, severity: severityOf(rule), path: path9, message, ...extra };
}
var parentOf = (path9) => path9.includes("/") ? path9.slice(0, path9.lastIndexOf("/")) : "";
function typedNodes(tree) {
  const nodes = [];
  const visit = (node) => {
    nodes.push(node);
    for (const child2 of node.children) if (child2.kind !== null) visit(child2);
  };
  visit(tree);
  return nodes;
}
function slugify(name) {
  const slug = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return trimRuns(slug, "-");
}
function fileSlug(name) {
  const dot = name.lastIndexOf(".");
  const [stem, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
  const clean = (text2) => trimRuns(
    text2.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-{2,}/g, "-"),
    "-"
  );
  return (clean(stem) || "file") + clean(extension);
}
var CLEAN_FOLDER = /^[a-z0-9][a-z0-9._-]*$/;
var CLEAN_FILE = /^[\x21-\x7e]+$/;
var mentionedIn = (pages, name) => [name, encodeURI(name), name.replace(/ /g, "%20")].some((form) => pages.some((page) => page.includes(form)));
async function checkNames(tree, read) {
  const findings = [];
  const pages = [];
  for (const node of typedNodes(tree)) for (const file of node.files) if (extensionOf(file.name) === "md") pages.push(await read(file.path));
  for (const node of typedNodes(tree)) {
    if (node.path !== "" && !CLEAN_FOLDER.test(node.name)) {
      const suggestion = slugify(node.name);
      const fix = kindOf(suggestion) === node.kind && !mentionedIn(pages, node.name) ? { op: "move", from: node.path, to: joinPath(parentOf(node.path), suggestion) } : void 0;
      findings.push(warning("V007", node.path, messages.folderName(node.name, suggestion), fix ? { suggestedName: suggestion, fix } : { suggestedName: suggestion }));
    }
    for (const file of node.files) {
      if (CLEAN_FILE.test(file.name)) continue;
      const suggestion = fileSlug(file.name);
      const extra = isImage(file.name) || mentionedIn(pages, file.name) ? { suggestedName: suggestion } : { suggestedName: suggestion, fix: { op: "move", from: file.path, to: joinPath(node.path, suggestion) } };
      findings.push(warning("V007", file.path, messages.fileName(file.name, suggestion), extra));
    }
  }
  return findings;
}
function descriptorOf(node) {
  const md2 = node.files.filter((file) => extensionOf(file.name) === "md");
  if (node.kind === "course") return md2.find((file) => file.name === "course.md")?.path;
  if (node.kind === "lab") return md2.find((file) => STEP.test(file.name))?.path;
  return md2[0]?.path;
}
function bodyOf(text2) {
  const match = /^﻿?---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(text2);
  return match ? text2.slice(match[0].length).replace(/^(?:[ \t]*\r?\n)+/, "") : text2;
}
function titleOf(text2) {
  const first = bodyOf(text2).split("\n")[0];
  return (first.startsWith("#") ? first.slice(1) : first).trim();
}
async function checkTitles(tree, read) {
  const findings = [];
  for (const node of typedNodes(tree)) {
    const descriptor = descriptorOf(node);
    if (descriptor === void 0) continue;
    if (titleOf(await read(descriptor)) === "") findings.push(warning("V008", descriptor, messages.noTitle(descriptor.slice(descriptor.lastIndexOf("/") + 1))));
  }
  return findings;
}
function imageSources(markdown) {
  const prose = markdown.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
  const sources = [];
  for (const match of prose.matchAll(/!\[[^\]]*\]\(\s*(?:<([^>]+)>|([^)\s]+))(?:\s+["'][^"']*["'])?\s*\)/g)) sources.push(match[1] ?? match[2]);
  for (const match of prose.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) sources.push(match[1]);
  return [...new Set(sources)];
}
function resolveSource(folder, source) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(source)) return null;
  let decoded = source.replace(/[?#].*$/, "");
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
  }
  const parts = folder === "" ? [] : folder.split("/");
  for (const part of decoded.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join("/");
}
function fileIndex(tree) {
  const index = /* @__PURE__ */ new Map();
  const visit = (node) => {
    for (const file of node.files) index.set(file.path, file.size);
    node.children.forEach(visit);
  };
  visit(tree);
  return index;
}
async function checkImages(tree, read) {
  const findings = [];
  const index = fileIndex(tree);
  for (const node of typedNodes(tree)) {
    for (const file of node.files) {
      if (!["md", "marp"].includes(extensionOf(file.name))) continue;
      for (const source of imageSources(await read(file.path))) {
        const target = resolveSource(node.path, source);
        if (target === null) continue;
        if (!index.has(target)) findings.push(warning("V009", file.path, messages.imageMissing(source)));
        else {
          const size = index.get(target);
          if (size !== void 0 && size >= IMAGE_LIMIT_BYTES) findings.push(warning("V009", file.path, messages.imageLarge(source, (size / MEGABYTE).toFixed(1))));
        }
      }
    }
  }
  return findings;
}
function linkSources(markdown) {
  const prose = markdown.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
  const sources = [];
  for (const match of prose.matchAll(/(?<!!)\[[^\]]*\]\(\s*(?:<([^>]+)>|([^)\s]+))(?:\s+["'][^"']*["'])?\s*\)/g)) sources.push(match[1] ?? match[2]);
  for (const match of prose.matchAll(/^ {0,3}\[[^\]]+\]:\s*(?:<([^>]+)>|(\S+))/gm)) sources.push(match[1] ?? match[2]);
  for (const match of prose.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi)) sources.push(match[1]);
  return [...new Set(sources)];
}
var STAYS = /* @__PURE__ */ new Set(["course", "unit", "side"]);
async function checkPortable(tree, read) {
  const findings = [];
  const visit = async (node) => {
    const own = node.kind !== null && !STAYS.has(node.kind) && node !== tree ? node.path : null;
    if (own !== null) {
      for (const file of node.files) {
        if (!["md", "marp"].includes(extensionOf(file.name))) continue;
        const text2 = await read(file.path);
        const reached = /* @__PURE__ */ new Set();
        for (const source of [...imageSources(text2), ...linkSources(text2)]) {
          const target = resolveSource(node.path, source);
          const outside = target === null ? /^(?:\.\.\/)+/.test(source.replace(/^\.\//, "")) : target !== own && !target.startsWith(`${own}/`);
          if (!outside || reached.has(target ?? source)) continue;
          reached.add(target ?? source);
          findings.push(warning("V021", file.path, messages.reachesOutside(source)));
        }
      }
    }
    for (const child2 of node.children) if (child2.kind !== null) await visit(child2);
  };
  await visit(tree);
  return findings;
}
var TOPIC_NUMBER = /^topic[-_]?(\d+)/;
function checkTopicNumbers(tree) {
  const findings = [];
  for (const node of typedNodes(tree)) {
    const topics = node.children.filter((child2) => child2.kind === "topic");
    if (topics.length < 2) continue;
    let previous = null;
    for (const topic of topics) {
      const match = TOPIC_NUMBER.exec(topic.name);
      if (match === null) {
        findings.push(warning("V010", topic.path, messages.topicUnnumbered(topic.name)));
        continue;
      }
      const number = Number(match[1]);
      if (previous !== null && number !== previous.number + 1) findings.push(warning("V010", topic.path, messages.topicOutOfSequence(previous.name, topic.name)));
      previous = { name: topic.name, number };
    }
  }
  return findings;
}
var PUBLISH = /^\s*publish\s*=\s*["']\.?\/?(?:json|html)\/?["']\s*(?:#.*)?$/;
var TABLE = /^\s*\[\s*([^\]]+?)\s*\]/;
function publishesOutput(toml) {
  let table = "";
  for (const line of toml.split(/\r?\n/)) {
    const header2 = TABLE.exec(line);
    if (header2) table = header2[1];
    else if (table === "build" && PUBLISH.test(line)) return true;
  }
  return false;
}
async function checkNetlify(tree, read) {
  const file = tree.files.find((candidate) => candidate.name === "netlify.toml");
  if (file === void 0) return [warning("V011", "netlify.toml", messages.netlifyMissing(), { fix: { op: "write", path: "netlify.toml", content: netlifyToml } })];
  return publishesOutput(await read(file.path)) ? [] : [warning("V011", file.path, messages.netlifyPublish())];
}
function checkEmpty(tree) {
  return typedNodes(tree).filter((node) => compositeKinds.includes(node.kind ?? "") && !node.children.some((child2) => child2.kind !== null)).map((node) => warning("V012", node.path, messages.empty(node.kind)));
}

// packages/jsr/course-rules/src/rich.ts
var found = (rule, path9, message) => ({ rule, severity: severityOf(rule), path: path9, message });
var filesWith = (node, extension) => node.files.filter((file) => extensionOf(file.name) === extension);
async function checkQuizzes(tree, read) {
  const findings = [];
  for (const node of typedNodes(tree).filter((candidate) => candidate.kind === "quiz")) {
    const [page] = filesWith(node, "md");
    if (page === void 0) {
      findings.push(found("V013", node.path, messages.quizNoFile()));
      continue;
    }
    findings.push(...checkQuizText(await read(page.path), page.path));
  }
  return findings;
}
function checkQuizText(text2, path9) {
  const findings = [];
  for (const diagnosis of diagnoseQuiz(text2)) {
    if (diagnosis.kind === "no-block") findings.push(found("V013", path9, messages.quizNoBlock()));
    else if (diagnosis.kind === "empty-block") findings.push(found("V013", path9, messages.quizEmpty()));
    else if (diagnosis.kind === "question") {
      const { number, excerpt, problem, optionCount, answer } = diagnosis;
      findings.push(found("V013", path9, messages.quizQuestion(number, excerpt, problem, optionCount, answer)));
    } else if (diagnosis.kind === "second-block") findings.push(found("V014", path9, messages.quizSecondBlock()));
    else findings.push(found("V014", path9, messages.quizTimeLimit(diagnosis.value)));
  }
  return findings;
}
var FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;
function frontMatterOf(text2) {
  const match = FRONT_MATTER.exec(text2);
  if (match === null) return {};
  try {
    const value = yaml.load(match[1]);
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}
var isTrue = (value) => value != null && String(value).toLowerCase() === "true";
var MARP_THEMES = ["default", "gaia", "uncover"];
var STRIPPED = [/<script\b/i, /<[^>]*\son[a-z]+\s*=/i, /\]\(<?\s*javascript:/i, /<[^>]*=\s*["']?\s*javascript:/i];
var FENCE_OPEN = /^\s*(`{3,}|~{3,})/;
function withoutCode(slide) {
  const kept = [];
  let fence;
  for (const line of slide.split("\n")) {
    const marker = FENCE_OPEN.exec(line)?.[1];
    if (fence === void 0 && marker !== void 0) fence = marker;
    else if (fence !== void 0 && closes2(line, fence)) fence = void 0;
    else if (fence === void 0) kept.push(line);
  }
  return withoutInlineCode(kept.join("\n"));
}
function withoutInlineCode(text2) {
  let out = "";
  let at = 0;
  while (at < text2.length) {
    if (text2[at] !== "`") {
      out += text2[at++];
      continue;
    }
    let after = at;
    while (text2[after] === "`") after++;
    const close = closingRun(text2, after, after - at);
    if (close === -1) out += text2.slice(at, after);
    at = close === -1 ? after : close + (after - at);
  }
  return out;
}
function closingRun(text2, from, length) {
  for (let at = text2.indexOf("`", from); at !== -1; ) {
    let end = at;
    while (text2[end] === "`") end++;
    if (end - at === length) return at;
    at = text2.indexOf("`", end);
  }
  return -1;
}
var closes2 = (line, fence) => {
  const trimmed = line.trim();
  return trimmed.length >= fence.length && trimmed === fence[0].repeat(trimmed.length);
};
async function checkMarp(tree, read) {
  const findings = [];
  for (const node of typedNodes(tree).filter((candidate) => candidate.kind === "talk" || candidate.kind === "paneltalk")) {
    const decks = filesWith(node, "marp");
    if (decks.length === 0) continue;
    if (decks.length > 1) findings.push(found("V016", node.path, messages.marpTwoDecks(decks.map((deck) => deck.name))));
    const pages = filesWith(node, "md");
    const talkMatter = pages.length > 0 ? frontMatterOf(await read(pages[0].path)) : {};
    for (const deck of decks) {
      const text2 = (await read(deck.path)).replace(/\r\n?/g, "\n");
      const matter = { ...frontMatterOf(text2), ...talkMatter };
      if (!isTrue(matter.marp)) findings.push(found("V015", deck.path, messages.marpNotSlides(deck.name)));
      const theme = matter.theme;
      if (theme != null && !MARP_THEMES.includes(String(theme))) findings.push(found("V016", deck.path, messages.marpTheme(deck.name, String(theme))));
      const body = text2.replace(FRONT_MATTER, "");
      body.split(/^---$/m).forEach((slide, index) => {
        const prose = withoutCode(slide);
        if (STRIPPED.some((pattern) => pattern.test(prose))) findings.push(found("V016", deck.path, messages.marpScript(deck.name, index + 1)));
      });
    }
  }
  return findings;
}
function mermaidBlocks(text2) {
  const blocks = [];
  const lines = text2.replace(/\r\n?/g, "\n").split("\n");
  for (let at = 0; at < lines.length; at++) {
    const open = FENCE_OPEN.exec(lines[at]);
    if (open === null) continue;
    const fence = open[1];
    const body = [];
    let end = at + 1;
    while (end < lines.length && !closes2(lines[end], fence)) body.push(lines[end++]);
    if (/^\s*mermaid\s*$/i.test(lines[at].trim().slice(fence.length))) blocks.push({ source: body.join("\n"), line: at + 2 });
    at = end;
  }
  return blocks;
}
async function checkDiagrams(tree, read, diagrams) {
  if (diagrams === void 0) return [];
  const findings = [];
  for (const node of typedNodes(tree)) {
    for (const file of node.files.filter((candidate) => ["md", "marp"].includes(extensionOf(candidate.name)))) {
      for (const block of mermaidBlocks(await read(file.path))) {
        if (block.source.trim() === "") continue;
        const check = await diagrams.mermaid(block.source);
        if (check.draws !== false) continue;
        const lines = block.source.split("\n");
        if (check.unknownType) {
          const first = lines.find((line) => line.trim() !== "").trim();
          findings.push(found("V017", file.path, messages.diagramUnknown(file.name, block.line, first)));
        } else {
          const text2 = check.line === void 0 ? "" : (lines[check.line - 1] ?? "").trim();
          findings.push(found("V017", file.path, messages.diagramBroken(file.name, block.line, check.line, text2)));
        }
      }
    }
  }
  return findings;
}

// packages/jsr/course-rules/src/validate.ts
var compositeKinds2 = ["unit", "side", "topic"];
var STEP2 = /^(\d{2})\.[^.].*\.md$/;
function finding(rule, path9, message, suggestedName, fix) {
  const base = { rule, severity: severityOf(rule), path: path9, message };
  if (suggestedName !== void 0) base.suggestedName = suggestedName;
  if (fix !== void 0) base.fix = fix;
  return base;
}
var severityRank = { error: 0, warn: 1, info: 2 };
function sortFindings(findings) {
  return [...findings].sort(
    (a, b) => severityRank[a.severity] - severityRank[b.severity] || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0) || (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0)
  );
}
async function validate(fs12, root2 = "", options2 = {}) {
  const tree = await buildCourseTree(fs12, root2);
  const read = (path9) => readText(fs12, joinPath(root2, path9));
  return sortFindings([
    ...checkTree(tree),
    ...await checkLinks(tree, read),
    ...await checkYaml(tree, read),
    ...await checkNames(tree, read),
    ...await checkTitles(tree, read),
    ...await checkImages(tree, read),
    ...await checkPortable(tree, read),
    ...checkTopicNumbers(tree),
    ...await checkNetlify(tree, read),
    ...checkEmpty(tree),
    ...await checkQuizzes(tree, read),
    ...await checkMarp(tree, read),
    ...await checkDiagrams(tree, read, options2.diagrams)
  ]);
}
function checkTree(tree) {
  const findings = [];
  if (!tree.files.some((file) => file.name === "course.md")) findings.push(finding("V001", "", messages.V001()));
  walk(tree, findings);
  return findings;
}
function walk(node, findings) {
  const holdsResources = node.kind !== "course" && !compositeKinds2.includes(node.kind ?? "");
  for (const child2 of node.children) {
    if (child2.kind === null) {
      if (holdsResources || holdsOnlyImages(child2)) continue;
      const slug = slugify(child2.name);
      const suggestion = kindOf(slug) !== null ? slug : ["course", "unit", "side"].includes(node.kind ?? "") ? `topic-${slug}` : void 0;
      if (holdsCourseMaterial(child2)) {
        const fix = suggestion === void 0 ? void 0 : { op: "move", from: child2.path, to: joinPath(node.path, suggestion) };
        findings.push(finding("V002", child2.path, messages.V002(child2.name, suggestion), suggestion, fix));
      } else {
        findings.push(finding("V018", child2.path, messages.V018(child2.name, suggestion)));
      }
      continue;
    }
    checkFolder(child2, findings);
    walk(child2, findings);
  }
}
var filesWith2 = (node, ...extensions) => node.files.filter((file) => extensions.includes(extensionOf(file.name))).map((file) => file.name);
function checkFolder(node, findings) {
  const kind = node.kind;
  const md2 = filesWith2(node, "md");
  if (compositeKinds2.includes(kind)) {
    if (md2.length === 0) findings.push(finding("V003", node.path, messages.V003(kind)));
    return;
  }
  if (kind === "talk" || kind === "paneltalk") {
    const pdfs = filesWith2(node, "pdf");
    if (md2.length === 0) findings.push(finding("V004", node.path, messages.talkMissingDescriptor()));
    if (pdfs.length > 1) findings.push(finding("V004", node.path, messages.talkTwoPdfs(pdfs)));
    else if (pdfs.length === 0 && filesWith2(node, "marp").length === 0 && !node.files.some((file) => file.name === "videoid")) {
      findings.push(finding("V004", node.path, messages.talkNoSlides()));
    }
  } else if (kind === "note" || kind === "panelnote") {
    if (md2.length === 0) findings.push(finding("V004", node.path, messages.noteMissing()));
    else if (md2.length > 1) findings.push(finding("V004", node.path, messages.noteTwoFiles(md2)));
  } else if (kind === "lab") {
    checkLab(node, md2, findings);
  }
}
function checkLab(node, md2, findings) {
  if (md2.length === 0) {
    findings.push(finding("V004", node.path, messages.labNoSteps()));
    return;
  }
  const numbers = [];
  const strays = [];
  for (const file of md2) {
    const match = STEP2.exec(file);
    if (match === null) strays.push(file);
    else numbers.push(Number(match[1]));
  }
  const pad2 = (n) => String(n).padStart(2, "0");
  for (const [file, name] of stepNames(strays, numbers)) {
    const path9 = joinPath(node.path, file);
    const fix = name === void 0 ? void 0 : { op: "move", from: path9, to: joinPath(node.path, name) };
    findings.push(finding("V004", path9, messages.labStepName(file, name), name, fix));
  }
  if (numbers.length === 0) return;
  if (numbers[0] > 1) {
    findings.push(finding("V019", node.path, messages.labFirstStep(pad2(numbers[0]))));
    return;
  }
  for (let i = 1; i < numbers.length; i++) {
    if (numbers[i] > numbers[i - 1] + 1) {
      findings.push(finding("V019", node.path, messages.labStepOrder(pad2(numbers[i - 1] + 1), pad2(numbers[i]))));
      return;
    }
  }
}
function stepNames(strays, numbers) {
  const taken = new Set(numbers);
  const named = [];
  const pad2 = (n) => String(n).padStart(2, "0");
  const later = [];
  for (const file of [...strays].sort()) {
    const base = file.slice(0, -".md".length);
    const numbered = /^(\d{1,2})[\s._-]+(.*)$/.exec(base);
    const title2 = (numbered ? numbered[2] : base).replace(/^[\s._-]+|[\s.]+$/g, "");
    if (title2 === "") named.push([file, void 0]);
    else if (numbered && !taken.has(Number(numbered[1]))) {
      taken.add(Number(numbered[1]));
      named.push([file, `${pad2(Number(numbered[1]))}.${title2}.md`]);
    } else later.push([file, title2]);
  }
  let next = Math.max(0, ...taken) + 1;
  for (const [file, title2] of later) {
    named.push([file, next > 99 ? void 0 : `${pad2(next)}.${title2}.md`]);
    next++;
  }
  return named;
}
var linkFiles = {
  web: { file: "weburl", valid: (line) => /^https?:\/\/\S+$/.test(line) || /^\/(?!\/)\S+$/.test(line) },
  github: { file: "githubid", valid: (line) => /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/?$/.test(line) || /^[\w.-]+\/[\w.-]+$/.test(line) }
};
async function checkLinks(node, read) {
  const findings = [];
  for (const child2 of node.children) {
    if (child2.kind === null) continue;
    const link = linkFiles[child2.kind];
    if (link) {
      const file = child2.files.find((candidate) => candidate.name === link.file);
      if (!file) findings.push(finding("V005", child2.path, messages.linkMissing(child2.kind, link.file)));
      else if (!link.valid((await read(file.path)).split(/\r?\n/)[0].trim())) findings.push(finding("V005", file.path, messages.linkEmpty(child2.kind, link.file)));
    }
    findings.push(...await checkLinks(child2, read));
  }
  return findings;
}
var isYamlError = (error) => typeof error === "object" && error !== null && typeof error.reason === "string" && typeof error.mark?.line === "number";
var isMap = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var emptyOrMap = (value) => value === null || value === void 0 || isMap(value);
var isWeek = (week) => {
  if (!isMap(week)) return false;
  if (week.date !== void 0 && week.date !== null) return true;
  const keys = Object.keys(week);
  return keys.length === 1 && isMap(week[keys[0]]);
};
var isText = (item) => typeof item === "string";
var isStudent = (item) => isMap(item) && typeof item.name === "string" && typeof item.id === "string";
var yamlShapes = {
  "properties.yaml": { expected: "a list of name: value lines", ok: emptyOrMap },
  "calendar.yaml": {
    expected: "a title and a list of weeks (weeks:, then one - date: line per week)",
    ok: (value) => isMap(value) && Array.isArray(value.weeks) && value.weeks.every(isWeek)
  },
  "enrollment.yaml": { expected: "lists named educators and whitelist (GitHub logins) or students (each a name and an id), or nothing at all", ok: emptyOrMap },
  "badges.yaml": { expected: "a list of name: value lines", ok: emptyOrMap }
};
function checkMetadata(file, value) {
  if (file === "enrollment.yaml" && isMap(value)) {
    const findings = [];
    const report2 = (field2, detail) => findings.push(finding("V006", file, `${file}: ${field2} ${detail}`));
    if ("enrollment" in value) report2("enrollment", "is nested inside another enrollment block. Start the file with educators:, whitelist:, or students: directly.");
    for (const field2 of ["educators", "whitelist", "students"]) {
      const list = value[field2];
      if (list === void 0) continue;
      if (!Array.isArray(list)) {
        report2(field2, "must be a list. Use [] for an empty list, or remove the field when it is unused.");
        continue;
      }
      list.forEach((entry, index) => {
        if (field2 === "students") {
          if (!isStudent(entry)) report2(`${field2}[${index}]`, "must contain both name and id as text. For example: {name: Alice, id: alice}. Use id for the GitHub login, not github.");
        } else if (!isText(entry)) report2(`${field2}[${index}]`, "must be a GitHub login written as text. Quote a numeric-looking login.");
      });
    }
    return findings;
  }
  const shape = yamlShapes[file];
  return shape && !shape.ok(value) ? [finding("V006", file, messages.yamlShape(file, shape.expected))] : [];
}
async function checkYaml(tree, read) {
  const findings = [];
  for (const file of tree.files) {
    const shape = yamlShapes[file.name];
    if (!shape) continue;
    let value;
    try {
      value = yaml2.load(await read(file.path));
    } catch (error) {
      const detail = isYamlError(error) ? `line ${error.mark.line + 1}, ${error.reason}` : String(error);
      findings.push(finding("V006", file.path, messages.yamlBroken(file.name, detail)));
      continue;
    }
    findings.push(...checkMetadata(file.name, value));
  }
  return findings;
}

// packages/jsr/course-rules/src/fix.ts
var depth = (path9) => path9.split("/").length;
var opPath = (op) => op.op === "move" ? op.from : op.path;
function planFixes(findings) {
  const seen = /* @__PURE__ */ new Set();
  const ops = [];
  for (const finding2 of findings) {
    if (finding2.fix === void 0) continue;
    const key = JSON.stringify(finding2.fix);
    if (seen.has(key)) continue;
    seen.add(key);
    ops.push(finding2.fix);
  }
  return ops.sort((a, b) => depth(opPath(b)) - depth(opPath(a)) || (opPath(a) < opPath(b) ? -1 : opPath(a) > opPath(b) ? 1 : 0));
}
var NOT_ATTEMPTED = "an earlier change was not made";
async function applyFixes(fs12, root2, ops, options2 = {}) {
  const outcome = { applied: [], skipped: [] };
  for (const op of ops) {
    if (options2.stopOnSkip === true && outcome.skipped.length > 0) {
      outcome.skipped.push({ op, reason: NOT_ATTEMPTED });
      continue;
    }
    try {
      if (op.op === "write") {
        if (op.replace !== true && await fs12.exists(joinPath(root2, op.path))) {
          outcome.skipped.push({ op, reason: `${op.path} already exists` });
          continue;
        }
        await fs12.write(joinPath(root2, op.path), new TextEncoder().encode(op.content));
      } else {
        const from = joinPath(root2, op.from);
        const to = joinPath(root2, op.to);
        if (op.from.toLowerCase() === op.to.toLowerCase()) {
          if (await existsExactly(fs12, to)) {
            outcome.skipped.push({ op, reason: `${op.to} already exists` });
            continue;
          }
          const temporary = `${from}.tutors-rename`;
          await fs12.move(from, temporary);
          await fs12.move(temporary, to);
        } else {
          if (await fs12.exists(to)) {
            outcome.skipped.push({ op, reason: `${op.to} already exists` });
            continue;
          }
          await fs12.move(from, to);
        }
      }
      outcome.applied.push(op);
    } catch (error) {
      outcome.skipped.push({ op, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return outcome;
}
async function existsExactly(fs12, path9) {
  const slash = path9.lastIndexOf("/");
  const name = path9.slice(slash + 1);
  return (await fs12.list(slash === -1 ? "" : path9.slice(0, slash))).some((entry) => entry.name === name);
}

// packages/jsr/course-rules/src/rewire.ts
init_tutors();
import yaml3 from "js-yaml";
var BIN_FOLDER = ".tutors-bin";
var refuse = (reason) => ({ ok: false, reason });
var HOLDERS = {
  unit: ["course"],
  side: ["course"],
  topic: ["course", "unit", "side"]
};
var ITEM_HOLDERS = ["course", "unit", "side", "topic"];
var holdersOf = (kind) => HOLDERS[kind] ?? ITEM_HOLDERS;
var prefixes = [...loTypes].sort((a, b) => b.length - a.length);
var prefixOf = (name) => prefixes.find((type) => name.startsWith(type)) ?? "";
function restOf(name) {
  const after = name.slice(prefixOf(name).length).replace(/^-?\d+/, "");
  return after === "" || after.startsWith("-") ? after : `-${after}`;
}
var pad = (n) => String(n).padStart(2, "0");
var numberedName = (name, n) => `${prefixOf(name)}-${pad(n)}${restOf(name)}`;
function nextFreeName(name, taken) {
  const prefix = prefixOf(name);
  let n = 1;
  while (taken.some((other) => new RegExp(`^${prefix}-?0*${n}(?:-|$)`).test(other))) n++;
  return numberedName(name, n);
}
function insideCourse(path9) {
  if (path9.startsWith("/") || path9.startsWith("\\") || /^[A-Za-z]:/.test(path9)) return false;
  return !path9.split(/[/\\]/).includes("..");
}
function find(tree, path9) {
  if (path9 === "") return tree;
  let node = tree;
  for (const part of path9.split("/")) node = node?.children.find((child2) => child2.name === part);
  return node;
}
var parentOf2 = (path9) => path9.includes("/") ? path9.slice(0, path9.lastIndexOf("/")) : "";
async function pagesOf(fs12, tree) {
  const pages = [];
  for (const node of typedNodes(tree)) for (const file of node.files) if (extensionOf(file.name) === "md") pages.push(await readText(fs12, file.path));
  return pages;
}
async function linkNotes(fs12, tree, renamed) {
  const pages = await pagesOf(fs12, tree);
  return renamed.filter((name) => mentionedIn(pages, name)).map((name) => messages.rewireLinked(name));
}
async function ignoreList(fs12) {
  if (!await fs12.exists("properties.yaml")) return { text: "", ids: [] };
  const text2 = await readText(fs12, "properties.yaml");
  let parsed;
  try {
    parsed = yaml3.load(text2);
  } catch {
    return { text: text2, ids: [] };
  }
  const ignore = parsed !== null && typeof parsed === "object" ? parsed.ignore : void 0;
  return { text: text2, ids: Array.isArray(ignore) ? ignore.map(String) : [] };
}
function withIgnore(text2, ids) {
  const lines = text2.replace(/\r\n/g, "\n").split("\n");
  const kept = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^ignore\s*:/.test(lines[i])) {
      while (i + 1 < lines.length && /^(\s+\S|-\s)/.test(lines[i + 1])) i++;
      continue;
    }
    kept.push(lines[i]);
  }
  while (kept.at(-1) === "") kept.pop();
  const block = ids.length === 0 ? [] : ["ignore:", ...ids.map((id) => `  - ${id}`)];
  const all = [...kept, ...block];
  return all.length === 0 ? "" : `${all.join("\n")}
`;
}
async function ignoreWrite(fs12, next) {
  const { text: text2, ids } = await ignoreList(fs12);
  const wanted = next(ids);
  if (wanted.length === ids.length && wanted.every((id, i) => id === ids[i])) return [];
  return [{ op: "write", path: "properties.yaml", content: withIgnore(text2, wanted), replace: true }];
}
var ignoreFollows = (fs12, renames) => ignoreWrite(fs12, (ids) => ids.map((id) => renames.get(id) ?? id));
var ignoreDrops = (fs12, name) => ignoreWrite(fs12, (ids) => ids.filter((id) => id !== name));
function renameAll(parent, renames) {
  const changed = [...renames].filter(([from, to]) => from !== to);
  return [
    ...changed.map(([from, to]) => ({ op: "move", from: joinPath(parent, from), to: joinPath(parent, `${to}.tutors-rewire`) })),
    ...changed.map(([, to]) => ({ op: "move", from: joinPath(parent, `${to}.tutors-rewire`), to: joinPath(parent, to) }))
  ];
}
async function planReorder(fs12, parent, order) {
  const tree = await buildCourseTree(fs12);
  const folder = find(tree, parent);
  if (folder === void 0) return refuse(messages.rewireMissing(parent));
  const named = order.map((name) => folder.children.find((child2) => child2.name === name));
  const missing = order.find((_, i) => named[i] === void 0 || named[i].kind === null);
  if (missing !== void 0) return refuse(messages.rewireMissing(joinPath(parent, missing)));
  const kinds = new Set(named.map((node) => node.kind));
  if (kinds.size !== 1) return refuse(messages.rewireMixedKinds());
  const kind = [...kinds][0];
  const siblings = folder.children.filter((child2) => child2.kind === kind).map((child2) => child2.name);
  if (siblings.length !== order.length || new Set(order).size !== order.length) return refuse(messages.rewireWholeKind(kind));
  const renames = new Map(order.map((name, i) => [name, numberedName(name, i + 1)]));
  const ops = [...renameAll(parent, renames), ...parent === "" ? await ignoreFollows(fs12, renames) : []];
  const renamed = [...renames].filter(([from, to]) => from !== to).map(([from]) => from);
  return { ok: true, ops, notes: await linkNotes(fs12, tree, renamed) };
}
async function planMove(fs12, item, into) {
  const tree = await buildCourseTree(fs12);
  const node = find(tree, item);
  if (node === void 0 || item === "" || node.kind === null) return refuse(messages.rewireMissing(item));
  const target = find(tree, into);
  if (target === void 0 || target.kind === null) return refuse(messages.rewireMissing(into));
  if (into === item || into.startsWith(`${item}/`)) return refuse(messages.rewireIntoItself());
  if (!holdersOf(node.kind).includes(target.kind)) return refuse(messages.rewireCantHold(node.kind, target.kind, holdersOf(node.kind)));
  if (parentOf2(item) === into) return { ok: true, ops: [], notes: [] };
  const name = nextFreeName(
    node.name,
    target.children.map((child2) => child2.name)
  );
  const ops = [{ op: "move", from: item, to: joinPath(into, name) }];
  const notes = await linkNotes(fs12, tree, [node.name]);
  if (parentOf2(item) === "") {
    const drop = await ignoreDrops(fs12, node.name);
    ops.push(...drop);
    if (drop.length > 0) notes.push(messages.rewireShownAfterMove(node.name));
  }
  return { ok: true, ops, notes };
}
async function planRetitle(fs12, item, title2) {
  const clean = title2.replace(/\s+/g, " ").trim();
  if (clean === "") return refuse(messages.rewireNoTitle());
  const tree = await buildCourseTree(fs12);
  const node = find(tree, item);
  if (node === void 0 || node.kind === null) return refuse(messages.rewireMissing(item));
  const page = descriptorOf(node);
  if (page === void 0) return refuse(messages.rewireNoPage(kindName(node.kind)));
  const text2 = await readText(fs12, page);
  const body = bodyOf(text2);
  const head = text2.slice(0, text2.length - body.length);
  const newline = body.indexOf("\n");
  const rest = newline === -1 ? "\n" : body.slice(newline);
  return { ok: true, ops: [{ op: "write", path: page, content: `${head}# ${clean}${rest}`, replace: true }], notes: [] };
}
async function planHide(fs12, item, hidden) {
  const tree = await buildCourseTree(fs12);
  const node = find(tree, item);
  if (node === void 0 || item === "" || node.kind === null) return refuse(messages.rewireMissing(item));
  if (item.includes("/")) return refuse(messages.rewireHideTopOnly(kindName(node.kind)));
  const { text: text2, ids } = await ignoreList(fs12);
  if (ids.includes(item) === hidden) return { ok: true, ops: [], notes: [] };
  const next = hidden ? [...ids, item] : ids.filter((id) => id !== item);
  return { ok: true, ops: [{ op: "write", path: "properties.yaml", content: withIgnore(text2, next), replace: true }], notes: [] };
}
async function planBin(fs12, item) {
  const tree = await buildCourseTree(fs12);
  const node = find(tree, item);
  if (item === "" || !insideCourse(item) || item === BIN_FOLDER || item.startsWith(`${BIN_FOLDER}/`) || node === void 0 && !await fs12.exists(item))
    return refuse(messages.rewireMissing(item));
  const own = item.slice(item.lastIndexOf("/") + 1);
  const taken = await fs12.exists(BIN_FOLDER) ? (await fs12.list(BIN_FOLDER)).map((entry) => entry.name) : [];
  const dot = node === void 0 ? own.lastIndexOf(".") : -1;
  const [stem, extension] = dot > 0 ? [own.slice(0, dot), own.slice(dot)] : [own, ""];
  let name = own;
  for (let n = 2; taken.includes(name); n++) name = `${stem}-${n}${extension}`;
  const ops = [{ op: "move", from: item, to: joinPath(BIN_FOLDER, name) }];
  if (!item.includes("/")) ops.push(...await ignoreDrops(fs12, item));
  return { ok: true, ops, notes: await linkNotes(fs12, tree, [own]) };
}
async function planRestore(fs12, binned, into) {
  const name = binned.startsWith(`${BIN_FOLDER}/`) ? binned.slice(BIN_FOLDER.length + 1) : binned;
  const path9 = joinPath(BIN_FOLDER, name);
  const entry = name === "" || name.includes("/") || !await fs12.exists(BIN_FOLDER) ? void 0 : (await fs12.list(BIN_FOLDER)).find((found2) => found2.name === name);
  if (entry === void 0) return refuse(messages.rewireNotInBin(name));
  const kind = entry.kind === "dir" ? kindOf(name) : null;
  const tree = await buildCourseTree(fs12);
  const target = find(tree, into);
  if (target === void 0 || target.kind === null) return refuse(messages.rewireMissing(into));
  if (kind !== null && !holdersOf(kind).includes(target.kind)) return refuse(messages.rewireCantHold(kind, target.kind, holdersOf(kind)));
  const taken = target.children.map((child2) => child2.name);
  const to = kind === null ? name : nextFreeName(name, taken);
  if (taken.includes(to) || target.files.some((file) => file.name === to)) return refuse(messages.rewireTaken(joinPath(into, to)));
  return { ok: true, ops: [{ op: "move", from: path9, to: joinPath(into, to) }], notes: [] };
}

// packages/jsr/course-rules/src/shape.ts
var extensionOf2 = (path9) => extensionOf(path9).toLowerCase();
var MAX_WEEK = 52;
var kindOrder = ["talk", "note", "lab", "archive", "web"];
var baseName = (path9) => path9.slice(path9.lastIndexOf("/") + 1);
var folderOf = (path9) => path9.includes("/") ? path9.slice(0, path9.lastIndexOf("/")) : "";
var stemOf = (name) => name.lastIndexOf(".") > 0 ? name.slice(0, name.lastIndexOf(".")) : name;
function isLitter(path9) {
  return path9.split("/").some((part) => part.startsWith(".") || part.startsWith("~$") || part === "__MACOSX") || /^(thumbs\.db|desktop\.ini)$/i.test(baseName(path9));
}
var WEEK_WORD = /(?:^|[^a-z])(?:week|wk|w|lecture|lect|lec|l|topic|session|class)[\s._-]*0*(\d{1,2})(?!\d)/i;
var LEADING_NUMBER = /^0*(\d{1,2})(?=[\s._-]|$)/;
var DATE = /(\d{4})-(\d{2})-(\d{2})/;
function weekOf(name) {
  const stem = stemOf(name);
  const match = WEEK_WORD.exec(stem) ?? LEADING_NUMBER.exec(stem);
  if (match === null) return null;
  const week = Number(match[1]);
  return week >= 1 && week <= MAX_WEEK ? week : null;
}
var WEEK_ONLY = /(?:^|[^a-z])(?:week|wk|w)[\s._-]*0*(\d{1,2})(?!\d)/i;
function weekOfPath(path9) {
  const parts = path9.split("/");
  for (let i = parts.length - 1; i >= 0; i--) {
    const match = WEEK_ONLY.exec(stemOf(parts[i]));
    const week = match === null ? null : Number(match[1]);
    if (week !== null && week >= 1 && week <= MAX_WEEK) return week;
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const week = weekOf(parts[i]);
    if (week !== null) return week;
  }
  return null;
}
var dateOfPath = (path9) => DATE.exec(path9)?.[0] ?? null;
function linkOf(file) {
  if (file.text === void 0) return null;
  const extension = extensionOf2(file.path);
  let candidate;
  if (extension === "url") candidate = /^URL=(.+)$/m.exec(file.text)?.[1];
  else if (extension === "webloc") candidate = /<string>([^<]+)<\/string>/.exec(file.text)?.[1];
  else if (extension === "txt") candidate = file.text.split(/\r?\n/)[0];
  candidate = candidate?.trim();
  return candidate !== void 0 && /^https?:\/\/\S+$/.test(candidate) ? candidate : null;
}
var titleOf2 = (name) => stemOf(name).replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
var LAB_STEP = /^(\d{1,2})[\s._-]/;
function labFolders(files) {
  const byFolder = /* @__PURE__ */ new Map();
  for (const file of files) {
    if (extensionOf2(file.path) !== "md") continue;
    const folder = folderOf(file.path);
    byFolder.set(folder, [...byFolder.get(folder) ?? [], file.path]);
  }
  const labs = /* @__PURE__ */ new Map();
  for (const [folder, md2] of byFolder) {
    if (folder !== "" && md2.length >= 2 && md2.every((path9) => LAB_STEP.test(baseName(path9)))) {
      labs.set(
        folder,
        md2.sort((a, b) => Number(LAB_STEP.exec(baseName(a))[1]) - Number(LAB_STEP.exec(baseName(b))[1]) || (a < b ? -1 : 1))
      );
    }
  }
  return labs;
}
function itemFor(file) {
  const name = baseName(file.path);
  switch (extensionOf2(name)) {
    case "pdf":
      return { kind: "talk", title: titleOf2(name), files: [file.path] };
    case "md":
    case "docx":
    case "odt":
      return { kind: "note", title: titleOf2(name), files: [file.path] };
    case "zip":
      return { kind: "archive", title: titleOf2(name), files: [file.path] };
    case "url":
    case "webloc":
    case "txt": {
      const url = linkOf(file);
      return url === null ? null : { kind: "web", title: titleOf2(name), files: [file.path], url };
    }
    default:
      return null;
  }
}
function proposeShape(files) {
  const wanted = files.filter((file) => !isLitter(file.path));
  const labs = labFolders(wanted);
  const inLab = (path9) => [...labs.keys()].some((folder) => path9 === folder || path9.startsWith(`${folder}/`));
  const candidates = [];
  const tray = [];
  for (const [folder, steps] of labs) {
    const extras = wanted.filter((file) => file.path.startsWith(`${folder}/`) && !steps.includes(file.path)).map((file) => file.path).sort();
    candidates.push({ item: { kind: "lab", title: titleOf2(baseName(folder)), files: [...steps, ...extras] }, path: folder });
  }
  for (const file of wanted) {
    if (inLab(file.path)) continue;
    const item = itemFor(file);
    if (item === null) tray.push(file.path);
    else candidates.push({ item, path: file.path });
  }
  const numbered = candidates.some((candidate) => weekOfPath(candidate.path) !== null);
  const dates = numbered ? [] : [...new Set(candidates.map((candidate) => dateOfPath(candidate.path)).filter((date) => date !== null))].sort();
  const weekFor = (path9) => {
    if (numbered) return weekOfPath(path9);
    const date = dateOfPath(path9);
    return date === null ? null : dates.indexOf(date) + 1;
  };
  const weeks = /* @__PURE__ */ new Map();
  for (const { item, path: path9 } of candidates) {
    const week = weekFor(path9);
    if (week === null || week > MAX_WEEK) tray.push(...item.files);
    else weeks.set(week, [...weeks.get(week) ?? [], item]);
  }
  const topics = [...weeks.entries()].sort(([a], [b]) => a - b).map(([week, items]) => ({
    week,
    items: items.sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind) || (a.files[0] < b.files[0] ? -1 : a.files[0] > b.files[0] ? 1 : 0))
  }));
  return { topics, tray: tray.sort() };
}

// packages/jsr/course-rules/src/report.ts
var where = (path9) => path9 === "" ? "(course folder)" : path9;
function textReport(findings) {
  const lines = findings.map((f) => `${f.severity.padEnd(5)} ${f.rule} ${where(f.path)}: ${f.message}`);
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warn").length;
  const verdict = errors + warnings === 0 ? "Everything checks out." : `${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}.${errors > 0 ? " Fix the errors before publishing." : ""}`;
  const fixable = findings.filter((f) => f.fix !== void 0).length;
  const fixes = fixable === 0 ? [] : [`${findings.length === 1 ? "It" : `${fixable} of these`} can be fixed for you: run tutors validate --fix.`];
  return [...lines, verdict, ...fixes].join("\n") + "\n";
}
function jsonReport(findings) {
  return JSON.stringify(findings, null, 2) + "\n";
}
var sarifLevel = { error: "error", warn: "warning", info: "note" };
function sarifReport(findings, version, root2 = "") {
  const prefix = root2 === "" || root2 === "." ? "" : `${trimRuns(root2, "/", false)}/`;
  const log = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "tutors validate",
            informationUri: "https://github.com/tutors-sdk/tutors-mono-repo/tree/main/packages/jsr/course-rules",
            version,
            rules: ruleCatalogue.map((rule) => ({ id: rule.id, shortDescription: { text: rule.summary }, defaultConfiguration: { level: sarifLevel[rule.severity] } }))
          }
        },
        results: findings.map((f) => ({
          ruleId: f.rule,
          level: sarifLevel[f.severity],
          message: { text: f.message },
          locations: [{ physicalLocation: { artifactLocation: { uri: prefix + (f.path === "" ? "course.md" : f.path) } } }]
        }))
      }
    ]
  };
  return JSON.stringify(log, null, 2) + "\n";
}
function report(findings, format, version, root2 = "") {
  if (format === "json") return jsonReport(findings);
  if (format === "sarif") return sarifReport(findings, version, root2);
  return textReport(findings);
}
function exitCodeFor(findings, strict) {
  if (findings.some((f) => f.severity === "error")) return 1;
  if (strict && findings.some((f) => f.severity === "warn")) return 2;
  return 0;
}

// packages/jsr/course-rules/src/version.ts
var rulesVersion = "0.1.0";

// packages/jsr/create/src/course-fs.ts
import * as fs from "node:fs";
import * as path from "node:path";
function diskCourse(root2) {
  const inside = path.resolve(root2);
  const at = (relative) => {
    const full = path.resolve(inside, relative);
    if (full !== inside && !full.startsWith(inside + path.sep)) throw new Error(`${relative} is outside the course folder`);
    return full;
  };
  return {
    list: async (dir) => fs.readdirSync(at(dir), { withFileTypes: true }).map((entry) => {
      if (entry.isDirectory()) return { name: entry.name, kind: "dir" };
      return { name: entry.name, kind: "file", size: fs.statSync(path.join(at(dir), entry.name)).size };
    }),
    read: async (file) => new Uint8Array(fs.readFileSync(at(file))),
    write: async (file, bytes) => {
      fs.mkdirSync(path.dirname(at(file)), { recursive: true });
      fs.writeFileSync(at(file), bytes);
    },
    move: async (from, to) => {
      if (fs.existsSync(at(to))) throw new Error(`${to} already exists`);
      fs.mkdirSync(path.dirname(at(to)), { recursive: true });
      fs.renameSync(at(from), at(to));
    },
    exists: async (file) => fs.existsSync(at(file))
  };
}

// packages/jsr/create/src/validate-cli.ts
var validateUsage = "Usage: tutors validate [folder] [--format text|json|sarif] [--strict] [--fix | --plan]\n";
function parseValidateArgs(args) {
  const options2 = { dir: ".", format: "text", strict: false, fix: false, plan: false };
  let dirSeen = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--strict") options2.strict = true;
    else if (arg === "--fix") options2.fix = true;
    else if (arg === "--plan") options2.plan = true;
    else if (arg === "--format" || arg.startsWith("--format=")) {
      const value = arg === "--format" ? args[++i] : arg.slice("--format=".length);
      if (value !== "text" && value !== "json" && value !== "sarif") return `Unknown format "${value ?? ""}". ${validateUsage}`;
      options2.format = value;
    } else if (arg.startsWith("-")) return `Unknown option "${arg}". ${validateUsage}`;
    else if (dirSeen) return `Give one folder, not two. ${validateUsage}`;
    else {
      options2.dir = arg;
      dirSeen = true;
    }
  }
  if (options2.fix && options2.plan) return `Choose --fix to apply the safe fixes or --plan to see them, not both. ${validateUsage}`;
  return options2;
}
var describeOp = (op) => op.op === "move" ? `rename ${op.from} to ${op.to}` : `write ${op.path}`;
function fixSummary(outcome) {
  const lines = [...outcome.applied.map((op) => `fixed   ${describeOp(op)}`), ...outcome.skipped.map(({ op, reason }) => `skipped ${describeOp(op)}: ${reason}`)];
  return lines.length === 0 ? "Nothing to fix automatically.\n" : lines.join("\n") + "\n";
}
async function runValidate(args, io) {
  const options2 = parseValidateArgs(args);
  if (typeof options2 === "string") {
    io.err(options2);
    return 3;
  }
  let findings;
  try {
    const course = (io.open ?? diskCourse)(options2.dir);
    const check = io.check ?? validate;
    findings = await check(course);
    if (options2.plan) {
      io.out(`${JSON.stringify(planFixes(findings), null, 2)}
`);
      return exitCodeFor(findings, options2.strict);
    }
    if (options2.fix) {
      const outcome = await applyFixes(course, "", planFixes(findings));
      (options2.format === "text" ? io.out : io.err)(fixSummary(outcome));
      findings = await check(course);
    }
  } catch (error) {
    io.err(`Couldn't read the course folder ${options2.dir}: ${error instanceof Error ? error.message : String(error)}
`);
    return 3;
  }
  io.out(report(findings, options2.format, rulesVersion, options2.dir));
  return exitCodeFor(findings, options2.strict);
}

// packages/jsr/create/src/import-cli.ts
import * as fs3 from "node:fs";
import * as os from "node:os";
import * as path3 from "node:path";

// packages/jsr/create/src/archive.ts
import { gunzipSync, inflateRawSync } from "node:zlib";
var ArchiveError = class extends Error {
};
function entryPath(raw) {
  const path9 = raw.replaceAll("\\", "/").replace(/^(\.\/)+/, "");
  if (path9 === "" || path9.endsWith("/")) return null;
  const parts = path9.split("/");
  if (path9.startsWith("/") || /^[a-zA-Z]:/.test(path9) || parts.some((part) => part === ".." || part === "")) {
    throw new ArchiveError(`The archive names a file outside itself: ${raw}`);
  }
  return parts.filter((part) => part !== ".").join("/");
}
var text = (bytes) => new TextDecoder().decode(bytes);
var keep = (files, raw, bytes) => {
  const path9 = entryPath(raw);
  if (path9 !== null) files.set(path9, bytes);
};
function unzip(data) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = -1;
  for (let at2 = data.byteLength - 22; at2 >= Math.max(0, data.byteLength - 22 - 65535); at2--) {
    if (view.getUint32(at2, true) === 101010256) {
      end = at2;
      break;
    }
  }
  if (end < 0) throw new ArchiveError("This isn't a zip file.");
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  if (at === 4294967295) throw new ArchiveError("This zip is too large for tutors to read (Zip64).");
  const files = /* @__PURE__ */ new Map();
  for (let i = 0; i < count; i++) {
    if (view.getUint32(at, true) !== 33639248) throw new ArchiveError("This zip's directory is damaged.");
    const flags = view.getUint16(at + 8, true);
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local2 = view.getUint32(at + 42, true);
    const name = text(data.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + extraLength + commentLength;
    if (flags & 1) throw new ArchiveError(`${name} is encrypted.`);
    if (view.getUint32(local2, true) !== 67324752) throw new ArchiveError(`${name} is damaged.`);
    const start = local2 + 30 + view.getUint16(local2 + 26, true) + view.getUint16(local2 + 28, true);
    const body = data.subarray(start, start + size);
    if (method === 0) keep(files, name, body);
    else if (method === 8) keep(files, name, new Uint8Array(inflateRawSync(body)));
    else throw new ArchiveError(`${name} is compressed in a way tutors can't read (method ${method}).`);
  }
  return files;
}
var field = (block, from, length) => text(block.subarray(from, from + length)).replace(/\0.*$/s, "");
function untar(input) {
  const data = input[0] === 31 && input[1] === 139 ? new Uint8Array(gunzipSync(input)) : input;
  const files = /* @__PURE__ */ new Map();
  let longName = null;
  for (let at = 0; at + 512 <= data.byteLength; ) {
    const header2 = data.subarray(at, at + 512);
    if (header2.every((byte) => byte === 0)) break;
    const size = parseInt(field(header2, 124, 12).trim() || "0", 8);
    if (Number.isNaN(size)) throw new ArchiveError("This tar file is damaged.");
    const type = String.fromCharCode(header2[156]);
    const body = data.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
    if (type === "L") longName = field(body, 0, body.byteLength);
    else if (type === "x") longName = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(text(body))?.[1] ?? longName;
    else {
      const prefix = field(header2, 345, 155);
      const name = longName ?? (prefix ? `${prefix}/${field(header2, 0, 100)}` : field(header2, 0, 100));
      longName = null;
      if (type === "0" || type === "\0") keep(files, name, body);
    }
  }
  return files;
}
var ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
var decode = (value) => value.replace(
  /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
  (whole, body) => body[0] !== "#" ? ENTITIES[body.toLowerCase()] ?? whole : String.fromCodePoint(body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : Number(body.slice(1)))
);
var local = (name) => name.replace(/^.*:/, "").toLowerCase();
var TOKEN = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(\/?)([^\s/>]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/gi;
var ATTRIBUTE = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
function parseXml(xml) {
  const root2 = { name: "", attributes: {}, children: [], text: "" };
  const open = [root2];
  for (const [, cdata, closing, tag, attributes, selfClosing, chars] of xml.matchAll(TOKEN)) {
    const parent = open[open.length - 1];
    if (cdata !== void 0) parent.text += cdata;
    else if (chars !== void 0) parent.text += decode(chars);
    else if (tag === void 0) continue;
    else if (closing) {
      if (open.length > 1) open.pop();
    } else {
      const node = { name: local(tag), attributes: {}, children: [], text: "" };
      for (const [, name, double, single] of (attributes ?? "").matchAll(ATTRIBUTE)) node.attributes[local(name)] = decode(double ?? single);
      parent.children.push(node);
      if (!selfClosing) open.push(node);
    }
  }
  return root2;
}
var child = (node, name) => node?.children.find((each) => each.name === name);
var children = (node, name) => node?.children.filter((each) => each.name === name) ?? [];
var textOf = (node, name) => child(node, name)?.text.trim() ?? "";
var descendants = (node, name) => node.children.flatMap((each) => [...each.name === name ? [each] : [], ...descendants(each, name)]);

// packages/jsr/create/src/course-archive.ts
function archiveKind(name) {
  const match = /\.(mbz|imscc)$/i.exec(name);
  return match === null ? null : match[1].toLowerCase();
}
var encoder = new TextEncoder();
var decoder = new TextDecoder();
function safeName(name) {
  return [...name].map((char) => char.charCodeAt(0) < 32 ? " " : char).join("").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "").slice(0, 60).trim();
}
var weekFolder = (week, title2) => `Week ${String(week).padStart(2, "0")}${safeName(title2) ? ` ${safeName(title2)}` : ""}`;
function layOut(sections, general) {
  const files = /* @__PURE__ */ new Map();
  sections.forEach((section, index) => {
    const week = general ? index : index + 1;
    const folder = week === 0 ? "" : `${weekFolder(week, section.title)}/`;
    const place = (name, bytes) => {
      const dot = name.lastIndexOf(".");
      const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
      let path9 = `${folder}${name}`;
      for (let n = 2; files.has(path9); n++) path9 = `${folder}${stem} (${n})${ext}`;
      files.set(path9, bytes);
    };
    for (const thing of section.things) {
      const name = thing.name.split("/").map(safeName).filter(Boolean).join("/") || "file";
      if (thing.kind === "file") place(name, thing.bytes);
      else if (thing.kind === "link") place(`${name}.url`, encoder.encode(`[InternetShortcut]
URL=${thing.url}
`));
      else place(`${name}.md`, encoder.encode(`# ${thing.name.trim()}

${thing.html.trim()}
`));
    }
  });
  return files;
}
var need = (files, path9) => {
  const bytes = files.get(path9);
  if (!bytes) throw new ArchiveError(`This isn't a course export: it has no ${path9}.`);
  return parseXml(decoder.decode(bytes));
};
var xmlAt = (files, path9) => {
  const bytes = files.get(path9);
  return bytes ? parseXml(decoder.decode(bytes)) : void 0;
};
function moodleSections(files) {
  const contents = child(child(child(need(files, "moodle_backup.xml"), "moodle_backup"), "information"), "contents");
  const stored = /* @__PURE__ */ new Map();
  for (const file of children(child(xmlAt(files, "files.xml"), "files"), "file")) {
    const hash = textOf(file, "contenthash");
    const bytes = files.get(`files/${hash.slice(0, 2)}/${hash}`);
    const name = textOf(file, "filename");
    if (bytes && name !== "" && name !== ".") stored.set(file.attributes.id ?? "", { name, path: textOf(file, "filepath"), bytes });
  }
  const sections = children(child(contents, "sections"), "section").map((section) => ({
    id: textOf(section, "sectionid"),
    title: textOf(section, "title"),
    things: []
  }));
  for (const activity of children(child(contents, "activities"), "activity")) {
    const section = sections.find((each) => each.id === textOf(activity, "sectionid"));
    const kind = textOf(activity, "modulename");
    const dir = textOf(activity, "directory");
    const title2 = textOf(activity, "title");
    if (!section) continue;
    if (kind === "resource" || kind === "folder") {
      const ids = descendants(xmlAt(files, `${dir}/inforef.xml`) ?? parseXml(""), "file").map((ref) => textOf(ref, "id"));
      for (const id of ids) {
        const file = stored.get(id);
        if (!file) continue;
        const inner = kind === "folder" ? `${safeName(title2)}/${file.path.replace(/^\/+|\/+$/g, "")}` : "";
        section.things.push({ kind: "file", name: [inner, file.name].filter(Boolean).join("/").replace(/\/+/g, "/"), bytes: file.bytes });
      }
    } else if (kind === "url") {
      const url = textOf(child(child(xmlAt(files, `${dir}/url.xml`), "activity"), "url"), "externalurl");
      if (url) section.things.push({ kind: "link", name: title2, url });
    } else if (kind === "page") {
      const html = textOf(child(child(xmlAt(files, `${dir}/page.xml`), "activity"), "page"), "content");
      section.things.push({ kind: "page", name: title2, html });
    }
  }
  return sections;
}
function cartridgeSections(files) {
  const manifest = child(need(files, "imsmanifest.xml"), "manifest");
  const resources = new Map(children(child(manifest, "resources"), "resource").map((resource) => [resource.attributes.identifier ?? "", resource]));
  const organization = child(child(manifest, "organizations"), "organization");
  let modules = children(organization, "item");
  if (modules.length === 1 && !modules[0].attributes.identifierref) modules = children(modules[0], "item");
  const thingsOf = (item) => {
    const resource = resources.get(item.attributes.identifierref ?? "");
    const title2 = textOf(item, "title");
    const own = [];
    if (resource) {
      const type = resource.attributes.type ?? "";
      const paths = [resource.attributes.href, ...children(resource, "file").map((file) => file.attributes.href)].filter((path9) => Boolean(path9));
      if (type.startsWith("imswl")) {
        const link = descendants(xmlAt(files, paths[0] ?? "") ?? parseXml(""), "url")[0]?.attributes.href;
        if (link) own.push({ kind: "link", name: title2, url: link });
      } else if (type === "webcontent") {
        for (const path9 of new Set(paths)) {
          const bytes = files.get(path9);
          if (!bytes) continue;
          const name = path9.slice(path9.lastIndexOf("/") + 1);
          own.push(/\.html?$/i.test(name) ? { kind: "page", name: title2 || name, html: decoder.decode(bytes) } : { kind: "file", name, bytes });
        }
      }
    }
    return [...own, ...children(item, "item").flatMap(thingsOf)];
  };
  return modules.map((module) => ({ title: textOf(module, "title"), things: children(module, "item").flatMap(thingsOf) }));
}
function unpackCourseArchive(kind, bytes) {
  if (kind === "mbz") {
    const sections = moodleSections(bytes[0] === 80 && bytes[1] === 75 ? unzip(bytes) : untar(bytes));
    return layOut(sections, true);
  }
  return layOut(cartridgeSections(unzip(bytes)), false);
}

// packages/jsr/create/src/types.ts
var LAB_STEP_COUNT = 5;
var defaultSpec = {
  courseName: "My New Course",
  lecturerName: "",
  courseId: "my-new-course",
  unitCount: 2,
  includeSide: true,
  topicsPerUnit: 3,
  includeNotes: true,
  includeLabs: true,
  includeCalendar: false,
  includeEnrollment: false,
  includeGitignore: true,
  includeReadme: false,
  readmeDescription: ""
};
function slugify2(name) {
  return name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
function padNumber(n, width = 2) {
  return String(n).padStart(width, "0");
}

// packages/jsr/create/src/templates.ts
var yamlText = (text2) => /^[A-Za-z0-9][A-Za-z0-9 ._()/-]*$/.test(text2) && !text2.endsWith(" ") ? text2 : JSON.stringify(text2);
function courseMd(spec) {
  return `# ${spec.courseName}

${spec.lecturerName ? `By ${spec.lecturerName}. ` : ""}A short summary of your course goes here (this line appears on course cards).

Welcome to ${spec.courseName}! Describe what students will learn,
any prerequisites, and how the course is structured.
`;
}
function propertiesYaml(spec) {
  const creditsLine = spec.lecturerName ? `credits: ${spec.lecturerName}` : `# credits: Your Name`;
  return `# Course properties. Full reference:
#   https://tutors.dev/note/tutors-reference-manual/unit-1-getting-started/note-d-properties

# Course card / title-bar icon (any Iconify name + hex colour).
icon:
  type: "fluent-color:book-open-lightbulb-24"
  color: "ffffff"

# Course author(s) - shown as the subtitle on the course home page.
${creditsLine}

# --- Everything below is optional: uncomment a line to enable it -----------

# A custom footer line shown on every page.
# footer: \xA9 2026 My Institution

# A parent course, shown as a home icon in the breadcrumbs.
# parent: course/my-programme.netlify.app

# Add an "Edit this page" button linking back to the source repo.
# github: https://github.com/my-org/my-course/blob/main

# Force GitHub sign-in before the course can be viewed.
# auth: 1

# Private course: hidden from the Gallery/Catalogue and the login menus
# (pair with enrollment.yaml to restrict exactly who can view it).
# private: 1

# Portfolio mode: show units and links only - no topics or table of contents.
# portfolio: true

# Hide every video in the course without removing the ids.
# hideVideos: true

# Auto-number lab steps (01, 02, ...) from their file order.
# labStepsAutoNumber: true

# LLM resources page: 0 = off, 1 = generated but link hidden, 2 = link shown.
# llm: 2

# Talk PDF reader: adobe (default) or mozilla.
# defaultPdfReader: mozilla

# PDF orientation for the Adobe reader: landscape (default) or portrait.
# pdfOrientation: portrait

# Enable the shared whiteboard.
# whiteboard: 1

# Hide selected topic folders from students...
# ignore:
#   - topic-01
# ...and set a PIN the instructor can enter anywhere to reveal them again.
# ignorepin: 4019

# --- Companion links (shown in the course toolbar) ------------------------
# slack: https://my-workspace.slack.com/
# moodle: https://moodle.my-institution.edu/course/view.php?id=1
# youtube: https://youtube.com/@my-channel
# zoom: https://zoom.us/j/00000000000
# teams: https://teams.microsoft.com/l/meetup-join/...
# podcast: https://my-podcast.example.com/

# Custom companions (any service, each with its own icon):
# companions:
#   piazza:
#     link: https://piazza.com/my-course
#     title: Course Piazza
#     icon:
#       type: academicons:piazza
#       color: info
`;
}
function netlifyToml2() {
  return `# Build & publish this Tutors course straight from Git.
# Connect the repository in Netlify; no other settings needed.
# The build checks the course first: a course with errors fails to deploy,
# and the deploy log says what to fix.

[build]
  command = "npx --yes tutors@5 validate && npx --yes tutors@5 build"
  publish = "json"

# The tutors program needs Node 22 or later.
[build.environment]
  NODE_VERSION = "22"

# The site is read by the tutors.dev reader, which fetches tutors.json
# cross-origin - allow that, and bounce direct visits to the reader.
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    Access-Control-Allow-Origin = "*"
`;
}
function gitignoreFile() {
  return `# Generated Tutors site - rebuilt on every publish, never commit it.
/json/
/html/
_site/

# Netlify CLI state
.netlify/

# Open/temporary Office documents (PowerPoint, Word, Excel)
~*
*.tmp
*.bak

# macOS
.DS_Store
._*
.Spotlight-V100
.Trashes

# Windows
Thumbs.db
ehthumbs.db
Desktop.ini

# Linux
*~
.directory

# Editors
.idea/
.vscode/
*.swp
*.swo

# Node tooling (lab code, build scripts)
node_modules/
dist/
build/
coverage/
*.log
.pnpm-store/

# Local environment and secrets
.env
.env.*
!.env.example
`;
}
function readmeMd(spec) {
  const description = spec.readmeDescription.trim() || "A short description of this course goes here.";
  const byline = spec.lecturerName ? `
_${spec.lecturerName}_
` : "";
  return `# ${spec.courseName}
${byline}
${description}

## About this repository

This is a [Tutors](https://tutors.dev) course. The Markdown, images and slide
decks here are the source; the course website is generated from them, so edit
the source and republish rather than editing the published site.

## Publishing

The repository is set up for Netlify and \`netlify.toml\` holds the build
command, so connecting it to a Netlify site is all that is needed - every push
to the default branch checks the course with \`tutors validate\` and rebuilds it.
A course with errors fails to deploy, and the deploy log says what to fix.

To build it locally instead, install [Node](https://nodejs.org) 22 or later and run:

\`\`\`bash
npx tutors build
\`\`\`

That writes the site into \`./json\`, which is ignored by Git.

## Reference

- [Tutors Reference Manual](https://tutors.dev/course/tutors-reference-manual)
- [Course properties](https://tutors.dev/note/tutors-reference-manual/unit-1-getting-started/note-d-properties)
`;
}
function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function calendarYaml(spec) {
  const start = /* @__PURE__ */ new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + (8 - start.getDay()) % 7);
  const mondayFor = (slot2) => {
    const d = new Date(start);
    d.setDate(start.getDate() + slot2 * 7);
    return d;
  };
  const lines = [
    `# Course calendar. For the full format (weeks, breaks and assessments), see:`,
    `#   https://tutors.dev/note/tutors-reference-manual/unit-1-getting-started/note-d-properties#calendar`,
    ``,
    `title: ${yamlText(`${spec.courseName} Calendar`)}`,
    `year: ${start.getFullYear()}`,
    `weeks:`
  ];
  let slot = 0;
  for (let week = 1; week <= 12; week++) {
    const date = mondayFor(slot);
    lines.push(`  - date: ${isoDate(date)}`);
    lines.push(`    week: ${week}`);
    lines.push(`    topic: Week ${week}`);
    if (week === 6 || week === 12) {
      const due = mondayFor(slot);
      due.setDate(due.getDate() + 4);
      lines.push(`    assessment:`);
      lines.push(`      name: Assignment ${week === 6 ? 1 : 2}`);
      lines.push(`      due: ${isoDate(due)}`);
      lines.push(`      percentage: 50`);
      lines.push(`      submission: GitHub`);
    }
    slot++;
    if (week === 6) {
      const breakDate = mondayFor(slot);
      lines.push(`  - date: ${isoDate(breakDate)}`);
      lines.push(`    topic: Reading Week`);
      slot++;
    }
  }
  return lines.join("\n") + "\n";
}
function enrollmentYaml(spec) {
  return `# Enrollment makes this a private course, visible only to the people listed
# below. It is disabled while every line is commented out.
#
# All IDs below are GitHub IDs - the username in your GitHub profile URL
# (github.com/octocat -> octocat). Students sign in to Tutors with GitHub and
# access is granted by matching their GitHub ID against this list.
#
# These rules only take effect when 'auth: 1' is set in properties.yaml -
# without it, sign-in is not required and this list is ignored.
#
# To enable it, remove the leading '#' from the lines you need and replace the
# dummy values with real ones:
#
#   educators  - GitHub IDs of staff who can always access the course
#   whitelist  - GitHub IDs of the students allowed to view the course
#   students   - maps each GitHub ID to a display name (used by Tutors Time analytics)
#
# For more on role-based access control, see:
#   https://tutors.dev/note/tutors-reference-manual/unit-3-advanced/note-e-rbac

# educators:
#   - lecturer-github-id

# whitelist:
#   - ada-github-id
#   - alan-github-id

# students:
#   - name: Ada Lovelace
#     id: ada-github-id
#   - name: Alan Turing
#     id: alan-github-id
`;
}
var topicIcons = [
  "fluent-color:book-24",
  "fluent-color:lightbulb-24",
  "fluent-color:code-24",
  "fluent-color:trophy-24",
  "fluent-color:clipboard-24",
  "fluent-color:board-24"
];
function topicMd(topicNumber, topicName, icon) {
  return `---
icon:
  type: ${icon}
---

# ${topicName}

Summary of this topic (this line appears on the topic card).

This topic introduces the key concepts for week ${topicNumber} of the course.
`;
}
function unitMd(unitNumber) {
  return `Unit ${unitNumber}

Summary of this unit (this line appears with the unit heading).
`;
}
function sideMd() {
  return `Reference

Summary of this side unit (this line appears with the unit heading).
`;
}
function labSetupMd(labName) {
  return `---
icon:
  type: fluent-color:wrench-screwdriver-24
---

# ${labName}

## Prerequisites

- List any tools or accounts needed

## Getting Started

Describe the initial setup steps here.
`;
}
function labStepMd(stepNumber, totalSteps) {
  return `# Step ${stepNumber}

Write your lab instructions for step ${stepNumber} of ${totalSteps} here.
`;
}
function talkMd(topicNumber) {
  return `---
icon:
  type: fluent-color:slide-text-sparkle-24
---

# Talk ${topicNumber}

Summary of this talk (appears on the talk card).

This talk covers the key concepts introduced in topic ${topicNumber}.
`;
}
function talkMarp(topicNumber) {
  return `---
marp: true
theme: default
paginate: true
---

# Talk ${topicNumber}

### Presentation Title

---

## What We'll Cover

- The goals for this topic
- Key concepts and vocabulary
- How the ideas fit together
- Where to go next

---

## Key Concept

> Replace this with the central idea of your talk.

- Explain the concept in plain language
- Give a concrete example
- Connect it to what students already know

---

## Summary

- Recap the main points
- Point students to the accompanying note and lab
- Preview what comes next
`;
}
function noteMd(topicNumber) {
  return `---
icon:
  type: fluent-color:notebook-24
---

# Note ${topicNumber}

Summary of this note (appears on the note card).

Add your reference material or supplementary notes here.
`;
}
function nextSteps(spec) {
  return [
    `Unzip the course archive`,
    `Drag and drop the unzipped course folder to https://app.netlify.com/drop`,
    `Explore your site - the defaut course will look like this https://tutors.dev/course/tutors-template-a`,
    `Edit course.md - update your course description`,
    `Edit each topic-*/topic-*.md - rename and describe your topics/note/labs`,
    `Drag and drop the course folder to Netlify to republish`,
    "Explore the docs: https://tutors.dev/course/tutors-reference-manual"
  ];
}
function nextStepsMessage(spec) {
  const steps = nextSteps(spec).map((step, i) => `  ${i + 1}. ${step}`).join("\n");
  return `
Course created in ./${spec.courseId}/

Next steps:
${steps}
`;
}

// packages/jsr/create/src/patterns.ts
var handbook = { kind: "note", title: "Module handbook" };
var patterns = [
  {
    id: "lecture-lab",
    name: "Lecture and lab",
    description: "Each week has slides and a six-step lab.",
    pickedWhen: "Most modules: a lecture, then a practical.",
    week: [
      { kind: "talk", title: "Week {n} lecture" },
      { kind: "lab", title: "Week {n} lab" }
    ],
    side: [handbook, { kind: "talk", title: "Introduction" }]
  },
  {
    id: "lecture-only",
    name: "Lecture only",
    description: "Each week has slides and a note for the readings.",
    pickedWhen: "Theory and seminar modules.",
    week: [
      { kind: "talk", title: "Week {n} lecture" },
      { kind: "note", title: "Week {n} readings" }
    ],
    side: [handbook]
  },
  {
    id: "project-based",
    name: "Project-based",
    description: "Each week has a brief and a lab for the milestone.",
    pickedWhen: "Capstones and studio modules.",
    week: [
      { kind: "note", title: "Week {n} brief" },
      { kind: "lab", title: "Week {n} milestone" }
    ],
    side: [
      { kind: "note", title: "Project specification" },
      { kind: "archive", title: "Starter code" }
    ]
  },
  {
    id: "flipped",
    name: "Flipped",
    description: "Each week has pre-reading, slides and an in-class lab.",
    pickedWhen: "Watch or read before class, practise in class.",
    week: [
      { kind: "note", title: "Week {n} pre-reading" },
      { kind: "talk", title: "Week {n} lecture" },
      { kind: "lab", title: "Week {n} in class" }
    ],
    side: [handbook]
  }
];
function patternById(id) {
  return patterns.find((pattern) => pattern.id === id);
}
var WEEKS_PER_UNIT = 4;

// packages/jsr/create/src/pattern-course.ts
var MS_PER_DAY = 864e5;
function parseDate(text2) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text2);
  if (!match) throw new Error(`"${text2}" is not a date like 2027-01-25`);
  const time = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (new Date(time).toISOString().slice(0, 10) !== text2) throw new Error(`"${text2}" is not a real date`);
  return time;
}
var iso = (time) => new Date(time).toISOString().slice(0, 10);
function teachingWeeks(choice) {
  const start = parseDate(choice.start);
  const weeks = [];
  let readingWeekDate = null;
  let slot = 0;
  for (let week = 1; week <= choice.weeks; week++) {
    weeks.push({ week, date: iso(start + slot * 7 * MS_PER_DAY) });
    slot++;
    if (choice.readingWeek === week) {
      readingWeekDate = iso(start + slot * 7 * MS_PER_DAY);
      slot++;
    }
  }
  return { weeks, readingWeekDate };
}
var title = (item, week) => item.title.replace("{n}", String(week));
var md = (heading, summary, icon, body = "") => `---
icon:
  type: ${icon}
---

# ${heading}

${summary}
${body ? `
${body}
` : ""}`;
function itemFiles(dir, item, week) {
  const heading = title(item, week);
  switch (item.kind) {
    case "talk":
      return [
        { relativePath: `${dir}/talk.md`, content: md(heading, "Summary of this talk (appears on the talk card).", "fluent-color:slide-text-sparkle-24") },
        { relativePath: `${dir}/talk.marp`, content: talkMarp(week) }
      ];
    case "note":
      return [{ relativePath: `${dir}/note.md`, content: md(heading, "Summary of this note (appears on the note card).", "fluent-color:notebook-24", "Write the note here.") }];
    case "lab": {
      const files = [{ relativePath: `${dir}/00.Setup.md`, content: labSetupMd(heading) }];
      for (let s = 1; s <= LAB_STEP_COUNT; s++) files.push({ relativePath: `${dir}/${padNumber(s)}.Step-${padNumber(s)}.md`, content: labStepMd(s, LAB_STEP_COUNT) });
      return files;
    }
    case "archive":
      return [
        {
          relativePath: `${dir}/archive.md`,
          content: md(
            heading,
            "Download the starter code for the project.",
            "fluent-color:folder-24",
            "Put the starter code's .zip in this folder; students download it from this card."
          )
        }
      ];
  }
}
function itemDirs(items, parent) {
  const counts = {};
  return items.map((item) => {
    counts[item.kind] = (counts[item.kind] ?? 0) + 1;
    return `${parent}/${item.kind}-${padNumber(counts[item.kind])}`;
  });
}
function patternCalendarYaml(spec, choice) {
  const { weeks, readingWeekDate } = teachingWeeks(choice);
  const lines = [`title: ${yamlText(`${spec.courseName} Calendar`)}`, `year: ${weeks[0].date.slice(0, 4)}`, `weeks:`];
  for (const { week, date } of weeks) {
    lines.push(`  - date: ${date}`, `    week: ${week}`, `    topic: Week ${week}`);
    if (week === choice.readingWeek && readingWeekDate) lines.push(`  - date: ${readingWeekDate}`, `    topic: Reading Week`);
  }
  return lines.join("\n") + "\n";
}
var longDate = (date) => (/* @__PURE__ */ new Date(`${date}T00:00:00Z`)).toLocaleDateString("en-IE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
function patternFiles(spec, choice) {
  const pattern = patternById(choice.id);
  if (!pattern) throw new Error(`Unknown pattern "${choice.id}"`);
  const weekItems = choice.week ?? pattern.week;
  const files = [];
  files.push({ relativePath: "calendar.yaml", content: patternCalendarYaml(spec, choice) });
  files.push({ relativePath: "side/side.md", content: "Module\n\nThe handbook and everything that spans the whole module.\n" });
  itemDirs(pattern.side, "side").forEach((dir, i) => files.push(...itemFiles(dir, pattern.side[i], 1)));
  const { weeks } = teachingWeeks(choice);
  for (let first = 0; first < weeks.length; first += WEEKS_PER_UNIT) {
    const group = weeks.slice(first, first + WEEKS_PER_UNIT);
    const unitDir = `unit-${first / WEEKS_PER_UNIT + 1}`;
    const span = group.length === 1 ? `Week ${group[0].week}` : `Weeks ${group[0].week}\u2013${group[group.length - 1].week}`;
    files.push({ relativePath: `${unitDir}/unit.md`, content: `${span}

${pattern.name}, ${span.toLowerCase()}.
` });
    for (const { week, date } of group) {
      const topicDir = `${unitDir}/topic-${padNumber(week)}`;
      files.push({
        relativePath: `${topicDir}/topic.md`,
        content: md(`Week ${week}`, `Week of ${longDate(date)}.`, topicIcons[(week - 1) % topicIcons.length])
      });
      itemDirs(weekItems, topicDir).forEach((dir, i) => files.push(...itemFiles(dir, weekItems[i], week)));
    }
  }
  return files;
}

// packages/jsr/create/src/generate.ts
function talkFiles(talkDir, topicNumber, talkSlug) {
  return [
    { relativePath: `${talkDir}/${talkSlug}.md`, content: talkMd(topicNumber) },
    { relativePath: `${talkDir}/talk.marp`, content: talkMarp(topicNumber) }
  ];
}
function labFiles(labDir, labName) {
  const files = [{ relativePath: `${labDir}/00.Setup.md`, content: labSetupMd(labName) }];
  for (let s = 1; s <= LAB_STEP_COUNT; s++) {
    files.push({ relativePath: `${labDir}/${padNumber(s)}.Step-${padNumber(s)}.md`, content: labStepMd(s, LAB_STEP_COUNT) });
  }
  return files;
}
function generateCourseFiles(spec) {
  if (spec.pattern) return generatePatternCourse(spec, spec.pattern);
  const files = [];
  files.push({ relativePath: "course.md", content: courseMd(spec) });
  files.push({ relativePath: "properties.yaml", content: propertiesYaml(spec) });
  files.push({ relativePath: "netlify.toml", content: netlifyToml2() });
  if (spec.includeCalendar) {
    files.push({ relativePath: "calendar.yaml", content: calendarYaml(spec) });
  }
  if (spec.includeEnrollment) {
    files.push({ relativePath: "enrollment.yaml", content: enrollmentYaml(spec) });
  }
  if (spec.includeGitignore) {
    files.push({ relativePath: ".gitignore", content: gitignoreFile() });
  }
  if (spec.includeReadme) {
    files.push({ relativePath: "README.md", content: readmeMd(spec) });
  }
  if (spec.includeSide) {
    files.push({ relativePath: "side/side.md", content: sideMd() });
    files.push(...talkFiles("side/talk-01", 1, "talk-01"));
    files.push({ relativePath: "side/note-01/note-01.md", content: noteMd(1) });
  }
  let topicIndex = 0;
  for (let u = 1; u <= spec.unitCount; u++) {
    const unitSlug = `unit-${u}`;
    files.push({ relativePath: `${unitSlug}/unit.md`, content: unitMd(u) });
    for (let t = 1; t <= spec.topicsPerUnit; t++) {
      const topicNum = padNumber(t);
      const topicSlug = `topic-${topicNum}`;
      const topicDir = `${unitSlug}/${topicSlug}`;
      const topicIcon = topicIcons[topicIndex % topicIcons.length];
      topicIndex++;
      files.push({ relativePath: `${topicDir}/${topicSlug}.md`, content: topicMd(t, `Topic ${t}`, topicIcon) });
      files.push(...talkFiles(`${topicDir}/talk-${topicNum}`, t, `talk-${topicNum}`));
      if (spec.includeNotes) {
        const noteSlug = `note-${topicNum}`;
        files.push({ relativePath: `${topicDir}/${noteSlug}/${noteSlug}.md`, content: noteMd(t) });
      }
      if (spec.includeLabs) {
        files.push(...labFiles(`${topicDir}/book-lab-01`, "Lab 1"));
      }
    }
  }
  return files;
}
function courseRootFiles(spec) {
  return [
    { relativePath: "course.md", content: courseMd(spec) },
    { relativePath: "properties.yaml", content: propertiesYaml(spec) },
    { relativePath: "netlify.toml", content: netlifyToml2() },
    { relativePath: ".gitignore", content: gitignoreFile() }
  ];
}
function generatePatternCourse(spec, choice) {
  return [...courseRootFiles(spec), ...patternFiles(spec, choice)];
}

// packages/jsr/create/src/import-course.ts
var icons = {
  talk: "fluent-color:slide-text-sparkle-24",
  note: "fluent-color:notebook-24",
  lab: "fluent-color:code-24",
  archive: "fluent-color:folder-24",
  web: "fluent-color:link-24"
};
var card = (title2, icon, body = "") => `---
icon:
  type: ${icon}
---

# ${title2}
${body ? `
${body}
` : ""}`;
var baseName2 = (path9) => path9.slice(path9.lastIndexOf("/") + 1);
var LAB_STEP2 = /^(\d{1,2})[\s._-]+/;
function labCopies(item, dir) {
  const steps = item.files.filter((path9) => LAB_STEP2.test(baseName2(path9)) && path9.toLowerCase().endsWith(".md"));
  const first = Number(LAB_STEP2.exec(baseName2(steps[0]))[1]) === 0 ? 0 : 1;
  const folder = steps[0].slice(0, steps[0].lastIndexOf("/") + 1);
  const copies = steps.map((path9, i) => {
    const rest = fileSlug(
      baseName2(path9).replace(/\.md$/i, "").replace(/^\d{1,2}(?:[\s._-]+|$)/, "")
    );
    return { from: path9, to: `${dir}/${padNumber(first + i)}.${rest === "file" ? `Step-${padNumber(first + i)}` : rest}.md` };
  });
  const others = item.files.filter((path9) => !steps.includes(path9)).map((path9) => ({ from: path9, to: `${dir}/${path9.slice(folder.length)}` }));
  return [...copies, ...others];
}
function itemLayout(item, dir) {
  const source = item.files[0];
  const copied = { from: source, to: `${dir}/${fileSlug(baseName2(source))}` };
  switch (item.kind) {
    case "talk":
      return { files: [{ relativePath: `${dir}/talk.md`, content: card(item.title, icons.talk) }], copies: [copied] };
    case "note":
      if (source.toLowerCase().endsWith(".md")) return { files: [], copies: [{ from: source, to: `${dir}/note.md` }] };
      return { files: [{ relativePath: `${dir}/note.md`, content: card(item.title, icons.note, `[Download ${item.title}](${baseName2(copied.to)})`) }], copies: [copied] };
    case "archive":
      return { files: [{ relativePath: `${dir}/archive.md`, content: card(item.title, icons.archive) }], copies: [copied] };
    case "web":
      return {
        files: [
          { relativePath: `${dir}/web.md`, content: card(item.title, icons.web) },
          { relativePath: `${dir}/weburl`, content: `${item.url}
` }
        ],
        copies: []
      };
    case "lab":
      return { files: [], copies: labCopies(item, dir) };
  }
}
function importLayout(spec, proposal, options2 = {}) {
  const layout = { files: courseRootFiles(spec), copies: [] };
  const lastWeek = Math.max(0, ...proposal.topics.map((topic) => topic.week));
  if (lastWeek === 0) return layout;
  if (options2.start !== void 0) {
    layout.files.push({ relativePath: "calendar.yaml", content: patternCalendarYaml(spec, { id: "imported", weeks: lastWeek, start: options2.start }) });
  }
  for (let week = 1; week <= lastWeek; week++) {
    const unit = Math.ceil(week / WEEKS_PER_UNIT);
    const unitDir = `unit-${unit}`;
    if ((week - 1) % WEEKS_PER_UNIT === 0) {
      const last = Math.min(unit * WEEKS_PER_UNIT, lastWeek);
      const span = last === week ? `Week ${week}` : `Weeks ${week}\u2013${last}`;
      layout.files.push({ relativePath: `${unitDir}/unit.md`, content: `# ${span}
` });
    }
    const topicDir = `${unitDir}/topic-${padNumber(week)}`;
    layout.files.push({ relativePath: `${topicDir}/topic.md`, content: card(`Week ${week}`, topicIcons[(week - 1) % topicIcons.length]) });
    const counts = {};
    for (const item of proposal.topics.find((topic) => topic.week === week)?.items ?? []) {
      counts[item.kind] = (counts[item.kind] ?? 0) + 1;
      const part = itemLayout(item, `${topicDir}/${item.kind}-${padNumber(counts[item.kind])}`);
      layout.files.push(...part.files);
      layout.copies.push(...part.copies);
    }
  }
  return layout;
}

// packages/jsr/create/src/scaffolder.ts
import * as fs2 from "node:fs";
import * as path2 from "node:path";
var CourseDirectoryExistsError = class extends Error {
  constructor(courseDir) {
    super(`${courseDir} already exists; choose another course name or move the existing folder.`);
    this.courseDir = courseDir;
    this.name = "CourseDirectoryExistsError";
  }
  courseDir;
};
function writeCourseToFilesystem(spec, outputDir) {
  const courseDir = path2.join(outputDir, spec.courseId);
  const files = generateCourseFiles(spec);
  fs2.mkdirSync(outputDir, { recursive: true });
  try {
    fs2.mkdirSync(courseDir);
  } catch (error) {
    if (error.code === "EEXIST") throw new CourseDirectoryExistsError(courseDir);
    throw error;
  }
  for (const file of files) {
    const fullPath = path2.join(courseDir, file.relativePath);
    fs2.mkdirSync(path2.dirname(fullPath), { recursive: true });
    fs2.writeFileSync(fullPath, file.content, { encoding: "utf-8", flag: "wx" });
  }
}

// packages/jsr/create/src/import-cli.ts
var importUsage = "Usage: tutors import <folder | course.mbz | course.imscc> --name <course name> [--start YYYY-MM-DD] [--lecturer <name>] [--out <folder>]\n";
function parseImportArgs(args) {
  const values = {};
  let source;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith("--")) {
      if (source !== void 0) return `Give one folder or course export to import, not two. ${importUsage}`;
      source = arg;
      continue;
    }
    const [key, inline] = arg.slice(2).split(/=(.*)/s, 2);
    const value = inline ?? args[++i];
    if (value === void 0) return `--${key} needs a value. ${importUsage}`;
    values[key] = value;
  }
  const unknown = Object.keys(values).find((key) => !["name", "start", "lecturer", "out"].includes(key));
  if (unknown) return `Unknown option "--${unknown}". ${importUsage}`;
  if (source === void 0) return `Name the folder of material to import. ${importUsage}`;
  if (!values.name || slugify2(values.name) === "") return `Give the course a name with --name. ${importUsage}`;
  if (values.start !== void 0 && !/^\d{4}-\d{2}-\d{2}$/.test(values.start)) return `--start must be a date like 2027-01-25. ${importUsage}`;
  const spec = { ...defaultSpec, courseName: values.name, lecturerName: values.lecturer ?? "", courseId: slugify2(values.name) };
  return { source, spec, outputDir: values.out ?? ".", ...values.start === void 0 ? {} : { start: values.start } };
}
var LINK_FILE = /\.(url|webloc|txt)$/i;
var LINK_FILE_LIMIT = 64 * 1024;
function readImportFolder(root2) {
  const files = [];
  const visit = (relative) => {
    for (const entry of fs3.readdirSync(path3.join(root2, relative), { withFileTypes: true })) {
      const child2 = relative === "" ? entry.name : `${relative}/${entry.name}`;
      if (entry.isDirectory()) visit(child2);
      else if (entry.isFile()) {
        const full = path3.join(root2, child2);
        const text2 = LINK_FILE.test(entry.name) && fs3.statSync(full).size <= LINK_FILE_LIMIT ? fs3.readFileSync(full, "utf-8") : void 0;
        files.push(text2 === void 0 ? { path: child2 } : { path: child2, text: text2 });
      }
    }
  };
  visit("");
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
function unpackToFolder(file) {
  const kind = archiveKind(file);
  if (kind === null) throw new ArchiveError(`${file} isn't a Moodle backup (.mbz) or a Common Cartridge (.imscc).`);
  const files = unpackCourseArchive(kind, new Uint8Array(fs3.readFileSync(file)));
  const folder = fs3.mkdtempSync(path3.join(os.tmpdir(), "tutors-unpacked-"));
  for (const [relative, bytes] of files) {
    fs3.mkdirSync(path3.dirname(path3.join(folder, relative)), { recursive: true });
    fs3.writeFileSync(path3.join(folder, relative), bytes);
  }
  return folder;
}
function writeImport(layout, source, courseDir) {
  fs3.mkdirSync(path3.dirname(courseDir), { recursive: true });
  try {
    fs3.mkdirSync(courseDir);
  } catch (error) {
    if (error.code === "EEXIST") throw new CourseDirectoryExistsError(courseDir);
    throw error;
  }
  for (const file of layout.files) {
    const target = path3.join(courseDir, file.relativePath);
    fs3.mkdirSync(path3.dirname(target), { recursive: true });
    fs3.writeFileSync(target, file.content, { encoding: "utf-8", flag: "wx" });
  }
  for (const copy of layout.copies) {
    const target = path3.join(courseDir, copy.to);
    fs3.mkdirSync(path3.dirname(target), { recursive: true });
    fs3.copyFileSync(path3.join(source, copy.from), target, fs3.constants.COPYFILE_EXCL);
  }
}
function importSummary(courseDir, proposal, errors) {
  const placed = proposal.topics.reduce((sum, topic) => sum + topic.items.reduce((n, item) => n + item.files.length, 0), 0);
  const weeks = proposal.topics.map((topic) => topic.week);
  const lines = [`Created ${courseDir}: ${placed} file${placed === 1 ? "" : "s"} placed across week${weeks.length === 1 ? "" : "s"} ${weeks.join(", ")}.`];
  if (proposal.tray.length > 0) lines.push(`Place these by hand (their week or kind isn't clear from the name):`, ...proposal.tray.map((file) => `  ${file}`));
  lines.push(
    errors === 0 ? "The course validates clean. Run tutors validate after you place the rest." : `tutors validate found ${errors} error${errors === 1 ? "" : "s"}; run it in ${courseDir} to see them.`
  );
  return lines.join("\n") + "\n";
}
async function runImport(args, io) {
  const parsed = parseImportArgs(args);
  if (typeof parsed === "string") {
    io.err(parsed);
    return 1;
  }
  let source = parsed.source;
  try {
    if (archiveKind(source) !== null && fs3.statSync(source).isFile()) source = unpackToFolder(source);
    return await importFrom(source, parsed, io);
  } catch (error) {
    io.err(`Couldn't read ${parsed.source}: ${error instanceof Error ? error.message : String(error)}
`);
    return 1;
  } finally {
    if (source !== parsed.source) fs3.rmSync(source, { recursive: true, force: true });
  }
}
async function importFrom(source, parsed, io) {
  const proposal = proposeShape(readImportFolder(source));
  if (proposal.topics.length === 0) {
    io.err(`Nothing in ${parsed.source} names a week (like Week01.pdf or Lecture 3.pdf), so there is no course to propose.
`);
    return 1;
  }
  const courseDir = path3.join(parsed.outputDir, parsed.spec.courseId);
  try {
    writeImport(importLayout(parsed.spec, proposal, parsed.start === void 0 ? {} : { start: parsed.start }), source, courseDir);
  } catch (error) {
    io.err(error instanceof CourseDirectoryExistsError ? `${error.message}
` : `Could not create the course: ${error instanceof Error ? error.message : String(error)}
`);
    return 1;
  }
  const errors = (await validate(diskCourse(courseDir))).filter((finding2) => finding2.severity === "error").length;
  io.out(importSummary(courseDir, proposal, errors));
  return errors === 0 ? 0 : 1;
}

// packages/jsr/create/src/rewire-cli.ts
var rewireUsage = `Usage: tutors rewire <action> [--course folder] [--plan]
  reorder <folder> <item> <item> ...   put the items of one kind in a folder in this order ("" is the course)
  move <item> <folder>                 move an item into another folder
  retitle <item> <title>               give an item a new title
  hide <topic> | show <topic>          hide a topic or unit at the top of the course from students, or show it again
  remove <item>                        move an item to the course's bin, which Tutors never reads
  restore <name> <folder>              put an item back from the bin
`;
var planners = {
  reorder: { arity: "many", plan: (fs12, [folder, ...order]) => planReorder(fs12, folder, order) },
  move: { arity: 2, plan: (fs12, [item, into]) => planMove(fs12, item, into) },
  retitle: { arity: 2, plan: (fs12, [item, title2]) => planRetitle(fs12, item, title2) },
  hide: { arity: 1, plan: (fs12, [item]) => planHide(fs12, item, true) },
  show: { arity: 1, plan: (fs12, [item]) => planHide(fs12, item, false) },
  remove: { arity: 1, plan: (fs12, [item]) => planBin(fs12, item) },
  restore: { arity: 2, plan: (fs12, [name, into]) => planRestore(fs12, name, into) }
};
async function runRewire(args, io) {
  let dir = ".";
  let planOnly = false;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--plan") planOnly = true;
    else if (args[i] === "--course") dir = args[++i] ?? "";
    else if (args[i].startsWith("--course=")) dir = args[i].slice("--course=".length);
    else rest.push(args[i]);
  }
  const [action, ...operands] = rest;
  const planner = planners[action ?? ""];
  if (planner === void 0 || dir === "" || (planner.arity === "many" ? operands.length < 2 : operands.length !== planner.arity)) {
    io.err(rewireUsage);
    return 3;
  }
  let course;
  let plan;
  try {
    course = (io.open ?? diskCourse)(dir);
    plan = await planner.plan(course, operands);
  } catch (error) {
    io.err(`Couldn't read the course folder ${dir}: ${error instanceof Error ? error.message : String(error)}
`);
    return 3;
  }
  if (!plan.ok) {
    io.err(`${plan.reason}
`);
    return 1;
  }
  if (planOnly) {
    io.out(`${JSON.stringify({ ops: plan.ops, notes: plan.notes }, null, 2)}
`);
    return 0;
  }
  const outcome = await applyFixes(course, "", plan.ops, { stopOnSkip: true });
  const ending = outcome.skipped.some(({ reason }) => reason === NOT_ATTEMPTED) ? [messages.rewireStopped()] : outcome.skipped.length === 0 ? plan.notes : [];
  const lines = [
    ...collapse(outcome.applied).map((op) => op.op === "move" ? `moved   ${op.from} to ${op.to}` : `wrote   ${op.path}`),
    ...outcome.skipped.map(({ op, reason }) => `skipped ${op.op === "move" ? `${op.from} to ${op.to}` : op.path}: ${reason}`),
    ...ending
  ];
  io.out(lines.length === 0 ? "Nothing to change.\n" : `${lines.join("\n")}
`);
  return outcome.skipped.length === 0 ? 0 : 1;
}
function collapse(ops) {
  const through = /* @__PURE__ */ new Map();
  const shown = [];
  for (const op of ops) {
    if (op.op === "move" && op.to.endsWith(".tutors-rewire")) through.set(op.to, op.from);
    else if (op.op === "move" && through.has(op.from)) shown.push({ op: "move", from: through.get(op.from), to: op.to });
    else shown.push(op);
  }
  return shown;
}

// packages/jsr/create/src/pattern-cli.ts
var patternUsage = "Usage: tutors-create --pattern <id> --name <course name> --start YYYY-MM-DD [--weeks 12] [--reading-week N] [--lecturer <name>] [--out <folder>]\n";
var patternList = () => `The patterns are:
${patterns.map((p) => `  ${p.id.padEnd(14)} ${p.name}: ${p.description}`).join("\n")}
`;
function parsePatternArgs(args) {
  const values = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith("--")) return `Unexpected "${arg}". ${patternUsage}`;
    const [key, inline] = arg.slice(2).split(/=(.*)/s, 2);
    const value = inline ?? args[++i];
    if (value === void 0) return `--${key} needs a value. ${patternUsage}`;
    values[key] = value;
  }
  const known = ["pattern", "name", "start", "weeks", "reading-week", "lecturer", "out"];
  const unknown = Object.keys(values).find((key) => !known.includes(key));
  if (unknown) return `Unknown option "--${unknown}". ${patternUsage}`;
  if (!values.pattern || !patternById(values.pattern)) return `Unknown pattern "${values.pattern ?? ""}". ${patternList()}`;
  if (!values.name || slugify2(values.name) === "") return `Give the course a name with --name. ${patternUsage}`;
  if (!values.start || !/^\d{4}-\d{2}-\d{2}$/.test(values.start)) return `Give the first Monday of teaching with --start, like 2027-01-25. ${patternUsage}`;
  const weeks = values.weeks === void 0 ? 12 : Number(values.weeks);
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) return `--weeks must be a whole number from 1 to 52.
`;
  const readingWeek = values["reading-week"] === void 0 ? void 0 : Number(values["reading-week"]);
  if (readingWeek !== void 0 && (!Number.isInteger(readingWeek) || readingWeek < 1 || readingWeek >= weeks)) return `--reading-week must be a teaching week before the last.
`;
  const spec = {
    ...defaultSpec,
    courseName: values.name,
    lecturerName: values.lecturer ?? "",
    courseId: slugify2(values.name),
    pattern: { id: values.pattern, weeks, start: values.start, ...readingWeek === void 0 ? {} : { readingWeek } }
  };
  return { spec, outputDir: values.out ?? "." };
}
function runPatternCreate(args, io) {
  const parsed = parsePatternArgs(args);
  if (typeof parsed === "string") {
    io.err(parsed);
    return 1;
  }
  try {
    writeCourseToFilesystem(parsed.spec, parsed.outputDir);
  } catch (error) {
    io.err(error instanceof CourseDirectoryExistsError ? `${error.message}
` : `Could not create the course: ${error instanceof Error ? error.message : String(error)}
`);
    return 1;
  }
  io.out(nextStepsMessage(parsed.spec));
  return 0;
}

// packages/jsr/create/src/prompt.ts
import { Buffer as Buffer2 } from "node:buffer";
import { readSync } from "node:fs";
import process2 from "node:process";
var wait = new Int32Array(new SharedArrayBuffer(4));
function prompt(message = "") {
  process2.stdout.write(`${message} `);
  const byte = Buffer2.alloc(1);
  const bytes = [];
  for (; ; ) {
    let read;
    try {
      read = readSync(0, byte, 0, 1, null);
    } catch (error) {
      const code = error.code;
      if (code === "EAGAIN") {
        Atomics.wait(wait, 0, 0, 10);
        continue;
      }
      if (code === "EOF") read = 0;
      else throw error;
    }
    if (read === 0) {
      if (bytes.length === 0) return null;
      break;
    }
    if (byte[0] === 10) break;
    bytes.push(byte[0]);
  }
  return Buffer2.from(bytes).toString("utf8").replace(/\r$/, "");
}

// packages/jsr/create/package.json
var package_default = {
  name: "@tutors/tutors-create",
  version: "5.4.0",
  license: "MIT",
  private: true,
  type: "module",
  exports: {
    ".": "./main.ts",
    "./scaffolder": "./src/scaffolder.ts",
    "./generate": "./src/generate.ts",
    "./validate": "./src/validate-cli.ts",
    "./rewire": "./src/rewire-cli.ts",
    "./import": "./src/import-cli.ts",
    "./cli": "./src/cli.ts",
    "./pattern": "./src/pattern-cli.ts"
  },
  dependencies: {
    "@tutors/course-rules": "workspace:*"
  }
};

// packages/jsr/create/src/cli.ts
var prompt2 = prompt;
function promptRequired(message) {
  const value = prompt2(message);
  if (!value || value.trim().length === 0) {
    process.stderr.write("This field is required.\n");
    return promptRequired(message);
  }
  return value.trim();
}
function promptNumber(message, min, max, fallback) {
  const value = prompt2(`${message} (${min}-${max}, default: ${fallback})`);
  if (!value) return fallback;
  const n = parseInt(value, 10);
  if (isNaN(n) || n < min || n > max) {
    process.stderr.write(`Please enter a number between ${min} and ${max}.
`);
    return promptNumber(message, min, max, fallback);
  }
  return n;
}
function promptYesNo(message, fallback) {
  const value = prompt2(`${message} (y/n, default: ${fallback ? "y" : "n"})`);
  if (!value) return fallback;
  return value.toLowerCase().startsWith("y");
}
function runCli(outputDir = ".", ask = prompt) {
  prompt2 = ask;
  process.stdout.write(`
  Welcome to Tutors Course Creator (${package_default.version})
`);
  const courseName = promptRequired("  Course name:");
  const lecturerName = prompt2("  Your name (optional):") || "";
  const courseId = slugify2(courseName) || defaultSpec.courseId;
  const unitCount = promptNumber("  Number of units on the home page", 1, 12, defaultSpec.unitCount);
  const includeSide = promptYesNo("  Include a Side unit?", defaultSpec.includeSide);
  const topicsPerUnit = promptNumber("  Number of topics per unit", 1, 12, defaultSpec.topicsPerUnit);
  const includeNotes = promptYesNo("  Include a note in each topic?", defaultSpec.includeNotes);
  const includeLabs = promptYesNo("  Include a lab in each topic?", defaultSpec.includeLabs);
  const includeCalendar = promptYesNo("  Include a calendar?", defaultSpec.includeCalendar);
  const includeEnrollment = promptYesNo("  Include an enrollment list?", defaultSpec.includeEnrollment);
  const includeGitignore = promptYesNo("  Include a .gitignore?", defaultSpec.includeGitignore);
  const includeReadme = promptYesNo("  Include a README?", defaultSpec.includeReadme);
  const readmeDescription = includeReadme ? prompt2("  Short description for the README (optional):") || "" : "";
  const spec = {
    courseName,
    lecturerName: lecturerName.trim(),
    courseId,
    unitCount,
    includeSide,
    topicsPerUnit,
    includeNotes,
    includeLabs,
    includeCalendar,
    includeEnrollment,
    includeGitignore,
    includeReadme,
    readmeDescription: readmeDescription.trim()
  };
  process.stdout.write(`
  Creating course in ${outputDir}/${courseId}/ ...
`);
  try {
    writeCourseToFilesystem(spec, outputDir);
  } catch (error) {
    const reason = error instanceof CourseDirectoryExistsError ? error.message : `Could not create the course: ${String(error)}`;
    process.stderr.write(`
  ${reason}
`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write(nextStepsMessage(spec));
}

// packages/jsr/tutors-cli/src/commands.ts
var usage = `Usage: tutors <command>

  build       build the course in this folder into json/ for the Tutors reader (@tutors/tutors)
  website     build the course in this folder into html/, a website of its own (@tutors/tutors-lite)
  validate    check a course folder: tutors validate [folder] [--format text|json|sarif] [--strict] [--fix]
  import      propose a course from a folder of material: tutors import <folder> --name <course name>
  rewire      reorder, move, retitle, hide, show, remove or restore an item: tutors rewire <action> ... [--plan]
  create      make a new course, from a pattern (--pattern) or by answering questions
  --version   print the versions inside this program
`;
function commandFor(args) {
  const [first, ...rest] = args;
  switch (first) {
    case "build":
      return { kind: "build" };
    case "website":
      return { kind: "website" };
    case "validate":
      return { kind: "validate", args: rest };
    case "import":
      return { kind: "import", args: rest };
    case "rewire":
      return { kind: "rewire", args: rest };
    case "create":
      return { kind: "create", args: rest };
    case "--version":
    case "-V":
    case "version":
      return { kind: "version" };
    case void 0:
    case "help":
    case "--help":
    case "-h":
      return { kind: "help" };
    default:
      return { kind: "help", unknown: first };
  }
}

// packages/jsr/tutors-cli/package.json
var package_default2 = {
  name: "@tutors/tutors-cli",
  version: "5.4.0",
  license: "MIT",
  private: true,
  type: "module",
  description: "The one tutors program; published to npm as tutors by packages/npm/tutors",
  exports: {
    ".": "./src/run.ts"
  },
  dependencies: {
    "@tutors/tutors": "workspace:*",
    "@tutors/tutors-create": "workspace:*",
    "@tutors/tutors-lite": "workspace:*"
  }
};

// packages/jsr/tutors-cli/src/run.ts
async function runTutors(args) {
  const io = { out: (text2) => process6.stdout.write(text2), err: (text2) => process6.stderr.write(text2) };
  const command = commandFor(args);
  switch (command.kind) {
    case "build":
      await init_main().then(() => main_exports);
      return Number(process6.exitCode ?? 0);
    case "website":
      await init_main2().then(() => main_exports2);
      return Number(process6.exitCode ?? 0);
    case "validate":
      return await runValidate(command.args, io);
    case "import":
      return await runImport(command.args, io);
    case "rewire":
      return await runRewire(command.args, io);
    case "create":
      if (command.args.some((arg) => arg === "--pattern" || arg.startsWith("--pattern="))) return runPatternCreate(command.args, io);
      runCli();
      return Number(process6.exitCode ?? 0);
    case "version":
      process6.stdout.write(`tutors ${package_default2.version}
`);
      return 0;
    case "help":
      if (command.unknown) process6.stderr.write(`tutors: no command "${command.unknown}"

`);
      (command.unknown ? process6.stderr : process6.stdout).write(usage);
      return command.unknown ? 2 : 0;
  }
}
export {
  runTutors
};
