/* LAGALE GLOBAL SHELL — active nav, menu drawer, theme toggle, language switch, notes practice-mode fallback, starred notes metadata */
(function(){
  "use strict";
  var footer = document.getElementById("lagale-global-footer");
  if(footer){
    if(footer.parentElement && footer.parentElement !== document.body){
      document.body.appendChild(footer);
    }
    var footerInner = footer.querySelector(".lagale-global-footer-inner") || footer;
    var footerCopy = footer.querySelector(".lagale-global-footer-copy");
    if(!footer.querySelector(".lagale-global-footer-tagline")){
      var tag = document.createElement("p");
      tag.className = "lagale-global-footer-tagline";
      tag.textContent = "Quiz Lagale — तैयारी का स्मार्ट साथी।";
      if(footerCopy && footerCopy.parentNode){
        footerCopy.parentNode.insertBefore(tag, footerCopy);
      } else {
        footerInner.appendChild(tag);
      }
    }
  }

  var path = (window.location.pathname || "/").replace(/\/+/g, "/");
  var navKey = (path === "/" || path === "/index.html") ? "home" :
    (path.indexOf("/my-revision/") === 0 ? "" :
    (path.indexOf("/test-series/") === 0 ? "tests" :
    (path.indexOf("/subject-wise-notes/") !== -1 || path.indexOf("/lakshya-revision/") === 0 ? "notes" : "quiz")));
  document.querySelectorAll("#lagale-global-header [data-nav]").forEach(function(a){
    if(navKey && a.getAttribute("data-nav") === navKey) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  // Keep the five information and policy links in the page's language.
  if((document.documentElement.getAttribute("lang") || "hi").toLowerCase().indexOf("en") === 0){
    var policyPaths = ["/about/", "/contact/", "/privacy-policy/", "/disclaimer/", "/terms-and-conditions/"];
    document.querySelectorAll("#lagale-global-drawer a[href], #lagale-global-footer a[href]").forEach(function(a){
      var href = a.getAttribute("href");
      if(policyPaths.indexOf(href) !== -1) a.setAttribute("href", "/en" + href);
    });
  }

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

  /* =====================================================================
     SUBJECT-WISE NOTES & LAKSHYA REVISION CONTROLLER RECOVERY
     Restores Reading/Practice Mode (scratch-card answer reveal), Starred
     Only, Shuffle, Search, and Quick Jump on pages whose inline script
     stopped early when the legacy #themeToggle button was removed.
     ===================================================================== */
  (function initNotesController(){
    var content = document.getElementById("dynamic-content-area");
    var readingBtn = document.getElementById("readingModeBtn");
    var practiceBtn = document.getElementById("practiceModeBtn");
    if(!content || !readingBtn || !practiceBtn) return;
    if(document.getElementById("themeToggle")) return;
    if(content.dataset.lagaleNotesBound === "1") return;
    content.dataset.lagaleNotesBound = "1";

    var STORAGE_KEY = "notes.starred.v1";
    var practiceMode = document.body.classList.contains("practice");
    var starredOnly = false;
    var searchTerm = "";
    var searchDebounceTimer = null;

    var noResults = document.getElementById("noResults");
    var quickJump = document.getElementById("quickJump");
    var searchInput = document.getElementById("notesSearchInput");
    var searchClear = document.getElementById("notesSearchClear");
    var searchStatus = document.getElementById("notesSearchStatus");
    var searchWrap = document.getElementById("notesSearchWrap");
    var starredOnlyBtn = document.getElementById("starredOnlyBtn");
    var shuffleBtn = document.getElementById("shuffleBtn");

    function loadStarred(){
      try { return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")); }
      catch(e){ return new Set(); }
    }
    function saveStarred(set){
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set))); } catch(e){}
    }
    var starredSet = loadStarred();

    function rowKey(row){
      var q = row.querySelector(".qa-q");
      if(!q) return "";
      var clone = q.cloneNode(true);
      clone.querySelectorAll(".star-btn").forEach(function(b){ b.remove(); });
      return clone.textContent.trim().slice(0, 160);
    }

    function restoreStars(){
      content.querySelectorAll(".qa-row").forEach(function(row){
        var key = rowKey(row);
        var btn = row.querySelector(".star-btn");
        if(!btn || !key) return;
        if(starredSet.has(key)){
          btn.classList.add("starred");
          btn.textContent = "★";
          row.classList.add("starred");
          btn.setAttribute("aria-pressed", "true");
        } else {
          btn.classList.remove("starred");
          btn.textContent = "☆";
          row.classList.remove("starred");
          btn.setAttribute("aria-pressed", "false");
        }
      });
    }

    function toggleStar(btn){
      var row = btn.closest(".qa-row");
      if(!row) return;
      var key = rowKey(row);
      if(!key) return;
      var isStarred = !btn.classList.contains("starred");
      btn.classList.toggle("starred", isStarred);
      btn.textContent = isStarred ? "★" : "☆";
      btn.setAttribute("aria-pressed", String(isStarred));
      row.classList.toggle("starred", isStarred);
      if(isStarred) starredSet.add(key);
      else starredSet.delete(key);
      saveStarred(starredSet);
      if(starredOnly) applyCombinedFilters();
    }

    function ensureCoverTabIndex(){
      content.querySelectorAll(".qa-a .cover, .table-answer .table-cover").forEach(function(c){
        if(!c.hasAttribute("tabindex")) c.setAttribute("tabindex", "0");
        if(!c.hasAttribute("role")) c.setAttribute("role", "button");
      });
    }

    function setMode(practice){
      practiceMode = !!practice;
      document.body.classList.toggle("practice", practiceMode);
      readingBtn.classList.toggle("active", !practiceMode);
      practiceBtn.classList.toggle("active", practiceMode);
      content.querySelectorAll(".qa-a.revealed, .table-answer.revealed").forEach(function(el){
        el.classList.remove("revealed");
      });
    }

    readingBtn.addEventListener("click", function(){ setMode(false); });
    practiceBtn.addEventListener("click", function(){ setMode(true); });

    function getItemText(item){
      var clone = item.cloneNode(true);
      clone.querySelectorAll(".star-btn, .cover, .table-cover").forEach(function(el){ el.remove(); });
      return clone.textContent.toLowerCase();
    }

    function clearHighlights(rootEl){
      rootEl.querySelectorAll("mark.search-hit").forEach(function(el){
        var p = el.parentNode;
        if(!p) return;
        while(el.firstChild) p.insertBefore(el.firstChild, el);
        p.removeChild(el);
        p.normalize();
      });
    }

    function highlightMatches(rootEl, term){
      clearHighlights(rootEl);
      if(!term) return;
      var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
        acceptNode: function(node){
          var p = node.parentNode;
          if(!p) return NodeFilter.FILTER_REJECT;
          if(p.closest(".star-btn, .cover, .table-cover, mark.search-hit")) return NodeFilter.FILTER_REJECT;
          if(!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [];
      while(walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function(node){
        var text = node.nodeValue;
        var lower = text.toLowerCase();
        var idx = lower.indexOf(term);
        if(idx === -1) return;
        var frag = document.createDocumentFragment();
        var last = 0;
        while(idx !== -1){
          if(idx > last) frag.appendChild(document.createTextNode(text.slice(last, idx)));
          var mark = document.createElement("mark");
          mark.className = "search-hit";
          mark.textContent = text.slice(idx, idx + term.length);
          frag.appendChild(mark);
          last = idx + term.length;
          idx = lower.indexOf(term, last);
        }
        if(last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      });
    }

    function applyCombinedFilters(){
      var term = searchTerm;
      var visibleCount = 0;

      content.querySelectorAll(".qa-section").forEach(function(section){
        var visibleRows = 0;
        section.querySelectorAll(".qa-row").forEach(function(row){
          var matchesSearch = !term || getItemText(row).indexOf(term) !== -1;
          var matchesStar = !starredOnly || row.classList.contains("starred");
          var visible = matchesSearch && matchesStar;
          row.style.display = visible ? "" : "none";
          if(visible){ visibleRows++; visibleCount++; }
        });
        section.style.display = visibleRows ? "" : "none";
        var header = section.previousElementSibling;
        if(header && header.classList.contains("qa-header")){
          header.style.display = visibleRows ? "" : "none";
        }
      });

      content.querySelectorAll(".table-section").forEach(function(section){
        if(starredOnly){
          section.style.display = "none";
          return;
        }
        var rows = section.querySelectorAll("tbody tr");
        var tableMatches = 0;
        if(rows.length){
          rows.forEach(function(tr){
            var isMatch = !term || getItemText(tr).indexOf(term) !== -1;
            tr.style.display = isMatch ? "" : "none";
            if(isMatch) tableMatches++;
          });
        } else {
          tableMatches = (!term || getItemText(section).indexOf(term) !== -1) ? 1 : 0;
        }
        if(term && tableMatches === 0 && getItemText(section).indexOf(term) !== -1){
          rows.forEach(function(tr){ tr.style.display = ""; });
          tableMatches = 1;
        }
        section.style.display = tableMatches ? "" : "none";
        if(tableMatches) visibleCount++;
      });

      if(searchWrap) searchWrap.classList.toggle("search-active", !!term);
      if(searchClear) searchClear.style.display = term ? "block" : "none";
      if(searchStatus){
        if(!term) searchStatus.textContent = "";
        else if(visibleCount === 0) searchStatus.textContent = "कोई परिणाम नहीं मिला";
        else searchStatus.textContent = visibleCount + " परिणाम मिले";
      }
      if(noResults) noResults.classList.toggle("visible", visibleCount === 0 && (!!term || starredOnly));
    }

    function shuffleArray(arr){
      for(var i = arr.length - 1; i > 0; i--){
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    }

    function shuffleQaSection(section){
      var list = section.querySelector(".qa-list");
      if(!list) return;
      shuffleArray(Array.from(list.querySelectorAll(":scope > .qa-row"))).forEach(function(r){ list.appendChild(r); });
    }

    function shuffleTableSection(section){
      var tbody = section.querySelector("tbody");
      if(!tbody) return;
      shuffleArray(Array.from(tbody.querySelectorAll(":scope > tr"))).forEach(function(r){ tbody.appendChild(r); });
    }

    function shuffleAll(){
      content.querySelectorAll(".qa-section").forEach(shuffleQaSection);
      content.querySelectorAll(".table-section").forEach(shuffleTableSection);
      applyCombinedFilters();
    }

    if(shuffleBtn){
      shuffleBtn.addEventListener("click", shuffleAll);
    }

    function injectShuffleControls(){
      content.querySelectorAll(".qa-section").forEach(function(section){
        if(section.querySelector(":scope > .shuffle-control")) return;
        var list = section.querySelector(".qa-list");
        if(!list) return;
        var ctrl = document.createElement("div");
        ctrl.className = "shuffle-control";
        ctrl.innerHTML = '<button class="shuffle-btn" type="button" aria-label="One-liner क्रम बदलें" title="One-liner Shuffle">🔀</button>';
        section.insertBefore(ctrl, list);
      });
      content.querySelectorAll(".table-section").forEach(function(section){
        var title = section.querySelector(":scope > .table-title");
        if(!title || title.querySelector(".table-shuffle-control")) return;
        var ctrl = document.createElement("div");
        ctrl.className = "table-shuffle-control";
        ctrl.innerHTML = '<button class="shuffle-btn" type="button" aria-label="तालिका क्रम बदलें" title="तालिका Shuffle">🔀</button>';
        title.appendChild(ctrl);
      });
    }

    function buildQuickJump(){
      if(!quickJump || quickJump.children.length > 0) return;
      var sections = content.querySelectorAll(".qa-section, .table-section");
      sections.forEach(function(section, i){
        if(!section.id) section.id = "notes-section-" + (i + 1);
        var h2 = section.querySelector(".qa-header h2");
        var tm = section.querySelector(".table-title-main");
        var title = (h2 && h2.textContent.trim()) || (tm && tm.textContent.trim()) || ("Section " + (i + 1));
        var a = document.createElement("a");
        a.href = "#" + section.id;
        a.textContent = title;
        quickJump.appendChild(a);
      });
    }

    content.addEventListener("click", function(e){
      var shuffle = e.target.closest(".shuffle-btn");
      if(shuffle){
        var qa = shuffle.closest(".qa-section");
        var tb = shuffle.closest(".table-section");
        if(qa) shuffleQaSection(qa);
        else if(tb) shuffleTableSection(tb);
        if(searchTerm) highlightMatches(content, searchTerm);
        return;
      }
      var star = e.target.closest(".star-btn");
      if(star){ toggleStar(star); return; }
      if(practiceMode){
        var cover = e.target.closest(".qa-a .cover");
        if(cover){ cover.closest(".qa-a").classList.add("revealed"); return; }
        var tcover = e.target.closest(".table-answer .table-cover");
        if(tcover){ tcover.closest(".table-answer").classList.add("revealed"); return; }
      }
    });

    content.addEventListener("keydown", function(e){
      if(e.key !== "Enter" && e.key !== " ") return;
      if(!practiceMode) return;
      var cover = e.target.closest(".qa-a .cover, .table-answer .table-cover");
      if(cover){
        e.preventDefault();
        cover.closest(".qa-a, .table-answer").classList.add("revealed");
      }
    });

    if(searchInput){
      searchInput.addEventListener("input", function(){
        var raw = (searchInput.value || "").trim().toLowerCase();
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(function(){
          searchTerm = raw;
          if(!searchTerm && !starredOnly){
            clearHighlights(content);
            if(noResults) noResults.classList.remove("visible");
            content.querySelectorAll(".qa-row, .table-section, .qa-section, .qa-header").forEach(function(el){ el.style.display = ""; });
            if(searchWrap) searchWrap.classList.remove("search-active");
            if(searchStatus) searchStatus.textContent = "";
            if(searchClear) searchClear.style.display = "none";
          } else {
            applyCombinedFilters();
            if(searchTerm) highlightMatches(content, searchTerm);
            else clearHighlights(content);
          }
        }, 120);
      });
    }

    if(searchClear && searchInput){
      searchClear.addEventListener("click", function(){
        searchInput.value = "";
        searchInput.dispatchEvent(new Event("input"));
        searchInput.focus();
      });
    }

    if(starredOnlyBtn){
      starredOnlyBtn.addEventListener("click", function(){
        starredOnly = !starredOnly;
        starredOnlyBtn.classList.toggle("active", starredOnly);
        if(searchTerm || starredOnly){
          applyCombinedFilters();
          if(searchTerm) highlightMatches(content, searchTerm);
        } else {
          clearHighlights(content);
          if(noResults) noResults.classList.remove("visible");
          content.querySelectorAll(".qa-row, .table-section, .qa-section, .qa-header").forEach(function(el){ el.style.display = ""; });
          if(searchStatus) searchStatus.textContent = "";
        }
      });
    }

    restoreStars();
    ensureCoverTabIndex();
    buildQuickJump();
    injectShuffleControls();
    setMode(practiceMode);
  })();

  /* =====================================================================
     STARRED NOTES METADATA SYNC (for /my-revision/)
     Records exact page URL, title, and answer for starred one-liners in
     notes.starred.meta.v1 across both recovered and legacy notes pages.
     ===================================================================== */
  (function initStarredMetaSync(){
    var content = document.getElementById("dynamic-content-area");
    if(!content) return;
    var STORAGE_KEY = "notes.starred.v1";
    var META_KEY = "notes.starred.meta.v1";

    function loadStarredList(){
      try {
        var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
      } catch(e){ return []; }
    }
    function loadMeta(){
      try {
        var parsed = JSON.parse(localStorage.getItem(META_KEY) || "{}");
        return (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
      } catch(e){ return {}; }
    }
    function saveMeta(meta){
      try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch(e){}
    }
    function getRowKey(row){
      var q = row.querySelector(".qa-q");
      if(!q) return "";
      var clone = q.cloneNode(true);
      clone.querySelectorAll(".star-btn").forEach(function(b){ b.remove(); });
      return clone.textContent.trim().slice(0, 160);
    }
    function getRowAnswer(row){
      var a = row.querySelector(".qa-a");
      if(!a) return "";
      var clone = a.cloneNode(true);
      clone.querySelectorAll(".cover").forEach(function(el){ el.remove(); });
      return clone.textContent.replace(/\s+/g, " ").trim();
    }
    function getPageTitle(){
      var h1 = document.querySelector("main h1, .hero h1, h1");
      if(h1 && h1.textContent.trim()) return h1.textContent.trim();
      return (document.title || "").replace(/\s*[|\-–—]\s*Lagale.*$/i, "").trim() || "Starred Note";
    }

    function syncSingleRow(row){
      var key = getRowKey(row);
      if(!key) return;
      var starred = new Set(loadStarredList());
      var meta = loadMeta();
      if(starred.has(key)){
        meta[key] = {
          url: window.location.pathname || "/",
          title: getPageTitle(),
          answer: getRowAnswer(row)
        };
      } else {
        delete meta[key];
      }
      saveMeta(meta);
    }

    content.addEventListener("click", function(e){
      var star = e.target.closest(".star-btn");
      if(!star) return;
      var row = star.closest(".qa-row");
      if(!row) return;
      setTimeout(function(){ syncSingleRow(row); }, 0);
    });

    setTimeout(function(){
      var starred = new Set(loadStarredList());
      if(!starred.size) return;
      var meta = loadMeta();
      var changed = false;
      var title = getPageTitle();
      var url = window.location.pathname || "/";
      content.querySelectorAll(".qa-row").forEach(function(row){
        var key = getRowKey(row);
        if(!key || !starred.has(key)) return;
        var ans = getRowAnswer(row);
        var cur = meta[key];
        if(!cur || cur.url !== url || cur.title !== title || (!cur.answer && ans)){
          meta[key] = { url: url, title: title, answer: ans };
          changed = true;
        }
      });
      if(changed) saveMeta(meta);
    }, 50);
  })();
})();
