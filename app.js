// Replay the cover on a deliberate top-of-page refresh, while keeping return navigation immediate.
try {
  const navigation = performance.getEntriesByType("navigation")[0];
  const refreshAtTop = navigation?.type === "reload" && !location.hash && scrollY < 10;
  if (sessionStorage.getItem("folio-viewed") && !refreshAtTop) {
    document.documentElement.classList.add("returning");
  }
  sessionStorage.setItem("folio-viewed", "1");
} catch {
  // Storage can be disabled. The page still works without it.
}

// Provide entry motion where scroll-driven CSS animations are unavailable.
if (!CSS.supports("animation-timeline: view()") && "IntersectionObserver" in window) {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const items = document.querySelectorAll(
    "#work .visual, .research-stats, .story, main h2, .capabilities > div, .badges a, .paper, .index-list a, .research-stats > div",
  );
  let observer;
  const updateMotion = () => {
    observer?.disconnect();
    for (const item of items) item.classList.remove("scroll-enter");
    if (preference.matches) return;
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("scroll-enter");
        } else if (entry.boundingClientRect.top >= innerHeight) {
          // A reveal can briefly translate the element back below the viewport.
          if (entry.target.getAnimations().some((a) => a.playState === "running")) continue;
          entry.target.classList.remove("scroll-enter");
        }
      }
    });
    for (const item of items) observer.observe(item);
  };
  preference.addEventListener("change", updateMotion);
  updateMotion();
}

const form = document.querySelector("#contact-form");
if (form.hasAttribute("data-inbox")) {
  form.hidden = false;
  document.querySelector(".talk").href = "#contact";
  const button = form.querySelector("button");
  const status = form.querySelector("[role=status]");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: AbortSignal.timeout(12000),
      });
      if (response.status === 201) {
        form.reset();
        status.textContent = "Message received. Thank you for reaching out.";
      } else if (response.status === 429) {
        status.textContent = "Please try again in ten minutes or email me directly.";
      } else if (response.status === 400) {
        status.textContent = "Check your name, email and message.";
      } else throw new Error();
    } catch {
      status.textContent = "Couldn’t save your message. Try again or email me directly.";
    } finally {
      button.disabled = false;
    }
  });
} else {
  // Static hosting has no inbox. Retain the visible email link as a fallback.
  const button = form.querySelector("button");
  const status = form.querySelector("[role=status]");
  const draft = document.createElement("a");
  draft.id = "draft";
  draft.textContent = "Open email app ↗";
  draft.hidden = true;
  status.after(draft);
  button.textContent = "Prepare email";
  form.querySelector("small").textContent =
    "Review and send from your email app. This page only prepares a draft.";
  form.addEventListener("input", () => {
    draft.hidden = true;
    draft.removeAttribute("href");
    status.textContent = "";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const body = data.get("message").trim();
    const name = data.get("name").trim();
    if (!body || !name) {
      status.textContent = "Enter a name and a message.";
      return;
    }
    const text = body + "\n\n" + name + "\n" + data.get("email");
    const url =
      document.querySelector("#contact .resume").href +
      "?subject=Portfolio%20enquiry&body=" +
      encodeURIComponent(text);
    if (url.length > 1900) {
      status.textContent = "This draft is long. Copy your message into an email or shorten it.";
      return;
    }
    draft.href = url;
    draft.hidden = false;
    status.textContent = "Draft ready.";
    draft.focus();
  });
  form.hidden = false;
}

const scenario = document.querySelector("#scenario");
const paths = {
  pass: ["Approved", "Every check passed. The API returns APPROVED."],
  mismatch: [
    "Rejected",
    "The selfie doesn’t match the licence photo. The API returns REJECTED and marks it final.",
  ],
  retry: ["Retake", "The barcode is unreadable. The API returns REJECTED and asks for a new photo."],
  error: ["No decision", "The engine failed. The API returns an error and never approves the driver."],
};
function showDecision() {
  const [badge, explanation] = paths[scenario.value];
  document.querySelector("#decision").textContent = explanation;
  document.querySelector("#komute .verified").textContent = badge;
  document.querySelector(".trace").dataset.route = scenario.value;
}
scenario.addEventListener("change", showDecision);
showDecision();

const example = document.querySelector("#example");
function previewMask() {
  const text = example.value;
  document.querySelector("#agent .raw").textContent = text;
  document.querySelector("#agent .mask").textContent = text
    .replace(/([\w.%+-]+)@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi, "[Email]")
    .replace(/\+[1-9]\d{7,14}(?!\d)/g, "[Phone]")
    .replace(/\bAlex Morgan\b/gi, "[Name]");
}
example.addEventListener("input", previewMask);
previewMask();

const snapshots = document.querySelector(".snapshot");
function showSnapshot() {
  const selected = snapshots.querySelector(":checked");
  snapshots.querySelector("output").value = selected.value + " MiB";
  for (const id of ["exact", "median", "peak", "cer", "wer", "rate"]) {
    document.getElementById(id).textContent = selected.dataset[id];
  }
}
snapshots.addEventListener("change", showSnapshot);
showSnapshot();
const menu = document.querySelector(".menu");
document.addEventListener("click", (event) => {
  if (!event.target.closest(".menu summary")) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});

// Keep deep links and ordinary scrolling on the same chapter.
const chapters = [...document.querySelectorAll("#work article")];
const chapterLinks = [...document.querySelectorAll(".jump a")];
if ("IntersectionObserver" in window) {
  const currentChapter = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of chapterLinks) {
          if (link.hash === "#" + entry.target.id) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }
    },
    { rootMargin: "-23% 0px -68% 0px" },
  );
  for (const chapter of chapters) currentChapter.observe(chapter);
}

const runFace = document.querySelector("#run-face");
const faceResult = document.querySelector("#face-result");
const faceStatus = document.querySelector("#face-status");
runFace.addEventListener("click", async () => {
  if (!faceResult.hidden) {
    faceResult.hidden = true;
    runFace.textContent = "Run face detection";
    faceStatus.textContent = "";
    return;
  }
  runFace.disabled = true;
  faceStatus.textContent = "Loading YuNet on this device…";
  try {
    const { maskPortrait } = await import("./assets/inference/face.mjs");
    const elapsed = await maskPortrait(document.querySelector(".portrait img"), faceResult);
    faceResult.hidden = false;
    faceStatus.textContent = "One face masked · " + elapsed + " ms inference on this device";
    runFace.textContent = "Hide result";
  } catch {
    faceStatus.textContent =
      "Couldn’t run this model. Check your connection and use a browser with WebAssembly enabled.";
  } finally {
    runFace.disabled = false;
  }
});

// Analytics run only on the live site. Open /?notrack once to exclude a browser.
let track = location.hostname === "jaswanth.dpdns.org";
try {
  if (new URLSearchParams(location.search).has("notrack")) {
    track = false;
    localStorage.setItem("folio-notrack", "1");
  }
  if (localStorage.getItem("folio-notrack")) track = false;
} catch {
  // Storage can be disabled. The page still works without it.
}
if (track)
  addEventListener("load", () =>
    import("./analytics.mjs").then((analytics) => analytics.start()).catch(() => {}),
  );
