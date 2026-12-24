import { getEffectsPanel } from "../utils/gets.ts";
import { Listener } from "./index.ts";

const UpdateCombat: Listener = {
    listen: () => {
        Hooks.on("updateCombat", (_combat, changes) => {
            if (!("round" in changes) && !("turn" in changes)) return;
            getEffectsPanel()?.refresh();
        });

        // Ending combat, or removing whoever's turn it is, changes durations and the Maintain button too
        for (const hook of ["deleteCombat", "deleteCombatant"]) {
            Hooks.on(hook, () => {
                getEffectsPanel()?.refresh();
            });
        }
    },
};

export { UpdateCombat };
