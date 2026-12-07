(function () {
  "use strict";
  var form = document.getElementById("wiz");
  var steps = Array.prototype.slice.call(form.querySelectorAll(".step"));
  var cur = 1, total = steps.length;
  var prev = document.getElementById("prev"), next = document.getElementById("next");
  var err = document.getElementById("err");
  var FONCTIONS = ["Président", "Vice-président", "Trésorier", "Trésorier adjoint", "Secrétaire", "Secrétaire adjoint", "Membre du bureau"];

  // ---------- Dirigeants ----------
  var dirBox = document.getElementById("dirigeants");
  function addDir(fonction) {
    var n = dirBox.children.length + 1;
    var d = document.createElement("div");
    d.className = "dir";
    var opts = FONCTIONS.map(function (f) { return '<option' + (f === fonction ? " selected" : "") + '>' + f + '</option>'; }).join("");
    d.innerHTML =
      '<h4>Membre du bureau</h4>' + (n > 2 ? '<button type="button" class="rm" aria-label="Retirer">Retirer</button>' : '') +
      '<div class="grid">' +
      '<label class="full">Fonction<select data-f="fonction">' + opts + '</select></label>' +
      '<label>Prénom <span class="req">*</span><input data-f="prenom" required></label>' +
      '<label>Nom <span class="req">*</span><input data-f="nom" required></label>' +
      '<label>Profession <span class="req">*</span><input data-f="profession" required></label>' +
      '<label>Nationalité <span class="req">*</span><input data-f="nationalite" required value="Française"></label>' +
      '<label class="full">Adresse du domicile <span class="req">*</span><input data-f="adresse" required placeholder="N° et rue, code postal, ville"></label>' +
      '</div>';
    dirBox.appendChild(d);
    var rm = d.querySelector(".rm");
    if (rm) rm.addEventListener("click", function () { d.remove(); });
  }
  addDir("Président"); addDir("Trésorier"); addDir("Secrétaire");
  document.getElementById("addDir").addEventListener("click", function () { addDir("Membre du bureau"); });

  // ---------- Alsace-Moselle ----------
  var cp = form.elements.siege_cp, alsace = document.getElementById("alsace");
  cp.addEventListener("input", function () {
    var d = cp.value.slice(0, 2);
    alsace.hidden = !(d === "57" || d === "67" || d === "68");
  });

  // ---------- Default AG date ----------
  var today = new Date();
  form.elements.ag_date.value = today.toISOString().slice(0, 10);

  // ---------- Navigation ----------
  function show(n) {
    cur = n;
    steps.forEach(function (s) { s.hidden = Number(s.dataset.step) !== n; });
    prev.hidden = n === 1;
    next.hidden = n === total;
    next.textContent = n === total - 1 ? "Voir mes documents" : "Continuer";
    document.getElementById("bar").style.width = (n / total * 100) + "%";
    document.getElementById("stepcount").textContent = n === total ? "Terminé" : "Étape " + n + " sur " + (total - 1);
    err.textContent = "";
    if (n === total) { buildRecap(); buildSheet(); }
  }
  function validate(n) {
    var s = steps[n - 1], ok = true, first = null;
    s.querySelectorAll("[required]").forEach(function (el) {
      var bad = !String(el.value).trim() || (el.pattern && !new RegExp("^" + el.pattern + "$").test(el.value.trim()));
      if (el.type === "number" && el.min && Number(el.value) < Number(el.min)) bad = true;
      el.classList.toggle("bad", bad);
      if (bad) { ok = false; first = first || el; }
    });
    if (!ok) { err.textContent = "Merci de compléter les champs indiqués en rouge."; first.focus(); return false; }
    if (n === 2) {
      var f = dirs().map(function (d) { return d.fonction; });
      if (f.indexOf("Président") < 0 || f.indexOf("Trésorier") < 0) { err.textContent = "Le bureau doit compter au moins un président et un trésorier."; return false; }
      if (f.filter(function (x) { return x === "Président"; }).length > 1) { err.textContent = "Il ne peut y avoir qu'un seul président."; return false; }
    }
    return true;
  }
  next.addEventListener("click", function () {
    if (!validate(cur)) return;
    show(cur + 1);
    document.getElementById("outil").scrollIntoView({ behavior: "smooth" });
  });
  prev.addEventListener("click", function () { show(cur - 1); });

  // ---------- Data ----------
  function v(name) { var el = form.elements[name]; return el ? String(el.value).trim() : ""; }
  function dirs() {
    return Array.prototype.map.call(dirBox.querySelectorAll(".dir"), function (d) {
      var o = {};
      d.querySelectorAll("[data-f]").forEach(function (el) { o[el.dataset.f] = el.value.trim(); });
      return o;
    });
  }
  function data() {
    var ds = dirs();
    var find = function (f) { return ds.filter(function (d) { return d.fonction === f; })[0]; };
    return {
      nom: v("nom"), sigle: v("sigle"), objet: v("objet").replace(/\.\s*$/, ""),
      adresse: v("siege_adresse"), cp: v("siege_cp"), ville: v("siege_ville"),
      mandat: Number(v("mandat")), cotisation: Number(v("cotisation") || 0),
      bienfaiteurs: form.elements.m_bienfaiteurs.checked, honneur: form.elements.m_honneur.checked,
      convoc: Number(v("convoc")),
      agDate: v("ag_date"), agHeure: v("ag_heure"), agLieu: v("ag_lieu"), presents: Number(v("ag_presents")), faitA: v("fait_a"),
      dirs: ds, president: find("Président"), tresorier: find("Trésorier"), secretaire: find("Secrétaire")
    };
  }
  function fullName(d) { return d ? d.prenom + " " + d.nom.toUpperCase() : ""; }
  function dateFr(iso) {
    if (!iso) return "";
    var m = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    var p = iso.split("-");
    var day = Number(p[2]);
    return (day === 1 ? "1er" : day) + " " + m[Number(p[1]) - 1] + " " + p[0];
  }
  function heureFr(h) { if (!h) return ""; var p = h.split(":"); return Number(p[0]) + " h " + p[1]; }
  function euros(n) { return n === 0 ? "aucune cotisation (adhésion gratuite)" : n + " euros"; }
  function siege(D) { return D.adresse + ", " + D.cp + " " + D.ville; }
  function plural(n, s, p) { return n > 1 ? p : s; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function buildRecap() {
    var D = data();
    document.getElementById("recap").innerHTML =
      "<b>" + esc(D.nom) + (D.sigle ? " (" + esc(D.sigle) + ")" : "") + "</b><br>" +
      "Siège : " + esc(siege(D)) + "<br>" +
      "Bureau : " + D.dirs.map(function (d) { return esc(d.fonction + " : " + d.prenom + " " + d.nom); }).join(" · ") + "<br>" +
      "Assemblée constitutive : " + esc(dateFr(D.agDate)) + ", " + esc(D.agLieu);
  }

  // ---------- Aperçu flouté ----------
  function buildSheet() {
    var D = data();
    document.getElementById("sheet").innerHTML =
      "<h5>STATUTS</h5><p class='c'>de l'association « " + esc(D.nom) + " »</p>" +
      "<p><b>Article 1 - Constitution et dénomination</b><br>Il est fondé entre les adhérents aux présents statuts une association régie par la loi du 1er juillet 1901 et le décret du 16 août 1901, ayant pour titre : « " + esc(D.nom) + " ».</p>" +
      "<p><b>Article 2 - Objet</b><br>Cette association a pour objet : " + esc(D.objet) + ".</p>" +
      "<p><b>Article 3 - Siège social</b><br>Le siège social est fixé au : " + esc(siege(D)) + ".</p>" +
      "<p><b>Article 4 - Durée</b><br>La durée de l'association est illimitée.</p>";
  }

  // ---------- Envoi vers AssoDoc ----------
  var ENDPOINT = "https://assodoc.fr/api/public/creation-drafts";
  var KEYS = { "Président": "president", "Vice-président": "vice_president", "Trésorier": "tresorier", "Trésorier adjoint": "tresorier_adjoint", "Secrétaire": "secretaire", "Secrétaire adjoint": "secretaire_adjoint", "Membre du bureau": "membre_bureau" };
  function payload() {
    var D = data();
    var p = {
      email: v("email").toLowerCase(),
      association: { nom: D.nom, objet: D.objet },
      siege: { adresse: D.adresse, code_postal: D.cp, ville: D.ville },
      bureau: D.dirs.map(function (d) { return { fonction: KEYS[d.fonction], prenom: d.prenom, nom: d.nom, profession: d.profession, adresse: d.adresse, nationalite: d.nationalite }; }),
      regles: { duree_mandat_annees: D.mandat, cotisation_annuelle_eur: D.cotisation, membres_bienfaiteurs: D.bienfaiteurs, membres_honneur: D.honneur, delai_convocation_ag_jours: D.convoc },
      assemblee: { date: D.agDate, heure: D.agHeure || undefined, lieu: D.agLieu, nombre_presents: D.presents, ville_signature: D.faitA }
    };
    if (D.sigle) p.association.sigle = D.sigle;
    if (v("website")) p.website = v("website");
    return p;
  }
  var sendBtn = document.getElementById("send");
  sendBtn.addEventListener("click", function () {
    err.textContent = "";
    var email = form.elements.email, consent = form.elements.consent;
    var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
    email.classList.toggle("bad", !okMail);
    if (!okMail) { err.textContent = "Merci d'indiquer une adresse email valide."; email.focus(); return; }
    if (!consent.checked) { err.textContent = "Merci de cocher la case d'information des membres du bureau."; return; }
    sendBtn.disabled = true; sendBtn.textContent = "Envoi en cours...";
    fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload()) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); })
      .then(function (res) {
        if (res.status >= 200 && res.status < 300 && res.body.redirect_url) {
          try { if (window.plausible) window.plausible("brouillon"); } catch (e) {}
          window.location.href = res.body.redirect_url;
          return;
        }
        var msg = res.status === 429 ? "Trop d'envois depuis votre connexion. Réessayez dans une heure."
          : res.status === 413 ? "Vos réponses sont trop longues. Raccourcissez l'objet ou les adresses."
          : res.status === 400 ? "Certaines réponses ne sont pas valides. Vérifiez les étapes précédentes (codes postaux, dates, champs obligatoires)."
          : "Le service est momentanément indisponible. Réessayez dans quelques minutes.";
        throw new Error(msg);
      })
      .catch(function (e) {
        err.textContent = e && e.message && e.message.indexOf("Failed to fetch") < 0 ? e.message : "Connexion impossible. Vérifiez votre connexion internet et réessayez.";
        sendBtn.disabled = false; sendBtn.textContent = "Créer mon compte gratuit et recevoir mes documents";
      });
  });

  window.__assodoc = { data: data, payload: payload, show: show };
  show(1);
})();
