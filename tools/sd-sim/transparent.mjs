// Transparent backgrounds against the fake system audio: which keys and dials let the background
// through and which keep theirs. Touches no real audio. Writes <outDir>/transparent/ (snapshots, SVGs).
//   node tools/sd-sim/transparent.mjs [outDir]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startSim } from "./sim.mjs";

process.env.SAC_HELPER = fileURLToPath(new URL("../fake-helper.mjs", import.meta.url));
// The invented icons stay out of the real plugin's cache
process.env.SAC_CACHE_DIR = fileURLToPath(new URL("../../sim-out/cache", import.meta.url));
const NS = `deckbus-sim-${process.pid}`;
process.env.DECKBUS_NAMESPACE = NS; // away from the real deck's plugins
const out = path.resolve(process.argv[2] ?? "sim-out", "transparent");
const results = [];
const check = (name, ok, detail = "") => {
    results.push(ok);
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const sim = await startSim({ language: "de" });
try {
    const key = (action, settings, column, row) => sim.add(action, settings, { column, row, controller: "Keypad" });
    const plain = {
        mic: key("mic-key", {}, 0, 0),
        device: key("device-key", { device: "{sim-speakers}", deviceName: "Speakers (Sim Audio)" }, 1, 0),
        app: key("app-key", { app: "spotify", appName: "Spotify" }, 2, 0),
        closedApp: key("app-key", { app: "discord", appName: "Discord" }, 3, 0),
        volume: key("volume-key", {}, 0, 1),
        next: key("playback-control-key", { command: "next" }, 1, 1),
        gone: key("device-key", { device: "{gone}", deviceName: "Gone" }, 2, 1),
    };
    const muted = key("app-key", { app: "firefox", appName: "Firefox" }, 3, 1);
    const filled = { muted };
    const dial = (action, settings, column) => sim.add(action, { stripBackground: "transparent", ...settings }, { column, controller: "Encoder" });
    const open = { digital: dial("output-dial", {}, 0), ring: dial("app-dial", { app: "spotify", appName: "Spotify", style: "ring" }, 1), horseshoe: dial("output-dial", { style: "open" }, 2) };
    const closed = { classic: dial("output-dial", { style: "classic" }, 3) };
    await sim.sleep(2000);
    sim.press(muted);
    await sim.sleep(700);

    const decode = (uri) => Buffer.from(String(uri).split(",")[1], "base64").toString();
    const svg = (id) => decode(sim.state.slots.get(id).image);
    const strip = (id) => decode(sim.state.slots.get(id).feedback["full-canvas"]);
    const all = (o, fn) => Object.values(o).every(fn);
    const list = (o, fn) => Object.entries(o).map(([n, id]) => `${n} ${fn(id)}`).join(", ");
    const shadow = (id) => svg(id).includes("key-shadow");
    const dark = (id) => /<rect width="200" height="100" fill="#[0-9a-f]+"\/>/.test(strip(id));
    check("keys are black by default", !Object.values({ ...plain, ...filled }).some(shadow), list(plain, shadow));
    sim.setGlobalSettings({ ...sim.state.globalSettings, keyBackground: "transparent" });
    await sim.sleep(500);
    check("transparent: the plain keys lose their ground and get a shadow", all(plain, shadow), list(plain, shadow));
    check("keys filled with a cover or a colour stay", !Object.values(filled).some(shadow), list(filled, shadow));
    check("the chosen dials have no ground, the others keep it", !Object.values(open).some(dark) && all(closed, dark), list({ ...open, ...closed }, dark));
    await sim.snapshot(out, "01-transparent");
    fs.mkdirSync(path.join(out, "svg"), { recursive: true });
    for (const [n, id] of Object.entries({ ...plain, ...filled })) fs.writeFileSync(path.join(out, "svg", `key-${n}.svg`), svg(id));
    for (const [n, id] of Object.entries({ ...open, ...closed })) fs.writeFileSync(path.join(out, "svg", `dial-${n}.svg`), strip(id));

    sim.press(plain.gone);
    await sim.sleep(500);
    check("a press that fails shows the family's red disc, over the open background", /<circle[^>]*fill="#[0-9a-f]{6}"/i.test(svg(plain.gone)) && !/<rect width="144" height="144" fill="#000000"\/>/.test(svg(plain.gone)));
    await sim.sleep(5200);
    sim.setGlobalSettings({ ...sim.state.globalSettings, keyBackground: "black" });
    await sim.sleep(500);
    check("and black again", !Object.values(plain).some(shadow), list(plain, shadow));
} catch (e) {
    check(String(e?.stack ?? e), false);
} finally {
    await sim.stop();
}
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
