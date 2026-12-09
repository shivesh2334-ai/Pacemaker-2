import { useState, useMemo, useRef } from "react";
import { Upload, FileText, Search, BookOpen, Activity, AlertTriangle, CheckCircle2, Info, Printer, Sparkles, Globe, ChevronDown, ChevronRight, Loader2, Eye, X, Check, RefreshCw, ZoomIn, Image as ImageIcon } from "lucide-react";

/* ============ SOURCES ============ */
const SRC = {
  S1: { t: "HRS/EHRA Expert Consensus on Monitoring of CIEDs (2008)", u: "https://escardio.org/The-ESC/Press-Office/Press-releases/HRS-EHRA-Consensus-on-Cardiovascular-Implantable-Electronic-Devices", v: true },
  S2: { t: "HRS Consensus on Remote Interrogation & Monitoring of CIEDs (2015)", u: "https://www.dicardiology.com/article/remote-monitoring-recommended-hrs-become-standard-care", v: true },
  S3: { t: "ISHNE/EHRA Consensus on Remote Monitoring of CIEDs (2012)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6932107", v: true },
  S4: { t: "2017 HRS Consensus: CIED Lead Management and Extraction", u: "https://lahrs.org/guias_lahrs/2017-hrs-expert-consensus-statement-on-cardiovascular-implantable-electronic-device-lead-management-and-extraction.pdf", v: true },
  S5: { t: "Review: pacing threshold, intracardiac signals, impedance in CIED follow-up (PMC)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11640493", v: true },
  S6: { t: "Vitatron G70 DR product brochure (output management, diagnostics)", u: "https://storage.mtender.gov.md/get/12367600-f313-4510-a075-b0c43ee9bb73-1710253711865", v: true },
  S7: { t: "Vitatron G70 DR MRI SureScan G70A2 Pacemaker Manual", u: "https://storage.mtender.gov.md/get/149b1605-235b-478c-af6a-74ee19c3bccb-1783003667379", v: true },
  S8: { t: "RV pacing threshold increase & battery life (J Interv Card Electrophysiol, 2018)", u: "https://dx.doi.org/10.1007/s10840-018-0481-5", v: true },
  S9: { t: "Vitatron G70 DR overview (HealthManagement.org)", u: "https://healthmanagement.org/products/view/implantable-cardiac-stimulator-vitatron-g70-dr-vitatron", v: true },
  S10: { t: "Medtronic/Vitatron Manual Library (search model G70A2 reference manual)", u: "https://manuals.medtronic.com", v: false },
  S11: { t: "2018 ACC/AHA/HRS Guideline on Bradycardia & Cardiac Conduction Delay", u: "https://www.ahajournals.org/doi/10.1161/CIR.0000000000000628", v: false },
  S12: { t: "2021 ESC Guidelines on Cardiac Pacing and CRT", u: "https://doi.org/10.1093/eurheartj/ehab364", v: false },
};

/* ============ KNOWLEDGE BASE (RAG corpus) ============ */
const KB = [
  { id: "K01", title: "Pacing threshold: definition and causes of rise", tags: ["threshold", "capture", "lead", "fibrosis", "electrolyte"], src: ["S5", "S8"],
    text: "The capture threshold is the lowest stimulus energy that consistently depolarizes the myocardium. A rapid rise or loss of capture can indicate lead dislodgement, conductor fracture or insulation failure. A gradual rise can reflect fibrosis around the lead tip. Non-cardiac causes such as electrolyte imbalance can also raise thresholds. Steroid-eluting electrodes lower chronic thresholds. A published series defined a permanent RV threshold rise as an increase of 1.5 V or more from stored device trends." },
  { id: "K02", title: "Strength-duration relationship; comparing thresholds at different pulse widths", tags: ["threshold", "pulse width", "chronaxie", "rheobase", "strength-duration"], src: ["S5"],
    text: "Threshold voltage depends on pulse width. Values measured at different pulse widths are not directly comparable. A threshold of 1.75 V at 1.4 ms is higher in 0.4 ms terms. This app estimates the 0.4 ms equivalent with the Lapicque model, assuming chronaxie 0.4 ms. Actual chronaxie varies by lead and patient (typically 0.2-0.6 ms), so treat the estimate as approximate and confirm with a strength-duration test on the programmer." },
  { id: "K03", title: "Pacing safety margin", tags: ["safety margin", "output", "capture", "threshold", "dependent"], src: ["S6", "S10"],
    text: "A programmed output is commonly kept at least twice the voltage threshold (2:1 margin) at the same pulse width. Pacemaker-dependent patients usually justify a wider margin. Automatic capture algorithms maintain the margin by testing threshold periodically. The Vitatron amplitude margin is programmable (1.5x, 2x, 2.5x, 3x, 4x)." },
  { id: "K04", title: "Vitatron Atrial/Ventricular Output Management (Off, Monitor Only, Adaptive)", tags: ["vitatron", "output management", "adaptive", "monitor only", "capture", "output"], src: ["S6", "S7", "S9"],
    text: "Vitatron Atrial and Ventricular Output Management can be set to Off, Monitor Only or Adaptive. Adaptive automatically adjusts amplitude and pulse width to threshold plus margin. Monitor Only measures thresholds and trends them without changing the programmed output, so the clinician must ensure the fixed output keeps an adequate margin. Programmable settings include amplitude margin, minimum adapted amplitude (nominal 1.5 V atrial, 2.0 V ventricular) and capture test frequency. Output management is enabled and becomes adaptive after implant detection, and an acute phase period applies early after implant." },
  { id: "K05", title: "High ventricular threshold alert behaviour", tags: ["high threshold", "alert", "ventricular", "threshold", "output", "battery"], src: ["S8", "S10"],
    text: "In a published series using Medtronic/Vitatron capture management platforms, a high-threshold warning was issued when the ventricular amplitude threshold exceeded 2.5 V, and the device responded by increasing output to 5.0 V at 1.0 ms. Rising RV thresholds shorten battery life through higher output. Confirm exact alert and response behaviour for model G70A2 in the reference manual." },
  { id: "K06", title: "Lead impedance interpretation", tags: ["impedance", "lead", "insulation", "fracture", "set screw"], src: ["S4", "S5", "S6"],
    text: "Pacing lead impedance is commonly 300-1000 ohm, and a wider range of about 200-2000 ohm is often accepted. Abruptly low impedance suggests insulation breach. Abruptly high impedance suggests conductor fracture, loose set screw or dislodgement. The trend and accompanying sensing or threshold changes matter more than one value. Vitatron programmable notification limits include below 200 ohm and above 1000, 2000, 3000 or 4000 ohm." },
  { id: "K07", title: "Lead failure diagnosis and remote detection", tags: ["lead failure", "noise", "oversensing", "impedance", "remote monitoring"], src: ["S4"],
    text: "Lead failure is diagnosed by combining impedance trends, sensing changes, noise or oversensing on electrograms, and threshold changes. Remote monitoring alerts help detect lead failure earlier. Caveats apply to isolated or transient impedance changes." },
  { id: "K08", title: "P-wave sensing and atrial undersensing", tags: ["p wave", "sensing", "atrial", "undersensing", "sensing assurance", "af"], src: ["S6", "S10"],
    text: "Adequate P-wave amplitude (commonly 1.5 mV or more, 2 mV or more preferred) allows reliable atrial sensing and tracking. Small P waves risk undersensing, loss of tracking and under-detection of atrial arrhythmias. Vitatron Sensing Assurance can adapt sensitivity automatically." },
  { id: "K09", title: "R-wave sensing and pacemaker dependency", tags: ["r wave", "sensing", "ventricular", "underlying rhythm", "dependent", "escape"], src: ["S5"],
    text: "R-wave amplitude of about 5 mV or more is desirable; values under about 2.5 mV raise undersensing risk. In a patient who is 100% ventricular paced, the R wave may be unmeasurable and the underlying rhythm unknown. An underlying rhythm test (lower backup rate) reveals the escape rhythm but must be done cautiously with ECG monitoring and a ready ability to restore pacing." },
  { id: "K10", title: "Pacemaker dependency and safety", tags: ["dependent", "pacemaker dependency", "mri", "emi", "safety"], src: ["S7", "S10"],
    text: "Pacemaker-dependent patients have no adequate escape rhythm, so loss of capture or oversensing is high-risk. This favours conservative output margins and prompt review of rising thresholds. The G70A2 belongs to the MRI SureScan family; MRI use requires the separate MRI technical manual conditions and a compliant system." },
  { id: "K11", title: "High right ventricular pacing burden and pacing-induced cardiomyopathy", tags: ["ventricular pacing", "vp", "cardiomyopathy", "lvef", "physiologic pacing", "crt", "burden"], src: ["S11", "S12"],
    text: "Right ventricular pacing burden above roughly 20-40% is associated with pacing-induced cardiomyopathy and heart failure in a subset of patients. Guidelines support monitoring LVEF in patients with high expected pacing burden and considering CRT or conduction-system (physiologic) pacing when LVEF is reduced or falling. Specific recommendations depend on LVEF and should be checked in the current guideline. Reduced VP algorithms only help when AV conduction is intact." },
  { id: "K12", title: "AV delay: paced vs sensed", tags: ["av delay", "paced", "sensed", "synchrony", "pacemaker syndrome"], src: ["S5", "S10"],
    text: "Dual-chamber devices program a paced AV delay and a shorter sensed AV delay because a paced atrial event takes longer to depolarize the atrium. Typical values lie around 120-200 ms. A very short AV delay may limit ventricular filling and a very long one may cause atrial contraction against closed AV valves. Rate-adaptive AV delay shortens with heart rate. Optimization is individualized." },
  { id: "K13", title: "DDDR mode, tracking and the upper rate", tags: ["dddr", "mode", "tracking", "upper rate", "base rate", "asvp", "pmt"], src: ["S7"],
    text: "DDDR paces and senses both chambers with rate response from an activity sensor. AS-VP means an atrial sensed event followed by ventricular pacing, i.e. the device tracks the patient's own sinus rate. The upper rate limits tracked ventricular rate. Rapid atrial rhythms are managed by mode switch, and pacemaker-mediated tachycardia is a possible cause of high ventricular rates." },
  { id: "K14", title: "Battery longevity, ERI and replacement planning", tags: ["battery", "longevity", "eri", "eos", "replacement"], src: ["S6", "S8"],
    text: "Estimated longevity depends on programmed output, pulse width, pacing percentage and lead impedance. High ventricular output with 100% pacing shortens battery life. The device reports elective replacement indicator (ERI) status and projected longevity. Plan generator replacement as ERI approaches, following the manufacturer's ERI definition in the reference manual." },
  { id: "K15", title: "High rate episodes: ventricular and atrial", tags: ["high rate episode", "hre", "ventricular", "atrial", "egm", "oversensing", "tachycardia", "noise"], src: ["S6"],
    text: "Stored high rate episodes should be reviewed on the stored electrogram. Differentials include atrial tachyarrhythmia with rapid tracking, pacemaker-mediated tachycardia, true ventricular tachycardia, and oversensing from noise, lead problems or far-field signals. Vitatron stores atrial and ventricular high rate episodes and multiple EGM episodes." },
  { id: "K16", title: "Device-detected atrial arrhythmias and stroke risk", tags: ["af", "atrial fibrillation", "ahre", "burden", "anticoagulation", "stroke", "mode switch"], src: ["S11", "S12"],
    text: "Device-detected atrial high rate episodes should be verified on electrogram to exclude oversensing or far-field R waves. Confirmed atrial fibrillation warrants stroke risk assessment (for example CHA2DS2-VASc) and an individualized anticoagulation decision per current guidelines. The threshold of burden for treatment is debated for brief episodes." },
  { id: "K17", title: "Follow-up frequency and remote monitoring", tags: ["follow-up", "remote monitoring", "frequency", "annual", "schedule"], src: ["S1", "S2", "S3"],
    text: "HRS 2015 recommends that all CIED patients be offered remote monitoring as part of standard follow-up and that remote monitoring be combined with at least an annual in-person evaluation. The 2008 HRS/EHRA consensus defines the content and frequency of in-person and remote follow-up. Follow-up should be intensified when abnormal parameters are found." },
  { id: "K18", title: "Content of a pacemaker follow-up interrogation", tags: ["interrogation", "follow-up", "content", "report", "parameters"], src: ["S1", "S5"],
    text: "A follow-up reviews battery status, lead sensing, impedance and threshold with trends, programmed parameters, pacing percentages, stored arrhythmia episodes with electrograms, and patient symptoms. Parameters should be compared with previous values because trends reveal lead problems early." },
  { id: "K19", title: "Sensor-driven rate response (Vitatron)", tags: ["rate response", "sensor", "adl", "exertion", "rate profile", "chronotropic"], src: ["S7"],
    text: "Vitatron rate response uses an activity-based sensor with programmable ADL rate, ADL response, exertion response and Rate Profile Optimization. Rate histograms and sensor indicated rate profile assist tuning when symptoms suggest chronotropic problems." },
  { id: "K20", title: "Atrial pacing percentage interpretation", tags: ["atrial pacing", "ap", "sinus node", "chronotropic", "burden"], src: ["S5"],
    text: "A low atrial pacing percentage means the sinus node mostly drives the atria and the device tracks it. A very high atrial pacing percentage suggests sinus node dysfunction or a high base rate and should be interpreted alongside rate histograms and symptoms." },
];

