import { Listener } from "./index.ts";
import { getEffectsPanel } from "../utils/gets.ts";

const RtcSettingsChanged: Listener = {
    listen: () => {
        Hooks.on("rtcSettingsChanged", () => {
            getEffectsPanel()?.updatePosition();
        });
    },
};

export { RtcSettingsChanged };
