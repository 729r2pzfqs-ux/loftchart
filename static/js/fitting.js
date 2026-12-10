/* LoftChart fitting calculators: the gapping tool on /golf-club-distance-chart/,
   the grip size calculator and the shaft flex calculator. Each block guards on
   its own element and reads its reference numbers from a data attribute that
   generate.py writes from the same tables as the static chart on the page. */

/* gapping calculator */
(function () {
  "use strict";
  var tool = document.getElementById("gap-tool");
  if (!tool) return;
  var d = JSON.parse(tool.getAttribute("data-dist"));
  var seven = document.getElementById("gap-seven");
  var body = document.getElementById("gap-body");
  var summary = document.getElementById("gap-summary");
  var rows = [];

  // Same method as dist_profile() in generate.py.
  function profile(s) {
    var l7 = d.lpga["7-iron"][1], p7 = d.pga["7-iron"][1], out = {};
    d.clubs.forEach(function (c) {
      var l = d.lpga[c][1], p = d.pga[c][1];
      if (s <= l7) out[c] = l * s / l7;
      else if (s >= p7) out[c] = p * s / p7;
      else out[c] = l + (s - l7) / (p7 - l7) * (p - l);
    });
    d.wedges.forEach(function (w) { out[w[0]] = out.PW * w[1]; });
    return out;
  }

  function build() {
    var names = d.clubs.concat(d.wedges.map(function (w) { return w[0]; }));
    body.innerHTML = "";
    rows = names.map(function (name, i) {
      var tr = document.createElement("tr");
      var id = "gap-c" + i;
      tr.innerHTML =
        '<td><input type="checkbox"' + (name === "4-iron" ? "" : " checked") +
        ' aria-label="' + name + ' in bag"></td>' +
        '<th scope="row"><label for="' + id + '">' + name + "</label></th>" +
        '<td><input type="number" id="' + id + '" min="0" max="400" step="1" inputmode="numeric"></td>' +
        '<td class="gap"></td><td class="verdict"></td>';
      body.appendChild(tr);
      var r = {name: name, tr: tr,
               box: tr.querySelector("input[type=checkbox]"),
               inp: tr.querySelector("input[type=number]")};
      r.box.addEventListener("change", update);
      r.inp.addEventListener("input", update);
      return r;
    });
  }

  function fill() {
    var s = parseFloat(seven.value);
    if (!(s > 0)) return;
    var p = profile(s);
    rows.forEach(function (r) { r.inp.value = Math.round(p[r.name]); });
    update();
  }

  function update() {
    var inBag = rows.filter(function (r) {
      r.tr.classList.toggle("off", !r.box.checked);
      r.tr.querySelector(".gap").textContent = "";
      var v = r.tr.querySelector(".verdict");
      v.textContent = ""; v.className = "verdict";
      return r.box.checked && parseFloat(r.inp.value) > 0;
    }).sort(function (a, b) { return b.inp.value - a.inp.value; });
    var gaps = 0, overlaps = 0;
    inBag.forEach(function (r, i) {
      var next = inBag[i + 1];
      if (!next) return;
      var g = Math.round(r.inp.value - next.inp.value);
      var v = r.tr.querySelector(".verdict");
      r.tr.querySelector(".gap").innerHTML = g + " yd" +
        '<span class="gap-to"> to ' + next.name + "</span>";
      // Driver to the next wood is a tee-shot gap: 20-30 yd there is normal.
      var limit = r.name === "Driver" ? 35 : 20;
      if (g >= limit) {
        gaps++;
        v.textContent = "Gap: add a club near " +
          Math.round((+r.inp.value + +next.inp.value) / 2) + " yd";
        v.classList.add("verdict-gap");
      } else if (g < 7) {
        overlaps++;
        v.textContent = "Overlap";
        v.classList.add("verdict-overlap");
      } else {
        v.textContent = "Good";
        v.classList.add("verdict-ok");
      }
    });
    var n = rows.filter(function (r) { return r.box.checked; }).length;
    var parts = [n + " clubs ticked (plus a putter = " + (n + 1) + ")"];
    if (n + 1 > 14) parts.push("over the 14-club limit by " + (n + 1 - 14));
    parts.push(gaps ? gaps + " gap" + (gaps > 1 ? "s" : "") + " to fill" : "no gaps to fill");
    parts.push(overlaps ? overlaps + " overlap" + (overlaps > 1 ? "s" : "") : "no overlaps");
    summary.textContent = parts.join(" · ") + ".";
  }

  build();
  document.getElementById("gap-fill").addEventListener("click", fill);
  seven.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); fill(); }
  });
  fill();
})();

/* grip size calculator */
(function () {
  "use strict";
  var tool = document.getElementById("grip-tool");
  if (!tool) return;
  var sizes = JSON.parse(tool.getAttribute("data-grips"));
  var len = document.getElementById("grip-len");
  var unit = document.getElementById("grip-unit");
  var out = document.getElementById("grip-result");

  function update() {
    var v = parseFloat(len.value);
    if (!(v > 0)) { out.textContent = "Enter your hand length."; return; }
    var inches = unit.value === "cm" ? v / 2.54 : v;
    // Bands are published to 0.1": round first so 7.55" lands in a band.
    var r = Math.round(inches * 10) / 10, pick = sizes[sizes.length - 1];
    for (var i = 0; i < sizes.length; i++) {
      var hi = sizes[i][2];
      if (hi === null || r <= hi) { pick = sizes[i]; break; }
    }
    if (r < 5) pick = sizes[0];
    out.innerHTML = "A " + (unit.value === "cm" ? v + " cm (" + r.toFixed(1) + "″)" : r.toFixed(1) + "″") +
      " hand fits " + (pick[0] === "Undersize" ? "an" : "a") +
      " <strong>" + pick[0].toLowerCase() + "</strong> grip.";
  }
  len.addEventListener("input", update);
  unit.addEventListener("change", function () {
    var v = parseFloat(len.value);
    if (v > 0) len.value = unit.value === "cm" ? (v * 2.54).toFixed(1) : (v / 2.54).toFixed(1);
    update();
  });
  update();
})();

/* shaft flex calculator */
(function () {
  "use strict";
  var tool = document.getElementById("flex-tool");
  if (!tool) return;
  var bands = JSON.parse(tool.getAttribute("data-flex"));
  var k = parseFloat(tool.getAttribute("data-k"));
  var val = document.getElementById("flex-val");
  var mode = document.getElementById("flex-mode");
  var out = document.getElementById("flex-result");

  function update() {
    var v = parseFloat(val.value);
    if (!(v > 0)) { out.textContent = "Enter a number."; return; }
    var mph = mode.value === "yd" ? v / k : v, s = Math.round(mph), pick = bands[bands.length - 1];
    // A band runs up to the next band's lower bound ("under 72" is L, 72 is A).
    for (var i = 0; i < bands.length - 1; i++) {
      if (s < bands[i + 1][2]) { pick = bands[i]; break; }
    }
    var lead = mode.value === "yd" ? v + " yards of carry (about " + s + " mph)" : s + " mph";
    out.innerHTML = lead + " points to " + (pick[0] === "X" ? "an" : "a") +
      " <strong>" + pick[1].toLowerCase() +
      " (" + pick[0] + ")</strong> flex.";
  }
  val.addEventListener("input", update);
  mode.addEventListener("change", function () {
    var v = parseFloat(val.value);
    if (v > 0) val.value = Math.round(mode.value === "yd" ? v * k : v / k);
    update();
  });
  update();
})();
