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
    next.textContent = n === total - 1 ? "Générer mes documents" : "Continuer";
    document.getElementById("bar").style.width = (n / total * 100) + "%";
    document.getElementById("stepcount").textContent = n === total ? "Terminé" : "Étape " + n + " sur " + (total - 1);
    err.textContent = "";
    if (n === total) buildRecap();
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

  // ---------- PDF engine ----------
  function clean(s) {
    return String(s).replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/œ/g, "oe").replace(/Œ/g, "OE")
      .replace(/[–—]/g, "-").replace(/…/g, "...").replace(/ /g, " ")
      .replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;])/g, " $1");
  }
  function Doc(title) {
    var jsPDF = window.jspdf.jsPDF;
    var pdf = new jsPDF({ unit: "mm", format: "a4" });
    var M = 22, W = 210 - 2 * M, y = 24, H = 297;
    pdf.setProperties({ title: clean(title), creator: "AssoDoc - creer.assodoc.fr" });
    function room(h) { if (y + h > H - 22) { pdf.addPage(); y = 24; } }
    var api = {
      title: function (t, sub) {
        pdf.setFont("times", "bold"); pdf.setFontSize(17);
        pdf.splitTextToSize(clean(t), W).forEach(function (l) { pdf.text(l, 105, y, { align: "center" }); y += 7.5; });
        if (sub) { pdf.setFont("times", "normal"); pdf.setFontSize(11.5); pdf.splitTextToSize(clean(sub), W).forEach(function (l) { pdf.text(l, 105, y, { align: "center" }); y += 5.5; }); }
        y += 6;
      },
      h: function (t) { room(16); y += 3; pdf.setFont("times", "bold"); pdf.setFontSize(12.5); pdf.text(clean(t), M, y); y += 6.5; },
      p: function (t, opt) {
        opt = opt || {};
        pdf.setFont("times", opt.bold ? "bold" : opt.italic ? "italic" : "normal"); pdf.setFontSize(opt.size || 11.5);
        var ind = opt.indent || 0;
        var lines = pdf.splitTextToSize(clean(t), W - ind);
        lines.forEach(function (l) { room(5.6); pdf.text(l, M + ind, y); y += 5.4; });
        y += opt.after === undefined ? 2.4 : opt.after;
      },
      li: function (t) { api.p("- " + t, { indent: 4, after: 1.2 }); },
      gap: function (h) { y += h; },
      signatures: function (people) {
        room(42); y += 6;
        var colW = W / Math.min(people.length, 2);
        for (var i = 0; i < people.length; i += 2) {
          room(40);
          [people[i], people[i + 1]].forEach(function (p, j) {
            if (!p) return;
            var x = M + j * colW;
            pdf.setFont("times", "bold"); pdf.setFontSize(11); pdf.text(clean(p.role), x, y);
            pdf.setFont("times", "normal"); pdf.text(clean(p.name), x, y + 5.5);
            pdf.setFontSize(9.5); pdf.setTextColor(120); pdf.text("Signature", x, y + 11); pdf.setTextColor(0);
          });
          y += 36;
        }
      },
      table: function (head, rows, widths) {
        var lineH = 4.6;
        function drawRow(cells, bold) {
          pdf.setFont("times", bold ? "bold" : "normal"); pdf.setFontSize(9.5);
          var split = cells.map(function (c, i) { return pdf.splitTextToSize(clean(c), widths[i] - 3); });
          var h = Math.max.apply(null, split.map(function (s) { return s.length; })) * lineH + 3;
          room(h);
          var x = M;
          split.forEach(function (s, i) {
            if (bold) { pdf.setFillColor(236, 240, 246); pdf.rect(x, y, widths[i], h, "FD"); } else pdf.rect(x, y, widths[i], h);
            s.forEach(function (l, k) { pdf.text(l, x + 1.5, y + 4.2 + k * lineH); });
            x += widths[i];
          });
          y += h;
        }
        pdf.setDrawColor(150);
        drawRow(head, true);
        rows.forEach(function (r) { drawRow(r, false); });
        y += 5;
      },
      save: function (file) {
        var n = pdf.getNumberOfPages();
        for (var i = 1; i <= n; i++) {
          pdf.setPage(i); pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(140);
          pdf.text("Modèle généré gratuitement sur creer.assodoc.fr - à relire et adapter", M, H - 10);
          pdf.text(i + " / " + n, 210 - M, H - 10, { align: "right" });
          pdf.setTextColor(0);
        }
        pdf.save(file);
        return pdf;
      },
      pdf: pdf
    };
    return api;
  }
  function slug(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "association";
  }

  // ---------- Statuts ----------
  function statuts(D) {
    var d = Doc("Statuts - " + D.nom);
    var a = 0; function art(t) { a++; d.h("Article " + a + " - " + t); }
    d.title("STATUTS", "de l'association « " + D.nom + " »" + "\nAssociation déclarée régie par la loi du 1er juillet 1901 et le décret du 16 août 1901");

    art("Constitution et dénomination");
    d.p("Il est fondé entre les adhérents aux présents statuts une association régie par la loi du 1er juillet 1901 et le décret du 16 août 1901, ayant pour titre : « " + D.nom + " »" + (D.sigle ? ", et pour sigle : « " + D.sigle + " »" : "") + ".");

    art("Objet");
    d.p("Cette association a pour objet : " + D.objet + ".");

    art("Siège social");
    d.p("Le siège social est fixé au : " + siege(D) + ".");
    d.p("Il pourra être transféré sur simple décision du bureau. La ratification par l'assemblée générale suivante sera nécessaire.");

    art("Durée");
    d.p("La durée de l'association est illimitée.");

    art("Composition");
    d.p("L'association se compose de :");
    d.li("membres actifs ou adhérents : les personnes qui participent aux activités de l'association et versent la cotisation annuelle ;");
    if (D.bienfaiteurs) d.li("membres bienfaiteurs : les personnes qui versent, en plus de la cotisation, un don à l'association ;");
    if (D.honneur) d.li("membres d'honneur : les personnes qui ont rendu des services signalés à l'association ; ils sont dispensés de cotisation et peuvent assister à l'assemblée générale avec voix consultative ;");
    d.gap(1.5);

    art("Admission");
    d.p("Pour faire partie de l'association, il faut adhérer aux présents statuts, être à jour de sa cotisation et être agréé par le bureau, qui statue sur les demandes d'admission présentées. Le bureau n'a pas à motiver sa décision.");
    d.p("L'association s'interdit toute discrimination. Elle veille au respect de ce principe et garantit la liberté de conscience pour chacun de ses membres.");

    art("Cotisation");
    d.p(D.cotisation === 0
      ? "L'adhésion à l'association est gratuite à la date d'adoption des présents statuts. L'assemblée générale peut décider d'instaurer une cotisation annuelle et en fixer le montant."
      : "Le montant de la cotisation annuelle est fixé chaque année par l'assemblée générale. Pour la première année, il est fixé à " + D.cotisation + " euros.");

    art("Perte de la qualité de membre");
    d.p("La qualité de membre se perd par :");
    d.li("la démission, adressée par écrit au président ;");
    d.li("le décès ;");
    d.li("la radiation prononcée par le bureau pour non-paiement de la cotisation ou pour motif grave, l'intéressé ayant été invité au préalable à fournir des explications devant le bureau.");
    d.gap(1.5);

    art("Ressources");
    d.p("Les ressources de l'association comprennent : le montant des cotisations ; les subventions de l'État, des collectivités territoriales et des établissements publics ; les dons manuels ; les recettes des activités et manifestations qu'elle organise ; et toutes les ressources autorisées par les lois et règlements en vigueur.");

    art("Assemblée générale ordinaire");
    d.p("L'assemblée générale ordinaire comprend tous les membres de l'association à jour de leur cotisation. Elle se réunit au moins une fois par an.");
    d.p("Au moins " + D.convoc + " jours avant la date fixée, les membres sont convoqués par le secrétaire, par courrier ou par courrier électronique. L'ordre du jour figure sur la convocation.");
    d.p("Le président, assisté des membres du bureau, préside l'assemblée et expose la situation morale et l'activité de l'association. Le trésorier rend compte de sa gestion et soumet les comptes annuels à l'approbation de l'assemblée.");
    d.p("L'assemblée fixe le montant de la cotisation annuelle et pourvoit, au scrutin, au renouvellement des membres sortants du bureau. Ne peuvent être abordés que les points inscrits à l'ordre du jour.");
    d.p("Les décisions sont prises à la majorité des voix des membres présents ou représentés. Chaque membre présent ne peut détenir plus d'un pouvoir.");

    art("Assemblée générale extraordinaire");
    d.p("Si besoin est, ou sur la demande de la moitié plus un des membres, le président peut convoquer une assemblée générale extraordinaire, suivant les modalités prévues pour l'assemblée générale ordinaire. Elle est seule compétente pour modifier les statuts ou prononcer la dissolution de l'association.");
    d.p("Les délibérations sont prises à la majorité des deux tiers des membres présents ou représentés.");

    art("Bureau");
    d.p("L'association est administrée par un bureau élu pour " + D.mandat + " " + plural(D.mandat, "an", "ans") + " par l'assemblée générale. Les membres sont rééligibles.");
    d.p("Le bureau est composé au minimum d'un président et d'un trésorier, et, si possible, d'un secrétaire. Il peut comprendre un ou plusieurs vice-présidents, un trésorier adjoint et un secrétaire adjoint.");
    d.p("En cas de vacance, le bureau pourvoit provisoirement au remplacement de ses membres. Il est procédé à leur remplacement définitif par la plus prochaine assemblée générale. Les pouvoirs des membres ainsi élus prennent fin à l'expiration du mandat des membres remplacés.");
    d.p("Le bureau se réunit au moins deux fois par an, sur convocation du président ou à la demande d'au moins la moitié de ses membres. Les décisions sont prises à la majorité des voix ; en cas de partage, la voix du président est prépondérante.");

    art("Rôle des membres du bureau");
    d.li("Le président représente l'association dans tous les actes de la vie civile. Il a qualité pour agir en justice au nom de l'association. Il peut déléguer certaines de ses attributions à un autre membre du bureau.");
    d.li("Le trésorier tient les comptes de l'association. Il effectue les paiements et perçoit les recettes. Il rend compte de sa gestion à l'assemblée générale.");
    d.li("Le secrétaire est chargé des convocations, de la rédaction des procès-verbaux et de la tenue des registres de l'association.");
    d.gap(1.5);

    art("Indemnités");
    d.p("Les fonctions des membres du bureau sont bénévoles. Seuls les frais occasionnés par l'accomplissement de leur mandat, dûment justifiés, peuvent être remboursés. Le rapport financier présenté à l'assemblée générale ordinaire mentionne les remboursements de frais de mission, de déplacement ou de représentation.");

    art("Règlement intérieur");
    d.p("Un règlement intérieur peut être établi par le bureau, qui le fait alors approuver par l'assemblée générale. Il précise les points non prévus par les présents statuts, notamment ceux relatifs au fonctionnement pratique de l'association.");

    art("Dissolution");
    d.p("En cas de dissolution prononcée par l'assemblée générale extraordinaire, un ou plusieurs liquidateurs sont nommés par celle-ci. L'actif net, s'il y a lieu, est dévolu à une ou plusieurs associations poursuivant un but similaire, conformément aux décisions de l'assemblée générale extraordinaire. En aucun cas les membres ne peuvent se voir attribuer une part quelconque des biens de l'association.");

    d.gap(4);
    d.p("Statuts adoptés lors de l'assemblée générale constitutive du " + dateFr(D.agDate) + ".");
    d.p("Fait à " + D.faitA + ", le " + dateFr(D.agDate) + ", en autant d'exemplaires originaux que de parties intéressées.");
    var sig = [{ role: "Le président", name: fullName(D.president) }, { role: "Le trésorier", name: fullName(D.tresorier) }];
    if (D.secretaire) sig.push({ role: "Le secrétaire", name: fullName(D.secretaire) });
    d.signatures(sig);
    return d.save("Statuts-" + slug(D.nom) + ".pdf");
  }

  // ---------- PV ----------
  function pv(D) {
    var d = Doc("PV de l'assemblée générale constitutive - " + D.nom);
    var pres = D.president, sec = D.secretaire || D.dirs.filter(function (x) { return x !== pres; })[0];
    d.title("PROCÈS-VERBAL DE L'ASSEMBLÉE GÉNÉRALE CONSTITUTIVE", "de l'association « " + D.nom + " »");
    d.p("Le " + dateFr(D.agDate) + (D.agHeure ? ", à " + heureFr(D.agHeure) : "") + ", les fondateurs de l'association « " + D.nom + " » se sont réunis en assemblée générale constitutive à l'adresse suivante : " + D.agLieu + ".");
    d.p("Nombre de personnes présentes : " + D.presents + ".");
    d.p("L'assemblée désigne " + fullName(pres) + " en qualité de président de séance et " + fullName(sec) + " en qualité de secrétaire de séance.");
    d.p("Le président de séance rappelle que l'assemblée est appelée à statuer sur l'ordre du jour suivant :");
    ["présentation du projet de constitution de l'association ;", "adoption des statuts ;", "élection des membres du bureau ;", "fixation du montant de la cotisation annuelle ;", "pouvoirs en vue des formalités de déclaration et de publication."].forEach(function (t, i) { d.p((i + 1) + ". " + t, { indent: 4, after: 1 }); });
    d.gap(2);
    d.p("Le président de séance expose le projet de création de l'association, dont l'objet est le suivant : " + D.objet + ". Il ouvre ensuite la discussion. Personne ne demandant plus la parole, il met successivement aux voix les délibérations suivantes.");

    d.h("Première délibération - Adoption des statuts");
    d.p("L'assemblée générale adopte les statuts dont le projet lui a été soumis. Le siège de l'association est fixé au " + siege(D) + ".");
    d.p("Cette délibération est adoptée à l'unanimité.", { italic: true });

    d.h("Deuxième délibération - Élection du bureau");
    d.p("L'assemblée générale élit, pour une durée de " + D.mandat + " " + plural(D.mandat, "an", "ans") + ", les membres du bureau suivants :");
    D.dirs.forEach(function (x) { d.li(x.fonction + " : " + fullName(x) + ", " + x.profession + ", demeurant " + x.adresse + ", de nationalité " + x.nationalite.toLowerCase() + " ;"); });
    d.gap(1.5);
    d.p("Les membres élus acceptent leurs fonctions. Cette délibération est adoptée à l'unanimité.", { italic: true });

    d.h("Troisième délibération - Cotisation");
    d.p(D.cotisation === 0 ? "L'assemblée générale décide que l'adhésion est gratuite pour la première année." : "L'assemblée générale fixe le montant de la cotisation annuelle à " + euros(D.cotisation) + " pour la première année.");
    d.p("Cette délibération est adoptée à l'unanimité.", { italic: true });

    d.h("Quatrième délibération - Pouvoirs");
    d.p("L'assemblée générale donne tous pouvoirs à " + fullName(pres) + ", président, pour effectuer les formalités de déclaration et de publication prévues par la loi du 1er juillet 1901 et le décret du 16 août 1901.");
    d.p("Cette délibération est adoptée à l'unanimité.", { italic: true });

    d.gap(3);
    d.p("L'ordre du jour étant épuisé, la séance est levée. Il a été dressé le présent procès-verbal, signé par le président de séance et le secrétaire de séance.");
    d.p("Fait à " + D.faitA + ", le " + dateFr(D.agDate) + ".");
    d.signatures([{ role: "Le président de séance", name: fullName(pres) }, { role: "Le secrétaire de séance", name: fullName(sec) }]);
    return d.save("PV-assemblee-constitutive-" + slug(D.nom) + ".pdf");
  }

  // ---------- Liste des dirigeants ----------
  function liste(D) {
    var d = Doc("Liste des dirigeants - " + D.nom);
    d.title("LISTE DES PERSONNES CHARGÉES DE L'ADMINISTRATION", "de l'association « " + D.nom + " »");
    d.p("Siège social : " + siege(D));
    d.p("Liste établie à la suite de l'assemblée générale constitutive du " + dateFr(D.agDate) + ", en application de l'article 5 de la loi du 1er juillet 1901.");
    d.gap(2);
    d.table(["Fonction", "Nom et prénom", "Profession", "Domicile", "Nationalité"],
      D.dirs.map(function (x) { return [x.fonction, x.nom.toUpperCase() + " " + x.prenom, x.profession, x.adresse, x.nationalite]; }),
      [27, 35, 30, 53, 21]);
    d.p("Fait à " + D.faitA + ", le " + dateFr(D.agDate) + ".");
    var sig = [{ role: "Le président", name: fullName(D.president) }, { role: "Le trésorier", name: fullName(D.tresorier) }];
    d.signatures(sig);
    return d.save("Liste-dirigeants-" + slug(D.nom) + ".pdf");
  }

  var GEN = { statuts: statuts, pv: pv, dirigeants: liste };
  function gen(kind) {
    if (!window.jspdf) { alert("Le générateur PDF n'a pas pu se charger. Vérifiez votre connexion puis rechargez la page."); return; }
    var r = GEN[kind](data());
    try { if (window.plausible) window.plausible("pdf", { props: { doc: kind } }); } catch (e) {}
    return r;
  }
  document.querySelectorAll(".doc").forEach(function (b) { b.addEventListener("click", function () { gen(b.dataset.doc); }); });
  document.getElementById("dlAll").addEventListener("click", function () {
    gen("statuts"); setTimeout(function () { gen("pv"); }, 600); setTimeout(function () { gen("dirigeants"); }, 1200);
  });

  // Expose for tests
  window.__assodoc = { data: data, statuts: statuts, pv: pv, liste: liste, show: show };
  show(1);
})();
