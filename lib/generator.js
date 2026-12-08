// Synthetic data generator.
// Takes the config built by app/page.js (same shape as models/SyntheticData.js)
// and returns rows of generated data plus a CSV / JSON string.

const MAX_SAMPLES = 100000;

// ---------- random helpers ----------
function randNormal() {
  // Box-Muller
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function randExp(scale) {
  let u = 0;
  while (u === 0) u = Math.random();
  return -Math.log(u) * scale;
}

const clip = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// ---------- parsing ----------
// "18-60" -> range, "50000" -> mean, "" -> nothing
function parseSpec(feature) {
  const raw = String(feature.range_or_mean ?? "").trim();
  const stdRaw = parseFloat(feature.std_dev);
  const std = Number.isFinite(stdRaw) && stdRaw > 0 ? stdRaw : null;

  const rangeMatch = raw.match(/^(-?\d*\.?\d+)\s*(?:-|to|,|:)\s*(-?\d*\.?\d+)$/i);
  if (rangeMatch) {
    let lo = parseFloat(rangeMatch[1]);
    let hi = parseFloat(rangeMatch[2]);
    if (lo > hi) [lo, hi] = [hi, lo];
    return {
      lo,
      hi,
      mean: (lo + hi) / 2,
      std: std ?? ((hi - lo) / 6 || 1),
      hasRange: true,
    };
  }

  const mean = parseFloat(raw);
  if (Number.isFinite(mean)) {
    const s = std ?? (Math.abs(mean) * 0.1 || 1);
    return { mean, std: s, lo: -Infinity, hi: Infinity, hasRange: false };
  }

  // nothing usable: default to 0-100
  return { lo: 0, hi: 100, mean: 50, std: std ?? 100 / 6, hasRange: true };
}

// "70:30" -> 0.7, "0.8" -> 0.8, "80" -> 0.8, "" -> 0.8
function parseLinearity(ratio) {
  const raw = String(ratio ?? "").trim();
  if (!raw) return 0.8;
  const parts = raw.split(/[:/]/).map(parseFloat);
  if (parts.length === 2 && parts.every(Number.isFinite) && parts[0] + parts[1] > 0) {
    return clip(parts[0] / (parts[0] + parts[1]), 0, 1);
  }
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return 0.8;
  return clip(n > 1 ? n / 100 : n, 0, 1);
}

// ---------- feature generation ----------
function generateNumeric(spec, distribution, n) {
  const { lo, hi, mean, std, hasRange } = spec;
  const values = new Array(n);
  const dist = (distribution || "gaussian").toLowerCase();

  switch (dist) {
    case "uniform": {
      const a = hasRange ? lo : mean - Math.sqrt(3) * std;
      const b = hasRange ? hi : mean + Math.sqrt(3) * std;
      for (let i = 0; i < n; i++) values[i] = a + Math.random() * (b - a);
      break;
    }
    case "exponential": {
      if (hasRange) {
        const scale = (hi - lo) / 4 || 1;
        for (let i = 0; i < n; i++) values[i] = clip(lo + randExp(scale), lo, hi);
      } else {
        // shifted exponential with the requested mean and std
        const loc = mean - std;
        for (let i = 0; i < n; i++) values[i] = loc + randExp(std);
      }
      break;
    }
    case "linear": {
      // evenly spaced trend across the rows, with a little noise
      const a = hasRange ? lo : mean - Math.sqrt(3) * std;
      const b = hasRange ? hi : mean + Math.sqrt(3) * std;
      const noise = (b - a) * 0.02;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0.5 : i / (n - 1);
        values[i] = a + t * (b - a) + noise * randNormal();
        if (hasRange) values[i] = clip(values[i], lo, hi);
      }
      break;
    }
    case "gaussian":
    case "normal":
    default: {
      for (let i = 0; i < n; i++) {
        let x = mean + std * randNormal();
        if (hasRange) x = clip(x, lo, hi);
        values[i] = x;
      }
    }
  }
  return values;
}

function finalizeNumber(x, datatype) {
  return datatype === "integer" ? Math.round(x) : Math.round(x * 100) / 100;
}

function generateFeature(feature, distribution, n) {
  const datatype = (feature.datatype || "float").toLowerCase();

  if (datatype === "string") {
    const raw = String(feature.range_or_mean ?? "").trim();
    const cats = raw.includes(",")
      ? raw.split(",").map((s) => s.trim()).filter(Boolean)
      : ["A", "B", "C"].map((c) => `${feature.name || "category"}_${c}`);
    const values = Array.from({ length: n }, () => cats[Math.floor(Math.random() * cats.length)]);
    // numeric code (category index) is used when building targets
    const codes = values.map((v) => cats.indexOf(v));
    return { values, numeric: codes };
  }

  const spec = parseSpec(feature);
  // a feature's own distribution overrides the dataset default
  const raw = generateNumeric(spec, feature.distribution || distribution, n);
  const values = raw.map((x) => finalizeNumber(x, datatype));
  return { values, numeric: values };
}

