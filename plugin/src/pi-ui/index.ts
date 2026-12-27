// Entry of the property inspector bundle (ui/pi.js): the kit's components. The same page runs as
// the short PI and, with "?window", as the settings window (the kit's src/pi/window.ts): sections
// with class "pi-win" show only there.
import { definePiComponents, initChoiceOptions, initConditionalVisibility, initSettingsWindow, LOOK_ICONS, sd, settingsWindowShown, translateDom } from "@rocklobster42195/streamdeck-kit/pi";
import { SacDuckPeers } from "./duck-peers";
import { mdiCardTextOutline, mdiEqualizer, mdiFormatAlignLeft, mdiFormatAlignRight, mdiRepeat, mdiShuffle, mdiSkipNext, mdiSkipPrevious, mdiVolumeMedium, mdiVolumeMinus, mdiVolumeOff, mdiVolumePlus } from "@mdi/js";

/** MDI paths for <pi-choice data-options='[{"icon":"…"}]'> tiles. */
const CHOICE_ICONS: Record<string, string> = {
    ...LOOK_ICONS,
    gaugeRing: LOOK_ICONS.ring,
    gaugePie: LOOK_ICONS.pie,
    gaugeOpen: LOOK_ICONS.open,
    next: mdiSkipNext,
    previous: mdiSkipPrevious,
    shuffle: mdiShuffle,
    repeat: mdiRepeat,
    volumeUp: mdiVolumePlus,
    volumeDown: mdiVolumeMinus,
    volumeOff: mdiVolumeOff,
    volumeMedium: mdiVolumeMedium,
    trackInfo: mdiCardTextOutline,
    eq: mdiEqualizer,
    alignLeft: mdiFormatAlignLeft,
    alignRight: mdiFormatAlignRight,
};

sd.onReady(() => {
    translateDom();
    definePiComponents();
    if (!customElements.get("sac-duck-peers")) customElements.define("sac-duck-peers", SacDuckPeers);
    initChoiceOptions(CHOICE_ICONS);
    initConditionalVisibility();
    sd.sendToPlugin({ event: "pi-ready" });
    const version = document.querySelector<HTMLElement>("[data-plugin-version]");
    if (version) version.textContent = `SA-C ${sd.info?.plugin.version ?? ""}`.trim();
    document.body.hidden = false;
    settingsWindowShown();
});

initSettingsWindow({ name: "SA-C", helpUrl: "https://github.com/rocklobster42195/streamdeck-system-audio-controller" });
