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
}
const comparison = document.querySelector("#comparison");
comparison.hidden = false;
comparison.addEventListener("input", () => {
  const divider = document.querySelector(".scan");
  divider.style.animation = "none";
  divider.style.width = comparison.value + "%";
});

const snapshots = document.querySelector(".snapshot");
snapshots.addEventListener("change", () => {
  snapshots.querySelector("output").value = snapshots.querySelector(":checked").value + " MiB";
});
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