// ---------- target generation ----------
function standardize(arr) {
  const n = arr.length;
  const mean = arr.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / n) || 1;
  return arr.map((x) => (x - mean) / sd);
}

// Builds a latent score per row from the input features:
// linearity share comes from a weighted sum, the rest from non-linear terms.
function latentScore(zCols, n, linearity) {
  const k = zCols.length;
  if (k === 0) return Array.from({ length: n }, () => randNormal());

  const w = zCols.map(() => Math.random() * 2 - 1 || 0.5);
  const v = zCols.map(() => Math.random() * 2 - 1 || 0.5);

  const lin = new Array(n).fill(0);
  const non = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < k; j++) {
      const z = zCols[j][i];
      lin[i] += w[j] * z;
      non[i] += v[j] * Math.sin(1.5 * z) + 0.3 * v[j] * z * z;
    }
    if (k > 1) non[i] += zCols[0][i] * zCols[1][i] * 0.5; // interaction term
  }

  const linZ = standardize(lin);
  const nonZ = standardize(non);
  return linZ.map((x, i) => linearity * x + (1 - linearity) * nonZ[i] + 0.1 * randNormal());
}

function scaleTarget(score, feature) {
  const datatype = (feature.datatype || "float").toLowerCase();
  const spec = parseSpec(feature);
  const z = standardize(score);
  return z.map((x) => {
    let y = spec.mean + spec.std * x;
    if (spec.hasRange) y = clip(y, spec.lo, spec.hi);
    return finalizeNumber(y, datatype === "string" ? "float" : datatype);
  });
}

function assignClasses(score, classes) {
  // split rows into equal-sized groups by score rank
  const order = score.map((s, i) => [s, i]).sort((a, b) => a[0] - b[0]);
  const labels = new Array(score.length);
  order.forEach(([, idx], rank) => {
    const c = Math.min(classes.length - 1, Math.floor((rank / score.length) * classes.length));
    labels[idx] = classes[c];
  });
  return labels;
}

// ---------- output ----------
function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCSV(columns, rows) {
  const lines = [columns.map(csvEscape).join(",")];
  for (const row of rows) lines.push(columns.map((c) => csvEscape(row[c])).join(","));
  return lines.join("\n") + "\n";
}

// ---------- main ----------
export function generateSyntheticData(config) {
  const data = config?.data ?? {};
  const target = config?.target ?? {};

  const n = parseInt(data.num_samples, 10);
  if (!Number.isFinite(n) || n < 1) throw new Error("num_samples must be a positive number");
  if (n > MAX_SAMPLES) throw new Error(`num_samples must be at most ${MAX_SAMPLES}`);

  const features = (data.features ?? []).filter((f) => f && f.name);
  if (!features.length) throw new Error("At least one feature with a name is required");

  const distribution = data.distribution || "gaussian";
  const linearity = parseLinearity(data.linearity_ratio);

  const columns = {};
  const numericCols = [];
  features.forEach((f) => {
    const { values, numeric } = generateFeature(f, distribution, n);
    columns[f.name] = values;
    numericCols.push(numeric);
  });

  const zCols = numericCols.map(standardize);

  if (data.type === "labeled") {
    if (target.type === "classification") {
      const classes = (target.classes ?? []).map((c) => String(c).trim()).filter(Boolean);
      const labels = classes.length ? classes : ["0", "1"];
      const named = (target.features ?? []).find((f) => f && f.name);
      columns[named ? named.name : "class"] = assignClasses(latentScore(zCols, n, linearity), labels);
    } else {
      const targets = (target.features ?? []).filter((f) => f && f.name);
      const list = targets.length ? targets : [{ name: "target", datatype: "float", range_or_mean: "", std_dev: "" }];
      list.forEach((t) => {
        columns[t.name] = scaleTarget(latentScore(zCols, n, linearity), t);
      });
    }
  }

  const names = Object.keys(columns);
  const rows = Array.from({ length: n }, (_, i) => {
    const row = {};
    names.forEach((c) => (row[c] = columns[c][i]));
    return row;
  });

  const format = (data.output_format || "csv").toLowerCase();
  const file = format === "json" ? JSON.stringify(rows, null, 2) : toCSV(names, rows);

  return { rows, columns: names, file, format };
}
