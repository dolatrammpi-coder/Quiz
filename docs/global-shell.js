/* LAGALE GLOBAL SHELL — active nav, menu drawer, theme toggle, language switch */
(function(){
  "use strict";
  var path = (window.location.pathname || "/").replace(/\/+/g, "/");
  var navKey = (path === "/" || path === "/index.html") ? "home" :
    (path.indexOf("/test-series/") === 0 ? "tests" :
    (path.indexOf("/subject-wise-notes/") !== -1 ? "notes" : "quiz"));
  document.querySelectorAll("#lagale-global-header [data-nav]").forEach(function(a){
    if(a.getAttribute("data-nav") === navKey) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  var menuBtn = document.getElementById("lagale-menu-toggle");
  var drawer = document.getElementById("lagale-global-drawer");
  if(menuBtn && drawer){
    menuBtn.addEventListener("click", function(){
      var open = drawer.hasAttribute("hidden");
      if(open){
        drawer.removeAttribute("hidden");
        menuBtn.setAttribute("aria-expanded", "true");
      } else {
        drawer.setAttribute("hidden", "");
        menuBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  var themeBtn = document.getElementById("lagale-theme-toggle");
  function applyTheme(dark){
    document.documentElement.classList.toggle("lagale-dark", dark);
    document.documentElement.classList.toggle("dark", dark);
    if(document.body){
      document.body.classList.toggle("dark-mode", dark);
    }
    if(themeBtn){
      themeBtn.textContent = dark ? "☀️" : "🌙";
      themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      themeBtn.setAttribute("title", dark ? "Light mode" : "Dark mode");
    }
  }
  try {
    var saved = localStorage.getItem("lagale-theme");
    if(saved === "dark") applyTheme(true);
    else if(saved === "light") applyTheme(false);
    else if(document.documentElement.classList.contains("dark") || (document.body && document.body.classList.contains("dark-mode"))) applyTheme(true);
  } catch(e){}
  if(themeBtn){
    themeBtn.addEventListener("click", function(){
      var next = !document.documentElement.classList.contains("lagale-dark");
      applyTheme(next);
      try { localStorage.setItem("lagale-theme", next ? "dark" : "light"); } catch(e){}
    });
  }

  var lang = document.getElementById("lagale-global-language");
  if(lang){
    var alternates = Array.prototype.slice.call(document.querySelectorAll('link[rel~="alternate"][hreflang]'));
    var pageLang = (document.documentElement.getAttribute("lang") || "hi").toLowerCase();
    var wanted = pageLang.indexOf("en") === 0 ? "hi" : "en";
    var match = alternates.find(function(a){
      return (a.getAttribute("hreflang") || "").toLowerCase().indexOf(wanted) === 0;
    });
    if(match && match.href){
      lang.href = match.href;
      lang.textContent = wanted === "hi" ? "हिंदी" : "English";
      lang.hidden = false;
    } else {
      lang.hidden = true;
    }
  }
})();
