/* Small "Download for offline use" footer link (web version only; not included in the offline builds). */
(function () {
  if (location.protocol === "file:") return;
  function mount() {
    if (document.getElementById("rig770-dl")) return;
    var onMud = /\/mud(?:\/index\.html)?\/?$/i.test(location.pathname || "");
    var a = document.createElement("a");
    a.id = "rig770-dl";
    a.href = onMud ? "../download/" : "./download/";
    a.textContent = "Download for offline use";
    a.style.cssText = "display:block;text-align:center;margin:0 auto 18px;padding:2px 12px;color:inherit;opacity:.5;font:11px/1.3 system-ui,sans-serif;letter-spacing:.04em;text-decoration:none";
    a.addEventListener("mouseenter", function () { a.style.opacity = ".95"; a.style.textDecoration = "underline"; });
    a.addEventListener("mouseleave", function () { a.style.opacity = ".5"; a.style.textDecoration = "none"; });
    var fb = document.getElementById("rig770-fb-wrap");
    if (fb && fb.parentNode) fb.parentNode.insertBefore(a, fb.nextSibling);
    else document.body.appendChild(a);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