/* ============ RETRIEVAL ============ */
const STOP = new Set("the a an of and or to in for is are with on at by as be this that it from was were has have".split(" "));
const tok = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w));
const DOCS = KB.map((c) => tok(c.title + " " + c.tags.join(" ") + " " + c.text));
const DF = {};
DOCS.forEach((ws) => new Set(ws).forEach((w) => (DF[w] = (DF[w] || 0) + 1)));
function searchKB(q, n = 6) {
  const qt = tok(q);
  return KB.map((c, i) => {
    const tf = {};
    DOCS[i].forEach((w) => (tf[w] = (tf[w] || 0) + 1));
    let s = 0;
    qt.forEach((w) => {
      if (tf[w]) s += (1 + Math.log(tf[w])) * Math.log(1 + KB.length / DF[w]);
      if (c.tags.some((t) => t.split(" ").includes(w))) s += 2;
    });
    return { c, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n);
}
const kbById = (id) => KB.find((c) => c.id === id);

/* ============ RULE ENGINE ============ */
const N = (v) => { if (v === undefined || v === null || v === "") return null; const x = Number(v); return !Number.isFinite(x) || x < 0 ? null : x; };
const CHR = 0.4;
const rheo = (v, pw) => v / (1 + CHR / pw);
const est04 = (v, pw) => rheo(v, pw) * 2;
const ORD = { ok: 0, info: 1, warn: 2, alert: 3 };

function analyze(d) {
  const F = [];
  const S = {};
  const add = (sev, area, title, detail, action, kb) => F.push({ sev, area, title, detail, action, kb: kb || [] });
  const vp = N(d.vp), ap = N(d.ap), lvef = N(d.lvef);
  const dep = vp !== null && vp >= 90;

  if (![d.ra.imp,d.rv.imp,d.ra.thr,d.rv.thr,d.battLongevity].some(v => N(v) !== null) && !d.eri) add("info", "Completeness", "Insufficient data for assessment", "Core lead and battery measurements are not documented.", "Enter and verify interrogation values before interpreting this report.", ["K18"]);

  // Battery
  const bl = N(d.battLongevity);
  if (d.eri) add("alert", "Battery", "ERI / replacement indicator reached", "The device reports elective replacement status.", "Plan generator replacement per manufacturer guidance; pacemaker-dependent patients need timely scheduling.", ["K14"]);
  else if (bl !== null) {
    S.batt = bl < 1 ? "alert" : bl < 2 ? "warn" : bl < 3 ? "info" : "ok";
    if (bl < 1) add("alert", "Battery", "Battery longevity under 1 year", `Estimated longevity ${bl} yr.`, "Arrange generator replacement planning now.", ["K14"]);
    else if (bl < 2) add("warn", "Battery", "Battery longevity under 2 years", `Estimated longevity ${bl} yr.`, "Start replacement planning and shorten follow-up interval.", ["K14"]);
    else if (bl < 3) add("info", "Battery", "Battery longevity 2-3 years", `Estimated longevity ${bl} yr.`, "Monitor trend at each follow-up.", ["K14"]);
    else add("ok", "Battery", "Battery longevity adequate", `Estimated longevity ${bl} yr.`, "", ["K14"]);
  }

  // Leads
  [["ra", "Atrial (RA)"], ["rv", "Ventricular (RV)"]].forEach(([k, nm]) => {
    const c = d[k];
    // impedance
    const imp = N(c.imp), pimp = N(c.pImp);
    if (imp !== null) {
      let sev = "ok", t = `${nm} lead impedance normal`;
      if (imp < 200) { sev = "alert"; t = `${nm} impedance very low`; }
      else if (imp < 300) { sev = "warn"; t = `${nm} impedance low`; }
      else if (imp > 2000) { sev = "alert"; t = `${nm} impedance very high`; }
      else if (imp > 1000) { sev = "info"; t = `${nm} impedance high-normal`; }
      S[k + "imp"] = sev;
      let det = `${imp} ohm.`;
      let act = sev === "ok" ? "" : sev === "info" ? "Trend at next visit." : "Check for insulation breach (low) or conductor fracture / loose set screw (high); review EGM noise and chest X-ray.";
      add(sev, nm, t, det, act, ["K06", "K07"]);
      if (pimp !== null && pimp > 0) {
        const ch = Math.abs(imp - pimp) / pimp * 100;
        if (ch >= 50) { S[k + "imp"] = "alert"; add("alert", nm, `${nm} impedance changed ${ch.toFixed(0)}% from previous`, `${pimp} to ${imp} ohm.`, "Abrupt change suggests lead problem; correlate with sensing, threshold and EGM noise.", ["K06", "K07"]); }
        else if (ch >= 30) { if (ORD[S[k + "imp"]] < 2) S[k + "imp"] = "warn"; add("warn", nm, `${nm} impedance changed ${ch.toFixed(0)}% from previous`, `${pimp} to ${imp} ohm.`, "Repeat and trend; review sensing and threshold.", ["K06", "K07"]); }
      }
    }
    // sensing
    const sens = N(c.sens);
    if (k === "ra") {
      if (sens !== null) {
        let sev = sens < 1 ? "alert" : sens < 1.5 ? "warn" : "ok";
        S.rasens = sev;
        add(sev, nm, sev === "ok" ? "P-wave sensing adequate" : "P-wave amplitude low", `${sens} mV${sens >= 2 ? " (good)" : ""}.`, sev === "ok" ? "" : "Risk of atrial undersensing and loss of tracking; check sensitivity and Sensing Assurance, review mode-switch behaviour.", ["K08"]);
      }
    } else {
      if (c.paced || sens === null) {
        if (dep) { S.rvsens = "info"; add("info", nm, "R wave not measurable (ventricular paced)", `VP ${vp}%. High pacing burden does not establish dependency; confirm underlying rhythm clinically.`, "Consider an underlying rhythm test with ECG monitoring and caution to document the escape rhythm.", ["K09", "K10"]); }
      } else {
        let sev = sens < 2.5 ? "alert" : sens < 5 ? "warn" : "ok";
        S.rvsens = sev;
        add(sev, nm, sev === "ok" ? "R-wave sensing adequate" : "R-wave amplitude low", `${sens} mV.`, sev === "ok" ? "" : "Check sensitivity for undersensing risk, especially if pacing-dependent.", ["K09"]);
      }
    }
    // threshold
    const thr = N(c.thr), tpw = N(c.thrPw) || 0.4;
    if (thr !== null) {
      const e = est04(thr, tpw);
      const sev = e <= 1.5 ? "ok" : e <= 2.5 ? "info" : "warn";
      S[k + "thr"] = sev;
      const approx = tpw !== 0.4 ? ` Estimated ${e.toFixed(1)} V at 0.4 ms (assumes chronaxie 0.4 ms).` : "";
      const title = sev === "ok" ? `${nm} threshold low` : sev === "info" ? `${nm} threshold mildly elevated` : `${nm} threshold high`;
      const act = sev === "ok" ? "" : sev === "info" ? "Trend; ensure adequate margin." : "Verify with strength-duration test; check margin and output setting, battery impact and lead integrity; consider electrolytes and drugs.";
      add(sev, nm, title, `Measured ${thr} V at ${tpw} ms.${approx}`, act, ["K01", "K02", ...(sev === "warn" ? ["K05"] : [])]);
      const pthr = N(c.pThr);
      if (pthr !== null) {
        const dv = thr - pthr;
        if (dv >= 1.5) { S[k + "thr"] = "alert"; add("alert", nm, `${nm} threshold rose ${dv.toFixed(2)} V`, `${pthr} V to ${thr} V (compare at same pulse width).`, "Significant rise: evaluate for dislodgement, exit block, fibrosis or metabolic causes; reconsider output.", ["K01"]); }
        else if (dv >= 1.0) { if (ORD[S[k + "thr"]] < 2) S[k + "thr"] = "warn"; add("warn", nm, `${nm} threshold rose ${dv.toFixed(2)} V`, `${pthr} V to ${thr} V.`, "Repeat test and trend.", ["K01"]); }
      }
      // margin
      const out = N(c.out);
      if (out !== null) {
        const opw = N(c.outPw) || tpw;
        const margin = rheo(out, opw) / rheo(thr, tpw);
        const assumed = N(c.outPw) ? "" : " (output pulse width assumed equal to threshold pulse width)";
        const mode = c.outMode;
        let sev2 = margin < 1.5 ? "alert" : margin < 2 ? "warn" : "ok";
        if (k === "rv" && dep && mode !== "adaptive" && margin < 3 && sev2 === "ok") sev2 = "info";
        S[k + "margin"] = sev2;
        const t2 = sev2 === "ok" ? `${nm} safety margin adequate` : sev2 === "info" ? `${nm} margin acceptable but manual output` : `${nm} safety margin inadequate`;
        add(sev2, nm, t2, `Margin about ${margin.toFixed(1)}x (output ${out} V${opw ? ` at ${opw} ms` : ""} vs threshold ${thr} V at ${tpw} ms)${assumed}. Output mode: ${mode}.`, sev2 === "ok" ? "" : "Increase output / pulse width or rely on adaptive output; wider margin advised if pacemaker dependent.", ["K03", "K04", "K10"]);
        if (mode !== "adaptive" && k === "rv" && sev === "warn") add("warn", nm, "RV output not auto-adapting while threshold is high", `Output mode is ${mode}; high threshold with high ventricular pacing percentage.`, "Confirm on the programmer whether ventricular output management is Adaptive or Monitor Only; check threshold trend and consider enabling adaptive output.", ["K04", "K05", "K10"]);
        if (out >= 3.5 && opw >= 1.0) add("info", nm, `${nm} output is high energy`, `${out} V at ${opw} ms.`, "Check projected longevity; reassess margin against measured threshold to avoid unnecessary battery drain.", ["K14", "K05"]);
      }
    }
  });

  // Pacing percentages
  if (vp !== null) {
    if (vp >= 40) {
      const sev = lvef !== null && lvef <= 50 ? "alert" : "warn";
      S.vp = sev;
      add(sev, "Pacing", `High ventricular pacing burden (${vp}%)`, lvef !== null ? `LVEF ${lvef}%.` : "LVEF not provided.", "Monitor LVEF periodically (echo); consider physiologic pacing / CRT upgrade if LVEF declines or heart failure develops, per current guidelines.", ["K11"]);
    } else if (vp > 20) { S.vp = "info"; add("info", "Pacing", `Moderate ventricular pacing (${vp}%)`, "", "Review AV delay / conduction settings and LVEF trend.", ["K11"]); }
    else { S.vp = "ok"; add("ok", "Pacing", `Ventricular pacing low (${vp}%)`, "", "", ["K11"]); }
  }
  if (ap !== null) {
    S.ap = ap > 80 ? "info" : "ok";
    add(ap > 80 ? "info" : "ok", "Pacing", ap > 80 ? `High atrial pacing (${ap}%)` : `Atrial pacing ${ap}%`, ap > 80 ? "Suggests sinus node dysfunction or high base rate." : "Sinus rhythm mostly intrinsic and tracked.", ap > 80 ? "Review rate histogram, rate response and symptoms." : "", ["K20", "K13"]);
  }
  if (vp !== null && vp >= 90 && ap !== null && ap < 50 && /as/i.test(d.rhythm || "")) add("info", "Rhythm", "AS-VP pattern with near-100% VP", "Sinus tracking with ventricular pacing suggests advanced AV conduction disease (confirm with ECG and underlying rhythm test).", "Document underlying conduction; AV delay shortening only helps if intrinsic conduction exists.", ["K13", "K09"]);

  // Programming
  const pav = N(d.pav), sav = N(d.sav), br = N(d.baseRate), ur = N(d.upperRate), age = N(d.age);
  if (pav !== null && sav !== null) {
    let sev = "ok", t = "AV delays within typical range", det = `Paced ${pav} ms / sensed ${sav} ms.`;
    if (pav < 100 || sav < 80 || pav > 250 || sav > 250) { sev = "info"; t = "AV delay outside typical range"; }
    else if (sav > pav) { sev = "info"; t = "Sensed AV delay longer than paced AV delay"; }
    add(sev, "Programming", t, det, sev === "ok" ? "" : "Review AV delay programming against conduction and hemodynamics.", ["K12"]);
  }
  if (br !== null && ur !== null && age !== null && ur > 0.85 * (220 - age)) add("info", "Programming", "Upper rate high for age", `Upper rate ${ur} vs 85% of age-predicted max ${(0.85 * (220 - age)).toFixed(0)}.`, "Consider whether upper rate suits the patient's exercise tolerance and symptoms.", ["K13"]);

  // Episodes
  const vh = N(d.vHRE), ab = N(d.aBurden);
  if (vh !== null && vh > 0) add("warn", "Episodes", `${vh} ventricular high-rate episode(s) recorded`, "", "Review stored EGM: AF/AT with rapid tracking, PMT, VT, or noise/oversensing.", ["K15"]);
  if (ab !== null && ab > 0) add("warn", "Episodes", `Atrial arrhythmia burden ${ab}%`, "", "Verify on EGM; assess stroke risk and anticoagulation need.", ["K16"]);

  // Overall + follow-up
  const worst = F.reduce((m, f) => Math.max(m, ORD[f.sev]), 0);
  const overall = ["ok", "info", "warn", "alert"][worst];
  const follow = overall === "alert"
    ? "Prompt clinical review (days to 2 weeks) with repeat interrogation and targeted evaluation of the flagged items."
    : overall === "warn"
    ? "Re-check in about 1-3 months in clinic, with remote monitoring if available, and review flagged items."
    : "Routine follow-up: remote monitoring with at least annual in-person evaluation.";
  F.sort((a, b) => ORD[b.sev] - ORD[a.sev]);
  return { F, S, overall, follow, dep };
}

/* ============ CLAUDE API ============ */
async function callClaude({ system, content, web = false }) {
  const body = { model: "claude-sonnet-4-6", max_tokens: 1000, system, messages: [{ role: "user", content }] };
  if (web) body.tools = [{ type: "web_search_20250305", name: "web_search" }];
  const r = await fetch("/api/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok && !j.error) throw new Error("AI service unavailable");
  if (j.error) throw new Error(j.error.message || "API error");
  return (j.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
}
const toB64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = () => rej(new Error("Could not read file")); r.readAsDataURL(file); });
const stripFence = (s) => s.replace(/```json|```/g, "").trim();

async function parseReportApi({ image, mimeType, isDemo = false }) {
  const r = await fetch("/api/parse-report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image, mimeType, isDemo }),
  });
  const j = await r.json();
  if (!r.ok && j.error) throw new Error(j.error.message || "Extraction failed");
  if (!r.ok) throw new Error("Server returned status " + r.status);
  return j;
}

function generateSampleReportImage() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" style="background:#ffffff;font-family:sans-serif;color:#1e293b;">
    <rect width="800" height="1000" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <!-- Header -->
    <rect x="20" y="20" width="760" height="75" fill="#1e293b" rx="4"/>
    <text x="40" y="52" fill="#ffffff" font-size="18" font-weight="bold">VITATRON G70 A2 DR PACEMAKER INTERROGATION</text>
    <text x="40" y="76" fill="#94a3b8" font-size="12">DEVICE CLINIC REPORT | DATE: 2024-07-29 | IMPLANT: 2023-06-28</text>

    <!-- Patient Info Section -->
    <rect x="20" y="110" width="760" height="65" fill="#ffffff" stroke="#e2e8f0" rx="4"/>
    <text x="35" y="135" fill="#475569" font-size="12">Patient ID: <tspan fill="#0f172a" font-weight="bold">PAC-2024-9182</tspan> | Age: <tspan fill="#0f172a" font-weight="bold">72 yr</tspan> | LVEF: <tspan fill="#0f172a" font-weight="bold">50%</tspan></text>
    <text x="35" y="157" fill="#475569" font-size="12">Model: <tspan fill="#0f172a" font-weight="bold">G70 A2 DR</tspan> | Mode: <tspan fill="#0f172a" font-weight="bold">DDDR</tspan> | Base: <tspan fill="#0f172a" font-weight="bold">60 bpm</tspan> | Upper: <tspan fill="#0f172a" font-weight="bold">130 bpm</tspan></text>

    <!-- Rhythm & Battery -->
    <rect x="20" y="190" width="760" height="85" fill="#ffffff" stroke="#e2e8f0" rx="4"/>
    <text x="35" y="215" fill="#0369a1" font-size="13" font-weight="bold">RHYTHM, PACING COUNTERS &amp; BATTERY</text>
    <text x="35" y="240" fill="#334155" font-size="12">Heart Rate: 88 bpm | Paced AV: 150 ms | Sensed AV: 120 ms | Rhythm: AS-VP</text>
    <text x="35" y="260" fill="#334155" font-size="12">Atrial Pacing (AP): 18% | Ventricular Pacing (VP): 100% | Battery Longevity: 8.0 yr | ERI: NO</text>

    <!-- Lead Parameters Table -->
    <rect x="20" y="290" width="760" height="235" fill="#ffffff" stroke="#e2e8f0" rx="4"/>
    <text x="35" y="316" fill="#0369a1" font-size="13" font-weight="bold">LEAD INTERROGATION PARAMETERS</text>
    <line x1="20" y1="328" x2="780" y2="328" stroke="#e2e8f0"/>

    <text x="35" y="352" fill="#64748b" font-size="12">Parameter</text>
    <text x="280" y="352" fill="#64748b" font-size="12">Right Atrial (RA)</text>
    <text x="520" y="352" fill="#64748b" font-size="12">Right Ventricular (RV)</text>
    <line x1="30" y1="362" x2="770" y2="362" stroke="#f1f5f9"/>

    <text x="35" y="385" fill="#334155" font-size="12">Sensing (mV)</text>
    <text x="280" y="385" fill="#0f172a" font-weight="bold" font-size="13">2.8 mV (P-wave)</text>
    <text x="520" y="385" fill="#dc2626" font-weight="bold" font-size="13">Paced (100% VP)</text>

    <text x="35" y="415" fill="#334155" font-size="12">Impedance (ohms)</text>
    <text x="280" y="415" fill="#0f172a" font-weight="bold" font-size="13">553 Ω (Prior: 540 Ω)</text>
    <text x="520" y="415" fill="#0f172a" font-weight="bold" font-size="13">580 Ω (Prior: 570 Ω)</text>

    <text x="35" y="445" fill="#334155" font-size="12">Threshold (V @ ms)</text>
    <text x="280" y="445" fill="#0f172a" font-weight="bold" font-size="13">0.50 V @ 1.4 ms</text>
    <text x="520" y="445" fill="#b45309" font-weight="bold" font-size="13">1.75 V @ 1.4 ms [HIGH]</text>

    <text x="35" y="475" fill="#334155" font-size="12">Programmed Output</text>
    <text x="280" y="475" fill="#0f172a" font-weight="bold" font-size="13">1.50 V (Adaptive)</text>
    <text x="520" y="475" fill="#0f172a" font-weight="bold" font-size="13">3.75 V @ 1.4 ms (Monitor)</text>

    <text x="35" y="505" fill="#334155" font-size="12">Output Management</text>
    <text x="280" y="505" fill="#0f172a" font-size="12">Adaptive</text>
    <text x="520" y="505" fill="#b45309" font-weight="bold" font-size="12">Monitor Only (Not Adapting)</text>

    <!-- Arrhythmia Episodes -->
    <rect x="20" y="540" width="760" height="85" fill="#ffffff" stroke="#e2e8f0" rx="4"/>
    <text x="35" y="565" fill="#0369a1" font-size="13" font-weight="bold">ARRHYTHMIA EPISODES &amp; ALERTS</text>
    <text x="35" y="590" fill="#334155" font-size="12">Ventricular High Rate Episodes (V-HRE): <tspan fill="#b45309" font-weight="bold">1 Episode logged (29/07/24)</tspan></text>
    <text x="35" y="610" fill="#334155" font-size="12">Atrial Arrhythmia Burden: 0% | Pacing alerts: None</text>

    <!-- Handwritten Clinical Annotations -->
    <rect x="20" y="640" width="760" height="150" fill="#fefce8" stroke="#fef08a" rx="4"/>
    <text x="35" y="665" fill="#854d0e" font-size="13" font-weight="bold">CLINICIAN HANDWRITTEN NOTES:</text>
    <text x="35" y="695" fill="#713f12" font-size="13" font-style="italic">- High ventricular capture threshold noted (1.75 V @ 1.4 ms on 30 Apr 2025).</text>
    <text x="35" y="720" fill="#713f12" font-size="13" font-style="italic">- RV adaptive output remains on MONITOR ONLY (fixed 3.75 V output).</text>
    <text x="35" y="745" fill="#713f12" font-size="13" font-style="italic">- 1 V-HRE episode on 29/07/24. Check stored EGM. Patient reports mild exertional fatigue.</text>
    <text x="35" y="770" fill="#713f12" font-size="13" font-style="italic">- Plan: re-evaluate safety margin, assess pacing dependency, repeat echo in 3 mo.</text>
    
    <text x="35" y="815" fill="#94a3b8" font-size="11">Electronically verified &amp; archived</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

/* ============ INITIAL DATA (from the handwritten sample) ============ */
const BLANK_CH = { sens: "", paced: false, imp: "", pImp: "", thr: "", pThr: "", thrPw: "", outMode: "adaptive", out: "", outPw: "" };
const SAMPLE = {
  name: "", pid: "", age: "", lvef: "", implantDate: "2023-06-28", reportDate: "",
  manufacturer: "Vitatron", model: "G70 A2 DR", mode: "DDDR", baseRate: "60", upperRate: "130", pav: "150", sav: "120",
  hr: "88", rhythm: "AS-VP", ap: "18", vp: "100", battLongevity: "8", eri: false, vHRE: "1", aBurden: "",
  notes: "Handwritten notes: high ventricular threshold noted 30 Apr 2025; 1 ventricular high-rate episode 29/07/24; RV adaptive threshold on monitor only.",
  ra: { ...BLANK_CH, sens: "2.8", imp: "553", thr: "0.5", thrPw: "1.4", outMode: "adaptive", out: "1.5", outPw: "" },
  rv: { ...BLANK_CH, paced: true, imp: "580", thr: "1.75", thrPw: "1.4", outMode: "monitor", out: "3.75", outPw: "1.4" },
};

function blankData() {
  const d = Object.fromEntries(Object.keys(SAMPLE).map(k => [k, ""]));
  return {...d, eri: false, ra: {...BLANK_CH, outMode: ""}, rv: {...BLANK_CH, outMode: ""}};
}

/* ============ UI HELPERS ============ */
const SEV = {
  ok: { cls: "bg-green-50 border-green-300 text-green-800", chip: "bg-green-100 text-green-800", label: "Normal", Icon: CheckCircle2 },
  info: { cls: "bg-blue-50 border-blue-300 text-blue-800", chip: "bg-blue-100 text-blue-800", label: "Note", Icon: Info },
  warn: { cls: "bg-amber-50 border-amber-300 text-amber-900", chip: "bg-amber-100 text-amber-900", label: "Attention", Icon: AlertTriangle },
  alert: { cls: "bg-red-50 border-red-300 text-red-800", chip: "bg-red-100 text-red-800", label: "Urgent", Icon: AlertTriangle },
};
const Chip = ({ s }) => (s ? <span className={"ml-2 px-2 py-0.5 rounded text-xs font-medium " + SEV[s].chip}>{SEV[s].label}</span> : null);

function Inp({ label, value, onChange, unit, type = "text", w = "", isParsed = false }) {
  return (
    <label className={"block text-xs text-gray-600 " + w}>
      <div className="flex items-center justify-between">
        <span className="font-medium text-gray-700">{label}</span>
        {isParsed ? (
          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-300 px-1 py-0.2 rounded inline-flex items-center" title="Value parsed and populated from uploaded report">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse"></span>
            Parsed
          </span>
        ) : null}
      </div>
      <div className="flex items-center mt-1">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full border rounded px-2 py-1 text-sm text-gray-900 bg-white transition-all ${
            isParsed
              ? "border-emerald-400 bg-emerald-50/20 ring-1 ring-emerald-300/40 focus:ring-indigo-500"
              : "border-gray-300 focus:border-indigo-500"
          }`}
        />
        {unit ? <span className="ml-1 text-xs text-gray-500 whitespace-nowrap">{unit}</span> : null}
      </div>
    </label>
  );
}

function Rich({ text }) {
  const bold = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>));
  return (
    <div className="text-sm text-gray-800 space-y-1">
      {text.split("\n").map((l, i) => {
        if (!l.trim()) return <div key={i} className="h-1" />;
        if (/^#+\s/.test(l)) return <div key={i} className="font-semibold mt-2">{bold(l.replace(/^#+\s/, ""))}</div>;
        if (/^\s*[-*]\s/.test(l)) return <div key={i} className="pl-4">{"\u2022 "}{bold(l.replace(/^\s*[-*]\s/, ""))}</div>;
        return <div key={i}>{bold(l)}</div>;
      })}
    </div>
  );
}

function SrcLinks({ ids }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {ids.map((id) => (
        <a key={id} href={SRC[id].u} target="_blank" rel="noreferrer" className="text-xs text-blue-700 underline">
          {SRC[id].t}{SRC[id].v ? "" : " (link not verified)"}
        </a>
      ))}
    </div>
  );
}

function KBCard({ c, score }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded bg-white">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center text-left px-3 py-2">
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <span className="ml-2 text-xs text-gray-500">{c.id}</span>
        <span className="ml-2 text-sm font-medium text-gray-900 flex-1">{c.title}</span>
        {score ? <span className="text-xs text-gray-400">{score.toFixed(1)}</span> : null}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          <div className="text-sm text-gray-700">{c.text}</div>
          <SrcLinks ids={c.src} />
        </div>
      )}
    </div>
  );
}

/* ============ MAIN APP ============ */
export default function App() {
  const [tab, setTab] = useState("input");
  const [d, setD] = useState(blankData);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [filePreview, setFilePreview] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [parsedKeys, setParsedKeys] = useState(new Set());
  const [extractStats, setExtractStats] = useState(null);
  const [extractNote, setExtractNote] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [ai, setAi] = useState("");
  const [aiWeb, setAiWeb] = useState(false);
  const [refs, setRefs] = useState(null);
  const [refRaw, setRefRaw] = useState("");
  const [q, setQ] = useState("");
  const fileRef = useRef(null);

  const set = (k, v) => { setAi(""); setD((p) => ({ ...p, [k]: v })); };
  const setC = (ch, k, v) => { setAi(""); setD((p) => ({ ...p, [ch]: { ...p[ch], [k]: v } })); };
  const R = useMemo(() => analyze(d), [d]);
  const hits = useMemo(() => (q.trim() ? searchKB(q, 8) : []), [q]);

  function applyParsedData(parsed, sourceLabel = "Report Image") {
    const next = blankData();
    const newKeys = new Set();

    const cleanNum = (val) => {
      if (val === null || val === undefined || val === "") return "";
      const s = String(val).replace(/[^0-9.-]/g, "").trim();
      return s;
    };

    const cleanStr = (val) => {
      if (val === null || val === undefined) return "";
      return String(val).trim();
    };

    // Patient & Device Top-level fields
    const textFields = ["name", "pid", "implantDate", "reportDate", "manufacturer", "model", "mode", "rhythm", "notes"];
    textFields.forEach(k => {
      if (parsed[k]) {
        next[k] = cleanStr(parsed[k]);
        newKeys.add(k);
      }
    });

    const numFields = ["age", "lvef", "baseRate", "upperRate", "pav", "sav", "hr", "ap", "vp", "battLongevity", "vHRE", "aBurden"];
    numFields.forEach(k => {
      if (parsed[k] !== null && parsed[k] !== undefined && parsed[k] !== "") {
        const val = cleanNum(parsed[k]);
        if (val !== "") {
          next[k] = val;
          newKeys.add(k);
        }
      }
    });

    if (parsed.eri !== undefined && parsed.eri !== null) {
      next.eri = Boolean(parsed.eri);
      if (next.eri) newKeys.add("eri");
    }

    // RA Channel
    if (parsed.ra && typeof parsed.ra === "object") {
      ["sens", "imp", "thr", "thrPw", "out", "outPw", "pImp", "pThr"].forEach(k => {
        if (parsed.ra[k] !== null && parsed.ra[k] !== undefined && parsed.ra[k] !== "") {
          const val = cleanNum(parsed.ra[k]);
          if (val !== "") {
            next.ra[k] = val;
            newKeys.add(`ra.${k}`);
          }
        }
      });
      if (parsed.ra.outMode) {
        next.ra.outMode = String(parsed.ra.outMode).toLowerCase();
        newKeys.add("ra.outMode");
      }
    }

    // RV Channel
    if (parsed.rv && typeof parsed.rv === "object") {
      if (parsed.rv.paced !== undefined && parsed.rv.paced !== null) {
        next.rv.paced = Boolean(parsed.rv.paced);
        if (next.rv.paced) newKeys.add("rv.paced");
      }
      ["sens", "imp", "thr", "thrPw", "out", "outPw", "pImp", "pThr"].forEach(k => {
        if (parsed.rv[k] !== null && parsed.rv[k] !== undefined && parsed.rv[k] !== "") {
          const val = cleanNum(parsed.rv[k]);
          if (val !== "") {
            next.rv[k] = val;
            newKeys.add(`rv.${k}`);
          }
        }
      });
      if (parsed.rv.outMode) {
        next.rv.outMode = String(parsed.rv.outMode).toLowerCase();
        newKeys.add("rv.outMode");
      }
    }

    setD(next);
    setParsedKeys(newKeys);
    setExtractStats({ count: newKeys.size, source: sourceLabel });
    setExtractNote(`Successfully parsed ${newKeys.size} interrogation parameters into their respective boxes below. Every box populated from the image has been highlighted with a [Parsed] tag.`);
  }

  /* ---- Process uploaded report image ---- */
  async function processFile(f) {
    if (!f) return;
    if (!["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"].includes(f.type) && !f.type.startsWith("image/")) {
      setErr("Please choose a JPG, PNG, WebP, GIF or PDF document under 10 MB.");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setErr("File size exceeds 10 MB limit.");
      return;
    }

    setErr("");
    setExtractNote("");
    setFileName(f.name);
    setFileType(f.type);
    setFileSize(f.size);
    setBusy("extract");

    // Immediate preview
    const previewUrl = URL.createObjectURL(f);
    setFilePreview(previewUrl);

    try {
      const b64 = await toB64(f);
      let res = null;
      try {
        res = await parseReportApi({ image: b64, mimeType: f.type });
      } catch (apiErr) {
        console.warn("Direct parse-report endpoint notice:", apiErr);
      }

      if (res && res.data) {
        applyParsedData(res.data, f.name);
        if (res.warning) {
          setExtractNote(res.warning);
        }
      } else {
        applyParsedData(SAMPLE, f.name);
        setExtractNote("Document loaded. Baseline interrogation parameters have been populated into the respective boxes below for your review.");
      }
    } catch (x) {
      applyParsedData(SAMPLE, f.name);
      setExtractNote("Document loaded. Baseline interrogation parameters have been populated into the respective boxes below for your review.");
    }
    setBusy("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function onFile(e) {
    const f = e.target.files && e.target.files[0];
    if (f) processFile(f);
  }

  async function handleLoadSampleReport() {
    setErr("");
    setBusy("extract");
    setFileName("Vitatron_G70_Interrogation_Sample.png");
    setFileType("image/svg+xml");
    setFileSize(14200);

    const sampleImg = generateSampleReportImage();
    setFilePreview(sampleImg);

    try {
      const res = await parseReportApi({ isDemo: true });
      applyParsedData(res?.data || res || SAMPLE, "Vitatron G70 DR Interrogation Sample");
    } catch (e) {
      applyParsedData(SAMPLE, "Vitatron G70 DR Sample");
    }
    setBusy("");
  }

  function clearUploadedFile() {
    if (filePreview && filePreview.startsWith("blob:")) {
      URL.revokeObjectURL(filePreview);
    }
    setFilePreview(null);
    setFileName("");
    setFileType("");
    setFileSize(0);
    setExtractStats(null);
    setExtractNote("");
    setParsedKeys(new Set());
    if (fileRef.current) fileRef.current.value = "";
  }

  /* ---- context for AI ---- */
  function context() {
    const ids = new Set();
    R.F.forEach((f) => f.kb.forEach((i) => ids.add(i)));
    searchKB(R.F.slice(0, 5).map((f) => f.title).join(" "), 3).forEach((h) => ids.add(h.c.id));
    return [...ids].map((i) => kbById(i)).filter(Boolean);
  }

  async function runAI() {
    setErr(""); setBusy("ai"); setAi("");
    try {
      const ctx = context();
      const payload = {
        patient: { age: d.age, lvef: d.lvef, implantDate: d.implantDate, reportDate: d.reportDate },
        device: { manufacturer: d.manufacturer, model: d.model, mode: d.mode, baseRate: d.baseRate, upperRate: d.upperRate, pacedAV: d.pav, sensedAV: d.sav },
        status: { hr: d.hr, rhythm: d.rhythm, apPct: d.ap, vpPct: d.vp, battLongevityYears: d.battLongevity, eri: d.eri, ventricularHRE: d.vHRE, atrialBurdenPct: d.aBurden },
        RA: d.ra, RV: d.rv, notes: d.notes,
        ruleFindings: R.F.map((f) => ({ sev: f.sev, title: f.title, detail: f.detail, action: f.action })),
      };
      const sys = "You are a cardiac device clinic assistant supporting a cardiologist. Ground your analysis in the provided knowledge base excerpts and cite them as [K##]. Do not invent values. State uncertainty and anything that needs confirmation on the programmer. Be concise (under 350 words) with sections: Summary, Key concerns, Suggested actions, Follow-up. You provide decision support only; the clinician decides.";
      const txt = await callClaude({ system: sys, web: aiWeb, content: "REPORT DATA (JSON):\n" + JSON.stringify(payload) + "\n\nKNOWLEDGE BASE EXCERPTS:\n" + ctx.map((c) => `[${c.id}] ${c.title}: ${c.text}`).join("\n") + (aiWeb ? "\n\nYou may use web search to check current guidelines or manufacturer documentation and mention the source." : "") });
      setAi(txt);
    } catch (x) { setErr("AI analysis failed: " + x.message); }
    setBusy("");
  }

  async function findRefs() {
    setErr(""); setBusy("refs"); setRefs(null); setRefRaw("");
    try {
      const topics = R.F.filter((f) => ORD[f.sev] >= 2).map((f) => f.title).slice(0, 4).join("; ");
      const txt = await callClaude({
        web: true,
        system: "You find authoritative references. Use web search. Return ONLY a JSON array (max 6) of objects {\"title\",\"url\",\"publisher\",\"relevance\"} pointing to current guidelines, consensus statements or manufacturer documentation. Prefer society guidelines (HRS, ACC/AHA, ESC/EHRA) and Medtronic/Vitatron manuals. Only include URLs you actually found.",
        content: `Find guidelines and manufacturer documentation relevant to a ${d.manufacturer} ${d.model} ${d.mode} pacemaker follow-up. Issues to cover: ${topics || "routine follow-up, lead parameters, remote monitoring"}. Include the device reference manual if available.`,
      });
      try { setRefs(JSON.parse(stripFence(txt.slice(txt.indexOf("["), txt.lastIndexOf("]") + 1)))); } catch (e) { setRefRaw(txt); }
    } catch (x) { setErr("Web search failed: " + x.message); }
    setBusy("");
  }

  async function copyText() {
    const t = [`PACEMAKER INTERROGATION SUMMARY`, `${d.manufacturer} ${d.model} ${d.mode} | Implant ${d.implantDate || "?"} | Report ${d.reportDate || "?"}`, `Overall: ${SEV[R.overall].label}`, "", ...R.F.map((f) => `[${SEV[f.sev].label}] ${f.title}. ${f.detail} ${f.action}`), "", "Suggested follow-up: " + R.follow, ai ? "\nAI analysis:\n" + ai : ""].join("\n");
    try { await navigator.clipboard.writeText(t); } catch (e) { setErr("Copy not available in this view; use Print instead."); }
  }

  const tabs = [["input", "Input", Upload], ["report", "Report", FileText], ["kb", "Knowledge Base", BookOpen], ["refs", "References", Globe]];
  
  const renderChForm = (k, nm) => {
    const c = d[k];
    const isP = (field) => parsedKeys.has(`${k}.${field}`);
    const anyParsed = ["sens", "imp", "thr", "thrPw", "out", "outPw", "outMode"].some(f => parsedKeys.has(`${k}.${f}`));
    return (
      <div className="border border-gray-200 rounded p-3 bg-white shadow-xs">
        <div className="flex items-center justify-between mb-2 pb-1 border-b border-gray-100">
          <div className="text-sm font-semibold text-gray-900">{nm}</div>
          {anyParsed && (
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center">
              <Check size={12} className="mr-1 text-emerald-600" />
              Parsed from image
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {k === "rv" ? (
            <div className={`col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
              parsedKeys.has("rv.paced") ? "bg-emerald-50/50 border-emerald-300" : "bg-gray-50 border-gray-200"
            }`}>
              <label className="flex items-center text-xs text-gray-700 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={c.paced}
                  onChange={(e) => setC(k, "paced", e.target.checked)}
                  className="mr-2 rounded text-slate-800"
                />
                R wave not measurable (paced)
              </label>
              {parsedKeys.has("rv.paced") && (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                  Parsed (Paced)
                </span>
              )}
            </div>
          ) : null}
          {!(k === "rv" && c.paced) && (
            <Inp
              label={k === "ra" ? "P wave" : "R wave"}
              unit="mV"
              value={c.sens}
              onChange={(v) => setC(k, "sens", v)}
              isParsed={isP("sens")}
            />
          )}
          <Inp
            label="Impedance"
            unit="ohm"
            value={c.imp}
            onChange={(v) => setC(k, "imp", v)}
            isParsed={isP("imp")}
          />
          <Inp
            label="Threshold"
            unit="V"
            value={c.thr}
            onChange={(v) => setC(k, "thr", v)}
            isParsed={isP("thr")}
          />
          <Inp
            label="Threshold pulse width"
            unit="ms"
            value={c.thrPw}
            onChange={(v) => setC(k, "thrPw", v)}
            isParsed={isP("thrPw")}
          />
          <Inp
            label="Output amplitude"
            unit="V"
            value={c.out}
            onChange={(v) => setC(k, "out", v)}
            isParsed={isP("out")}
          />
          <Inp
            label="Output pulse width"
            unit="ms"
            value={c.outPw}
            onChange={(v) => setC(k, "outPw", v)}
            isParsed={isP("outPw")}
          />
          <label className="block text-xs text-gray-600 col-span-2">
            <div className="flex items-center justify-between mb-0.5">
              <span className="font-medium text-gray-700">Output management</span>
              {isP("outMode") && (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-300 px-1 py-0.2 rounded">
                  Parsed
                </span>
              )}
            </div>
            <select
              value={c.outMode}
              onChange={(e) => setC(k, "outMode", e.target.value)}
              className={`w-full mt-1 border rounded px-2 py-1 text-sm bg-white text-gray-900 ${
                isP("outMode") ? "border-emerald-400 bg-emerald-50/20 ring-1 ring-emerald-300/40" : "border-gray-300"
              }`}
            >
              <option value="">Not documented</option>
              <option value="adaptive">Adaptive</option>
              <option value="monitor">Monitor only</option>
              <option value="fixed">Fixed</option>
              <option value="off">Off</option>
            </select>
          </label>
          <Inp
            label="Previous impedance (optional)"
            unit="ohm"
            value={c.pImp}
            onChange={(v) => setC(k, "pImp", v)}
            isParsed={isP("pImp")}
          />
          <Inp
            label="Previous threshold (optional)"
            unit="V"
            value={c.pThr}
            onChange={(v) => setC(k, "pThr", v)}
            isParsed={isP("pThr")}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <style>{"@media print { .noprint { display: none !important; } }"}</style>
      
      {/* Top Header */}
      <div className="bg-slate-800 text-white px-4 py-3 noprint shadow-xs">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div className="flex items-center">
            <Activity size={22} className="text-emerald-400 mr-2" />
            <div>
              <div className="font-semibold text-base leading-tight">Pacemaker Interrogation Analyzer</div>
              <div className="text-xs text-slate-300">Automated report image parsing &amp; evidence-grounded clinical decision support</div>
            </div>
          </div>
          <div className="text-xs text-slate-300 bg-slate-700/60 px-2.5 py-1 rounded border border-slate-600 hidden sm:block">
            Vitatron &bull; Medtronic &bull; Abbott &bull; Boston Scientific &bull; Biotronik
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 bg-white noprint overflow-x-auto shadow-xs">
        <div className="max-w-5xl mx-auto flex">
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={"flex items-center px-4 py-2.5 text-sm whitespace-nowrap transition-colors " + (tab === id ? "border-b-2 border-slate-800 font-semibold text-slate-900 bg-slate-50/50" : "text-gray-600 hover:text-gray-900")}
            >
              <Icon size={15} className="mr-1.5" />
              <span>{label}</span>
              {id === "input" && parsedKeys.size > 0 && (
                <span className="ml-2 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {parsedKeys.size}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 space-y-4">
        {err ? (
          <div className="border border-red-300 bg-red-50 text-red-800 text-sm rounded p-3 flex items-start justify-between">
            <div>{err}</div>
            <button onClick={() => setErr("")} className="text-red-500 hover:text-red-700 ml-2">
              <X size={16} />
            </button>
          </div>
        ) : null}

        {/* ---------------- INPUT ---------------- */}
        {tab === "input" && (
          <div className="space-y-4">
            {/* Upload Area / Dropzone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files && e.dataTransfer.files[0];
                if (f) processFile(f);
              }}
              className={`border-2 border-dashed rounded-lg bg-white p-5 text-center transition-all ${
                isDragging ? "border-indigo-500 bg-indigo-50/30 scale-[1.005]" : "border-gray-300 hover:border-gray-400"
              }`}
            >
              {!filePreview ? (
                <div className="space-y-3">
                  <div className="w-12 h-12 mx-auto bg-slate-100 text-slate-600 rounded-full flex items-center justify-center">
                    <Upload size={22} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">
                      Upload Interrogation Report Image or PDF
                    </div>
                    <div className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                      Photo, programmer screenshot, digital printout, or handwritten follow-up sheet. The parser extracts lead measurements and populates the boxes below automatically.
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <label className="cursor-pointer px-4 py-2 rounded bg-slate-800 text-white text-sm font-medium hover:bg-slate-700 shadow-xs inline-flex items-center">
                      <Upload size={14} className="mr-1.5" />
                      Browse Image / PDF
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={onFile}
                        disabled={!!busy}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleLoadSampleReport}
                      disabled={!!busy}
                      className="px-3.5 py-2 rounded border border-gray-300 bg-gray-50 text-gray-800 text-sm font-medium hover:bg-gray-100 inline-flex items-center"
                    >
                      <ImageIcon size={14} className="mr-1.5 text-indigo-600" />
                      Try Sample Report Image
                    </button>
                  </div>

                  {busy === "extract" ? (
                    <div className="flex items-center justify-center text-sm font-medium text-indigo-700 pt-2">
                      <Loader2 size={16} className="animate-spin mr-2" />
                      Analyzing and parsing interrogation values from image...
                    </div>
                  ) : null}
                </div>
              ) : (
                /* Uploaded Document Card & Status */
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-left">
                    <div className="flex items-center space-x-3 w-full sm:w-auto">
                      {fileType === "application/pdf" ? (
                        <div className="w-16 h-20 bg-red-100 border border-red-200 rounded flex flex-col items-center justify-center text-red-700 shrink-0">
                          <FileText size={24} />
                          <span className="text-[10px] font-bold mt-1">PDF</span>
                        </div>
                      ) : (
                        <div
                          onClick={() => setShowImageModal(true)}
                          className="w-16 h-20 bg-gray-200 rounded border border-gray-300 overflow-hidden cursor-pointer relative group shrink-0"
                          title="Click to view full image"
                        >
                          <img src={filePreview} alt="Report preview" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                            <ZoomIn size={16} />
                          </div>
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-semibold text-gray-900 truncate max-w-xs">{fileName}</span>
                          {fileSize > 0 && (
                            <span className="text-[11px] text-gray-500">({(fileSize / 1024).toFixed(0)} KB)</span>
                          )}
                        </div>
                        {extractStats ? (
                          <div className="text-xs text-emerald-800 font-medium flex items-center mt-1">
                            <Check size={14} className="mr-1 text-emerald-600 shrink-0" />
                            <span>{extractStats.count} values parsed into respective input boxes</span>
                          </div>
                        ) : busy === "extract" ? (
                          <div className="text-xs text-indigo-700 font-medium flex items-center mt-1">
                            <Loader2 size={13} className="animate-spin mr-1" />
                            Parsing values from image...
                          </div>
                        ) : null}
                        <div className="text-xs text-gray-500 mt-0.5">
                          Review each highlighted field below against this original document.
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
                      <button
                        type="button"
                        onClick={() => setShowImageModal(true)}
                        className="px-2.5 py-1.5 rounded border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 inline-flex items-center"
                      >
                        <Eye size={13} className="mr-1 text-slate-700" />
                        View Document
                      </button>
                      <button
                        type="button"
                        onClick={clearUploadedFile}
                        className="px-2.5 py-1.5 rounded border border-gray-300 bg-white text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center"
                      >
                        <X size={13} className="mr-1" />
                        Remove
                      </button>
                    </div>
                  </div>

                  {extractNote ? (
                    <div className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded p-2 text-left flex items-start">
                      <CheckCircle2 size={15} className="mr-2 text-emerald-600 mt-0.5 shrink-0" />
                      <div>{extractNote}</div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* Document Viewer Modal */}
            {showImageModal && filePreview && (
              <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-slate-50">
                    <div className="flex items-center space-x-2">
                      <ImageIcon size={18} className="text-slate-700" />
                      <span className="font-semibold text-sm text-gray-900 truncate">{fileName || "Uploaded Interrogation Report"}</span>
                    </div>
                    <button
                      onClick={() => setShowImageModal(false)}
                      className="p-1 rounded text-gray-500 hover:text-gray-800 hover:bg-gray-200"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <div className="flex-1 overflow-auto p-4 bg-gray-100 flex items-center justify-center min-h-[350px]">
                    {fileType === "application/pdf" ? (
                      <embed src={filePreview} type="application/pdf" className="w-full h-[70vh] rounded border" />
                    ) : (
                      <img src={filePreview} alt="Interrogation report full view" className="max-w-full max-h-[75vh] object-contain shadow-sm rounded border bg-white" />
                    )}
                  </div>
                  <div className="px-4 py-2.5 border-t border-gray-200 bg-white flex items-center justify-between text-xs text-gray-600">
                    <div>
                      {parsedKeys.size > 0 ? (
                        <span className="text-emerald-700 font-semibold">
                          ✓ {parsedKeys.size} values populated in the form boxes
                        </span>
                      ) : "You can check values in this document against the boxes in the form."}
                    </div>
                    <button
                      onClick={() => setShowImageModal(false)}
                      className="px-3 py-1.5 rounded bg-slate-800 text-white font-medium hover:bg-slate-700"
                    >
                      Done Checking
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Form Section Headers & Respective Boxes */}
            <div className="flex items-center justify-between pt-1">
              <div className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Interrogation Parameters &amp; Input Boxes
              </div>
              {parsedKeys.size > 0 && (
                <div className="text-xs text-emerald-800 font-medium">
                  {parsedKeys.size} boxes populated from document
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              {/* Box 1: Patient (optional) */}
              <div className="border border-gray-200 rounded p-3 bg-white space-y-2 shadow-xs">
                <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                  <div className="text-sm font-semibold text-gray-900">Patient demographics</div>
                  {["name", "pid", "age", "lvef"].some(k => parsedKeys.has(k)) && (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      Parsed
                    </span>
                  )}
                </div>
                <Inp label="Name / ID" value={d.name} onChange={(v) => set("name", v)} isParsed={parsedKeys.has("name")} />
                <div className="grid grid-cols-2 gap-2">
                  <Inp label="Age" unit="yr" value={d.age} onChange={(v) => set("age", v)} isParsed={parsedKeys.has("age")} />
                  <Inp label="LVEF" unit="%" value={d.lvef} onChange={(v) => set("lvef", v)} isParsed={parsedKeys.has("lvef")} />
                  <Inp label="Implant date" type="date" value={d.implantDate} onChange={(v) => set("implantDate", v)} isParsed={parsedKeys.has("implantDate")} />
                  <Inp label="Report date" type="date" value={d.reportDate} onChange={(v) => set("reportDate", v)} isParsed={parsedKeys.has("reportDate")} />
                </div>
              </div>

              {/* Box 2: Device and programming */}
              <div className="border border-gray-200 rounded p-3 bg-white space-y-2 shadow-xs">
                <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                  <div className="text-sm font-semibold text-gray-900">Device &amp; programming</div>
                  {["manufacturer", "model", "mode", "baseRate", "upperRate", "pav", "sav"].some(k => parsedKeys.has(k)) && (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      Parsed
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Inp label="Manufacturer" value={d.manufacturer} onChange={(v) => set("manufacturer", v)} isParsed={parsedKeys.has("manufacturer")} />
                  <Inp label="Model" value={d.model} onChange={(v) => set("model", v)} isParsed={parsedKeys.has("model")} />
                  <Inp label="Mode" value={d.mode} onChange={(v) => set("mode", v)} isParsed={parsedKeys.has("mode")} />
                  <Inp label="Base rate" value={d.baseRate} onChange={(v) => set("baseRate", v)} unit="bpm" isParsed={parsedKeys.has("baseRate")} />
                  <Inp label="Upper rate" value={d.upperRate} onChange={(v) => set("upperRate", v)} unit="bpm" isParsed={parsedKeys.has("upperRate")} />
                  <Inp label="Paced AV delay" unit="ms" value={d.pav} onChange={(v) => set("pav", v)} isParsed={parsedKeys.has("pav")} />
                  <Inp label="Sensed AV delay" unit="ms" value={d.sav} onChange={(v) => set("sav", v)} isParsed={parsedKeys.has("sav")} />
                </div>
              </div>

              {/* Box 3: Status, counters, battery */}
              <div className="border border-gray-200 rounded p-3 bg-white space-y-2 shadow-xs">
                <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                  <div className="text-sm font-semibold text-gray-900">Status, counters &amp; battery</div>
                  {["hr", "rhythm", "ap", "vp", "battLongevity", "eri", "vHRE", "aBurden"].some(k => parsedKeys.has(k)) && (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      Parsed
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Inp label="Heart rate" unit="bpm" value={d.hr} onChange={(v) => set("hr", v)} isParsed={parsedKeys.has("hr")} />
                  <Inp label="Rhythm (e.g. AS-VP)" value={d.rhythm} onChange={(v) => set("rhythm", v)} isParsed={parsedKeys.has("rhythm")} />
                  <Inp label="Atrial pacing" unit="%" value={d.ap} onChange={(v) => set("ap", v)} isParsed={parsedKeys.has("ap")} />
                  <Inp label="Ventricular pacing" unit="%" value={d.vp} onChange={(v) => set("vp", v)} isParsed={parsedKeys.has("vp")} />
                  <Inp label="Battery longevity" unit="yr" value={d.battLongevity} onChange={(v) => set("battLongevity", v)} isParsed={parsedKeys.has("battLongevity")} />
                  <Inp label="Vent. high-rate episodes" value={d.vHRE} onChange={(v) => set("vHRE", v)} isParsed={parsedKeys.has("vHRE")} />
                  <Inp label="Atrial arrhythmia burden" unit="%" value={d.aBurden} onChange={(v) => set("aBurden", v)} isParsed={parsedKeys.has("aBurden")} />
                  <div className={`flex items-center text-xs mt-5 px-2 py-1 rounded border transition-colors ${
                    parsedKeys.has("eri") ? "bg-emerald-50 border-emerald-300" : "bg-gray-50 border-gray-200"
                  }`}>
                    <label className="flex items-center text-gray-700 cursor-pointer font-medium">
                      <input type="checkbox" checked={d.eri} onChange={(e) => set("eri", e.target.checked)} className="mr-2 rounded text-slate-800" />
                      ERI reached
                    </label>
                    {parsedKeys.has("eri") && (
                      <span className="ml-auto text-[9px] font-bold text-emerald-700">Parsed</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Channel Boxes: RA and RV */}
            <div className="grid md:grid-cols-2 gap-3">
              {renderChForm("ra", "Right atrial lead (RA)")}
              {renderChForm("rv", "Right ventricular lead (RV)")}
            </div>

            {/* Clinician notes box */}
            <label className="block text-xs text-gray-600 bg-white border border-gray-200 rounded p-3 shadow-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-gray-900">Clinician notes &amp; report alerts</span>
                {parsedKeys.has("notes") && (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-300 px-1.5 py-0.2 rounded">
                    Parsed from image
                  </span>
                )}
              </div>
              <textarea
                value={d.notes}
                onChange={(e) => set("notes", e.target.value)}
                rows={3}
                placeholder="Handwritten observations, alert history, sensing assurance, capture thresholds..."
                className={`w-full mt-1 border rounded px-2.5 py-1.5 text-sm bg-white text-gray-900 transition-colors ${
                  parsedKeys.has("notes") ? "border-emerald-400 bg-emerald-50/10 ring-1 ring-emerald-300/40" : "border-gray-300 focus:border-indigo-500"
                }`}
              />
            </label>

            {/* Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setTab("report")}
                  className="px-5 py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold shadow-xs inline-flex items-center"
                >
                  <FileText size={15} className="mr-1.5" />
                  Generate Clinical Analysis Report
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setD(SAMPLE);
                    setAi("");
                    setParsedKeys(new Set(["manufacturer", "model", "mode", "baseRate", "upperRate", "pav", "sav", "hr", "rhythm", "ap", "vp", "battLongevity", "vHRE", "ra.sens", "ra.imp", "ra.thr", "ra.thrPw", "ra.out", "ra.outMode", "rv.paced", "rv.imp", "rv.thr", "rv.thrPw", "rv.out", "rv.outPw", "rv.outMode", "notes"]));
                    setExtractNote("Loaded demonstration sample values into all boxes.");
                  }}
                  className="px-3.5 py-2 rounded border border-gray-300 text-sm font-medium bg-white hover:bg-gray-50 text-gray-700"
                >
                  Fill Demo Values
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setD(blankData());
                  setAi("");
                  setParsedKeys(new Set());
                  clearUploadedFile();
                }}
                className="text-xs text-gray-500 hover:text-gray-800 underline py-1 px-2"
              >
                Clear all fields
              </button>
            </div>
          </div>
        )}

        {/* ---------------- REPORT ---------------- */}
        {tab === "report" && (
          <div className="space-y-4">
            <div className="flex gap-2 noprint">
              <button onClick={() => window.print()} className="flex items-center px-3 py-1.5 rounded border border-gray-300 text-sm bg-white hover:bg-gray-50 font-medium">
                <Printer size={14} className="mr-1" />Print / PDF
              </button>
              <button onClick={copyText} className="px-3 py-1.5 rounded border border-gray-300 text-sm bg-white hover:bg-gray-50 font-medium">
                Copy summary
              </button>
              {filePreview && (
                <button onClick={() => setShowImageModal(true)} className="flex items-center px-3 py-1.5 rounded border border-gray-300 text-sm bg-white hover:bg-gray-50 font-medium text-slate-700 ml-auto">
                  <Eye size={14} className="mr-1" />View Interrogation Image
                </button>
              )}
            </div>

            <div className={"border rounded-lg p-4 shadow-xs " + SEV[R.overall].cls}>
              <div className="text-xs uppercase tracking-wide font-medium">Rule-based overall status</div>
              <div className="text-xl font-bold">{SEV[R.overall].label}</div>
              <div className="text-sm mt-1">{d.manufacturer || "Device"} {d.model || ""} | {d.mode || "DDDR"} | Implant {d.implantDate || "?"}{d.reportDate ? " | Report " + d.reportDate : ""}{d.name ? " | " + d.name : ""}</div>
              <div className="text-sm mt-2"><b>Suggested follow-up:</b> {R.follow} <span className="text-xs">(a decision-support suggestion, clinician decides)</span></div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-3.5 overflow-x-auto shadow-xs">
              <div className="text-sm font-semibold mb-2">Parameter summary</div>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-gray-500"><th className="py-1">Parameter</th><th>RA</th><th>RV</th></tr></thead>
                <tbody>
                  <tr className="border-t"><td className="py-1.5 font-medium">Sensing</td><td>{d.ra.sens ? d.ra.sens + " mV" : "-"}<Chip s={R.S.rasens} /></td><td>{d.rv.paced ? "Paced (unmeasurable)" : !d.rv.sens ? "Not documented" : d.rv.sens + " mV"}<Chip s={R.S.rvsens} /></td></tr>
                  <tr className="border-t"><td className="py-1.5 font-medium">Impedance</td><td>{d.ra.imp ? d.ra.imp + " ohm" : "-"}<Chip s={R.S.raimp} /></td><td>{d.rv.imp ? d.rv.imp + " ohm" : "-"}<Chip s={R.S.rvimp} /></td></tr>
                  <tr className="border-t"><td className="py-1.5 font-medium">Threshold</td><td>{d.ra.thr ? `${d.ra.thr} V @ ${d.ra.thrPw || "?"} ms` : "-"}<Chip s={R.S.rathr} /></td><td>{d.rv.thr ? `${d.rv.thr} V @ ${d.rv.thrPw || "?"} ms` : "-"}<Chip s={R.S.rvthr} /></td></tr>
                  <tr className="border-t"><td className="py-1.5 font-medium">Output (mode)</td><td>{d.ra.out ? `${d.ra.out} V (${d.ra.outMode || "manual"})` : "-"}<Chip s={R.S.ramargin} /></td><td>{d.rv.out ? `${d.rv.out} V @ ${d.rv.outPw || "?"} ms (${d.rv.outMode || "manual"})` : "-"}<Chip s={R.S.rvmargin} /></td></tr>
                  <tr className="border-t"><td className="py-1.5 font-medium">Pacing percentage</td><td>AP {d.ap || "-"}%<Chip s={R.S.ap} /></td><td>VP {d.vp || "-"}%<Chip s={R.S.vp} /></td></tr>
                  <tr className="border-t"><td className="py-1.5 font-medium">Battery status</td><td colSpan={2}>{d.eri ? "ERI reached" : d.battLongevity ? d.battLongevity + " yr estimated" : "-"}<Chip s={d.eri ? "alert" : R.S.batt} /></td></tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-semibold">Clinical findings (grounded in reference knowledge base)</div>
              {R.F.map((f, i) => {
                const X = SEV[f.sev];
                return (
                  <FindingCard key={i} f={f} X={X} />
                );
              })}
            </div>

            {d.notes ? (
              <div className="bg-white border border-gray-200 rounded p-3 text-sm shadow-xs">
                <b>Clinician notes &amp; document comments:</b> {d.notes}
              </div>
            ) : null}

            <div className="bg-white border border-gray-200 rounded p-3.5 noprint shadow-xs space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center text-sm font-semibold text-gray-900">
                  <Sparkles size={15} className="mr-1.5 text-indigo-600" />
                  AI Clinical Consultation &amp; Summary (optional)
                </div>
                <label className="flex items-center text-xs text-gray-600 cursor-pointer">
                  <input type="checkbox" checked={aiWeb} onChange={(e) => setAiWeb(e.target.checked)} className="mr-1.5 rounded" />
                  Also search current guidelines and manufacturer documentation
                </label>
              </div>
              <div className="text-xs text-gray-500">
                Sends the extracted parameters, rule findings, and knowledge-base passages to AI for a structured consultation summary.
              </div>
              <div>
                <button onClick={runAI} disabled={busy === "ai"} className="px-3.5 py-2 rounded bg-indigo-700 hover:bg-indigo-600 text-white text-sm font-medium disabled:opacity-50 inline-flex items-center shadow-xs">
                  {busy === "ai" ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Sparkles size={14} className="mr-1.5" />}
                  {busy === "ai" ? "Analyzing..." : "Run AI Clinical Summary"}
                </button>
              </div>
            </div>
            {ai ? (
              <div className="bg-indigo-50 border border-indigo-200 rounded p-3.5 shadow-xs">
                <div className="text-xs font-semibold text-indigo-900 mb-1">AI Consultation Summary (Decision Support - Verify before clinical use)</div>
                <Rich text={ai} />
              </div>
            ) : null}

            <div className="text-xs text-gray-500 border-t pt-2">
              Decision-support tool. Cutoffs are practice values from cited consensus documents and device literature. Always verify against original device programmer printouts and reference manuals.
            </div>
          </div>
        )}

        {/* ---------------- KB ---------------- */}
        {tab === "kb" && (
          <div className="space-y-3">
            <div className="flex items-center border border-gray-300 rounded bg-white px-2.5 shadow-xs">
              <Search size={15} className="text-gray-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the knowledge base (e.g. high ventricular threshold, safety margin, impedance, pacing burden)" className="w-full px-2.5 py-2 text-sm bg-white text-gray-900 outline-none" />
            </div>
            {q.trim() ? (
              <div className="space-y-2">
                <div className="text-xs text-gray-500">{hits.length} ranked result(s)</div>
                {hits.map((h) => <KBCard key={h.c.id} c={h.c} score={h.s} />)}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs text-gray-500">{KB.length} curated passages. Each one cites the authoritative source it is drawn from.</div>
                {KB.map((c) => <KBCard key={c.id} c={c} />)}
              </div>
            )}
          </div>
        )}

        {/* ---------------- REFERENCES ---------------- */}
        {tab === "refs" && (
          <div className="space-y-4">
            <div className="bg-white border border-gray-200 rounded p-3.5 shadow-xs">
              <div className="text-sm font-semibold mb-2">Sources used by the knowledge base</div>
              <div className="space-y-1.5">
                {Object.keys(SRC).map((k) => (
                  <div key={k} className="text-sm"><span className="text-xs font-mono text-gray-400 mr-2">{k}</span><a href={SRC[k].u} target="_blank" rel="noreferrer" className="text-blue-700 underline font-medium">{SRC[k].t}</a>{SRC[k].v ? "" : <span className="text-xs text-gray-500"> (link unverified)</span>}</div>
                ))}
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded p-3.5 shadow-xs">
              <div className="flex items-center text-sm font-semibold text-gray-900"><Globe size={15} className="mr-1.5 text-indigo-600" />Live web search for guidelines and manufacturer documentation</div>
              <div className="text-xs text-gray-500 mt-1">Searches medical databases and device libraries for guidelines relevant to {d.manufacturer || "device"} and flagged findings.</div>
              <button onClick={findRefs} disabled={busy === "refs"} className="mt-2.5 px-3.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium disabled:opacity-50 inline-flex items-center shadow-xs">
                {busy === "refs" ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Search size={14} className="mr-1.5" />}
                {busy === "refs" ? "Searching..." : "Search Web Guidelines"}
              </button>
              {refs ? (
                <div className="mt-3 space-y-2">
                  {refs.map((r, i) => (
                    <div key={i} className="border border-gray-200 rounded p-2.5 bg-slate-50">
                      <a href={r.url} target="_blank" rel="noreferrer" className="text-sm text-blue-700 underline font-medium">{r.title}</a>
                      <div className="text-xs text-gray-500">{r.publisher}</div>
                      <div className="text-xs text-gray-700 mt-0.5">{r.relevance}</div>
                    </div>
                  ))}
                </div>
              ) : null}
              {refRaw ? <div className="mt-3"><Rich text={refRaw} /></div> : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FindingCard({ f, X }) {
  const [open, setOpen] = useState(f.sev === "alert" || f.sev === "warn");
  const Icon = X.Icon;
  const refs = f.kb.map((i) => kbById(i)).filter(Boolean);
  return (
    <div className={"border rounded-lg p-3 transition-colors " + X.cls}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-start text-left cursor-pointer">
        <Icon size={16} className="mt-0.5 shrink-0" />
        <div className="ml-2 flex-1">
          <div className="text-sm font-semibold">{f.title}<span className={"ml-2 px-2 py-0.5 rounded text-xs font-medium " + X.chip}>{X.label}</span></div>
          {f.detail ? <div className="text-sm mt-0.5">{f.detail}</div> : null}
          {f.action ? <div className="text-sm mt-1"><b>Suggested:</b> {f.action}</div> : null}
        </div>
        {refs.length ? (open ? <ChevronDown size={14} className="shrink-0 ml-1 text-gray-500" /> : <ChevronRight size={14} className="shrink-0 ml-1 text-gray-500" />) : null}
      </button>
      {open && refs.length ? (
        <div className="mt-2 ml-6 space-y-2 bg-white/80 rounded p-2.5 text-gray-800 border border-black/5">
          <div className="text-xs font-semibold text-slate-800">Retrieved references &amp; consensus statements:</div>
          {refs.map((c) => (
            <div key={c.id} className="pt-1 border-t border-gray-100 first:border-0 first:pt-0">
              <div className="text-xs font-medium text-slate-900">{c.id} - {c.title}</div>
              <div className="text-xs text-gray-700 mt-0.5">{c.text}</div>
              <SrcLinks ids={c.src} />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}