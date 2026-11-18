import { MODULE_ID, RIGHT_CLICK_BEHAVIOR } from "./constants.ts";
import { getEffectsPanel } from "./utils/gets.ts";

class Settings {
    // Settings keys
    #PERSISTENT_EFFECTS_RIGHT_CLICK_BEHAVIOR = "persistentEffectsRightClickBehavior";
    #TEMPORARY_EFFECTS_RIGHT_CLICK_BEHAVIOR = "temporaryEffectsRightClickBehavior";
    #PERSISTENT_EFFECTS_SHIFT_RIGHT_CLICK_BEHAVIOR = "persistentEffectsShiftRightClickBehavior";
    #TEMPORARY_EFFECTS_SHIFT_RIGHT_CLICK_BEHAVIOR = "temporaryEffectsShiftRightClickBehavior";

    #ALLOW_RIGHT_CLICKING_ITEM_EFFECTS = "allowRightClickingItemEffects";

    #ICON_SIZE = "iconSize";
    #SHOW_DISABLED_EFFECTS = "showDisabledEffects";
    #SHOW_PERSISTENT_EFFECTS = "showPersistentEffects";
    #SHOW_SUPPRESSED_EFFECTS = "showSuppressedEffects";
    #SHOW_DURATION_OVERLAYS = "showDurationOverlays";

    #ALLOW_RIGHT_CLICK = "allowRightClick";
    #VIEW_PERMISSION = "viewPermission";
    #VIEW_DETAILS_PERMISSION = "viewDetailsPermission";

    register(): void {
        const userRoles: Record<number, string> = {};
        userRoles[CONST.USER_ROLES.PLAYER] = game.i18n.localize("EffectsPanel.SettingPlayer");
        userRoles[CONST.USER_ROLES.TRUSTED] = game.i18n.localize("EffectsPanel.SettingTrustedPlayer");
        userRoles[CONST.USER_ROLES.ASSISTANT] = game.i18n.localize("EffectsPanel.SettingAssistantGM");
        userRoles[CONST.USER_ROLES.GAMEMASTER] = game.i18n.localize("EffectsPanel.SettingGameMaster");
        userRoles[5] = game.i18n.localize("EffectsPanel.SettingNone");

        const rightClickBehaviors: Record<string, string> = {};
        rightClickBehaviors[RIGHT_CLICK_BEHAVIOR.DIALOG] = game.i18n.localize("EffectsPanel.SettingDialog");
        rightClickBehaviors[RIGHT_CLICK_BEHAVIOR.DELETE] = game.i18n.localize("EffectsPanel.SettingDelete");
        rightClickBehaviors[RIGHT_CLICK_BEHAVIOR.DISABLE] = game.i18n.localize("EffectsPanel.SettingDisable");

        game.settings.register(MODULE_ID, this.#SHOW_DISABLED_EFFECTS, {
            name: "EffectsPanel.SettingShowDisabledEffects",
            hint: "EffectsPanel.SettingShowDisabledEffectsHint",
            scope: "client",
            config: true,
            default: true,
            type: Boolean,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#SHOW_PERSISTENT_EFFECTS, {
            name: "EffectsPanel.SettingShowPersistentEffects",
            hint: "EffectsPanel.SettingShowPersistentEffectsHint",
            scope: "client",
            config: true,
            default: true,
            type: Boolean,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#SHOW_SUPPRESSED_EFFECTS, {
            name: "EffectsPanel.SettingShowSuppressedEffects",
            hint: "EffectsPanel.SettingShowSuppressedEffectsHint",
            scope: "client",
            config: true,
            default: true,
            type: Boolean,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#SHOW_DURATION_OVERLAYS, {
            name: "EffectsPanel.SettingShowDurationOverlays",
            hint: "EffectsPanel.SettingShowDurationOverlaysHint",
            scope: "client",
            config: true,
            default: true,
            type: Boolean,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#ALLOW_RIGHT_CLICKING_ITEM_EFFECTS, {
            name: "EffectsPanel.SettingAllowRightClickingItemEffects",
            hint: "EffectsPanel.SettingAllowRightClickingItemEffectsHint",
            scope: "client",
            config: true,
            default: false,
            type: Boolean,
        });

        game.settings.register(MODULE_ID, this.#ICON_SIZE, {
            name: "EffectsPanel.SettingIconSize",
            hint: "EffectsPanel.SettingIconSizeHint",
            scope: "client",
            config: true,
            type: new foundry.data.fields.NumberField({
                min: 16,
                max: 100,
                step: 1,
                initial: 42,
            }),
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#PERSISTENT_EFFECTS_RIGHT_CLICK_BEHAVIOR, {
            name: "EffectsPanel.SettingPersistentEffectsRightClickBehavior",
            hint: "EffectsPanel.SettingPersistentEffectsRightClickBehaviorHint",
            scope: "client",
            config: true,
            default: RIGHT_CLICK_BEHAVIOR.DIALOG,
            choices: rightClickBehaviors,
            type: String,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#TEMPORARY_EFFECTS_RIGHT_CLICK_BEHAVIOR, {
            name: "EffectsPanel.SettingTemporaryEffectsRightClickBehavior",
            hint: "EffectsPanel.SettingTemporaryEffectsRightClickBehaviorHint",
            scope: "client",
            config: true,
            default: RIGHT_CLICK_BEHAVIOR.DIALOG,
            choices: rightClickBehaviors,
            type: String,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#PERSISTENT_EFFECTS_SHIFT_RIGHT_CLICK_BEHAVIOR, {
            name: "EffectsPanel.SettingPersistentEffectsShiftRightClickBehavior",
            hint: "EffectsPanel.SettingPersistentEffectsShiftRightClickBehaviorHint",
            scope: "client",
            config: true,
            default: RIGHT_CLICK_BEHAVIOR.DELETE,
            choices: rightClickBehaviors,
            type: String,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#TEMPORARY_EFFECTS_SHIFT_RIGHT_CLICK_BEHAVIOR, {
            name: "EffectsPanel.SettingTemporaryEffectsShiftRightClickBehavior",
            hint: "EffectsPanel.SettingTemporaryEffectsShiftRightClickBehaviorHint",
            scope: "client",
            config: true,
            default: RIGHT_CLICK_BEHAVIOR.DELETE,
            choices: rightClickBehaviors,
            type: String,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#ALLOW_RIGHT_CLICK, {
            name: "EffectsPanel.SettingAllowRightClick",
            hint: "EffectsPanel.SettingAllowRightClickHint",
            scope: "world",
            config: true,
            default: String(CONST.USER_ROLES.GAMEMASTER),
            choices: userRoles,
            type: String,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#VIEW_PERMISSION, {
            name: "EffectsPanel.SettingViewPermission",
            hint: "EffectsPanel.SettingViewPermissionHint",
            scope: "world",
            config: true,
            default: String(CONST.USER_ROLES.PLAYER),
            choices: userRoles,
            type: String,
            onChange: () => getEffectsPanel()?.refresh(),
        });

        game.settings.register(MODULE_ID, this.#VIEW_DETAILS_PERMISSION, {
            name: "EffectsPanel.SettingViewDetailsPermission",
            hint: "EffectsPanel.SettingViewDetailsPermissionHint",
            scope: "world",
            config: true,
            default: String(CONST.USER_ROLES.PLAYER),
            choices: userRoles,
            type: String,
            onChange: () => getEffectsPanel()?.refresh(),
        });
    }

    /**
     * Returns the game setting for the icon size
     *
     * @returns a number representing the icon size
     */
    get iconSize(): number {
        return game.settings.get(MODULE_ID, this.#ICON_SIZE) as unknown as number;
    }

    /**
     * Returns the game setting for the persistent right-click behavior
     *
     * @returns the string representing the behavior
     */
    get persistentEffectsRightClickBehavior(): string {
        return game.settings.get(MODULE_ID, this.#PERSISTENT_EFFECTS_RIGHT_CLICK_BEHAVIOR) as unknown as string;
    }

    /**
     * Returns the game setting for the temporary right-click behavior
     *
     * @returns the string representing the behavior
     */
    get temporaryEffectsRightClickBehavior(): string {
        return game.settings.get(MODULE_ID, this.#TEMPORARY_EFFECTS_RIGHT_CLICK_BEHAVIOR) as unknown as string;
    }

    /**
     * Returns the game setting for the persistent shift right-click behavior
     *
     * @returns the string representing the behavior
     */
    get persistentEffectsShiftRightClickBehavior(): string {
        return game.settings.get(MODULE_ID, this.#PERSISTENT_EFFECTS_SHIFT_RIGHT_CLICK_BEHAVIOR) as unknown as string;
    }

    /**
     * Returns the game setting for the temporary shift right-click behavior
     *
     * @returns the string representing the behavior
     */
    get temporaryEffectsShiftRightClickBehavior(): string {
        return game.settings.get(MODULE_ID, this.#TEMPORARY_EFFECTS_SHIFT_RIGHT_CLICK_BEHAVIOR) as unknown as string;
    }

    /**
     * Returns the game setting for showing disabled effects
     *
     * @returns true if disabled effects should be shown
     */
    get showDisabledEffects(): boolean {
        return game.settings.get(MODULE_ID, this.#SHOW_DISABLED_EFFECTS) as unknown as boolean;
    }

    /**
     * Returns the game setting for showing persistent effects
     *
     * @returns true if persistent effects should be shown
     */
    get showPersistentEffects(): boolean {
        return game.settings.get(MODULE_ID, this.#SHOW_PERSISTENT_EFFECTS) as unknown as boolean;
    }

    /**
     * Returns the game setting for showing suppressed effects
     *
     * @returns true if suppressed effects should be shown
     */
    get showSuppressedEffects(): boolean {
        return game.settings.get(MODULE_ID, this.#SHOW_SUPPRESSED_EFFECTS) as unknown as boolean;
    }

    /**
     * Returns the game setting for showing duration overlays
     *
     * @returns true if overlays should be shown
     */
    get showDurationOverlays(): boolean {
        return game.settings.get(MODULE_ID, this.#SHOW_DURATION_OVERLAYS) as unknown as boolean;
    }

    /**
     * Returns the game setting for allowing deleting item effects
     *
     * @returns true if deleting item effects should be allowed
     */
    get allowRightClickingItemEffects(): boolean {
        return game.settings.get(MODULE_ID, this.#ALLOW_RIGHT_CLICKING_ITEM_EFFECTS) as unknown as boolean;
    }

    /**
     * Returns the game setting for allowing right-click
     *
     * @returns a number representing the chosen role
     */
    get allowRightClick(): number {
        return parseInt(game.settings.get(MODULE_ID, this.#ALLOW_RIGHT_CLICK) as unknown as string, 10);
    }

    /**
     * Returns the game setting for view permission
     *
     * @returns a number representing the chosen role
     */
    get viewPermission(): number {
        return parseInt(game.settings.get(MODULE_ID, this.#VIEW_PERMISSION) as unknown as string, 10);
    }

    /**
     * Returns the game setting for view details permission
     *
     * @returns a number representing the chosen role
     */
    get viewDetailsPermission(): number {
        return parseInt(game.settings.get(MODULE_ID, this.#VIEW_DETAILS_PERMISSION) as unknown as string, 10);
    }
}

export { Settings };
