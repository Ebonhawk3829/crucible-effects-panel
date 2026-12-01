import Draggable from "draggable";

import {
    ApplicationClosingOptions,
    ApplicationConfiguration,
    ApplicationRenderOptions,
} from "@client/applications/_types.mjs";
import type { NotificationOptions } from "@client/applications/ui/notifications.mjs";
import { Settings } from "../settings.ts";
import { EFFECT_DISPLAY, MODULE_ID, RIGHT_CLICK_BEHAVIOR, USER_FLAGS } from "../constants.ts";
import {
    clearEffectOverrides,
    deleteEffectOverride,
    getEffectOverrides,
    setEffectOverride,
} from "../utils/effectOverrides.ts";
import {
    CrucibleEffect,
    CrucibleEffectSystem,
    CrucibleEffectTag,
    CrucibleEffectTags,
    CrucibleTagSet,
    EFFECT_SECTIONS,
    EffectSection,
} from "../crucible.ts";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { TextEditor } = foundry.applications.ux;

type SceneActor = Actor<TokenDocument<Scene> | null> | null;
type PanelEffect = CrucibleEffect;

interface EffectView {
    id: string;
    uuid: string;
    name: string;
    img: string;
    tint: string;
    section: EffectSection;
    sortTime: number;
    tags: CrucibleTagSet;
    isHidden: boolean;
    disabled: boolean;
    suppressed: boolean;
    expired: boolean;
    isTemporary: boolean;
    overlay: boolean;
    maintain: string | null;
    canRemove: boolean;
    descriptionHTML: string;
    parentDescriptionHTML: string | null;
    parentName: string | null;
}

interface EffectSectionView {
    id: EffectSection;
    label: string;
    effects: EffectView[];
    showDivider: boolean;
}

interface ViewData {
    effectSections: EffectSectionView[];
    canViewEffectsPanel: boolean;
    canViewEffectDetails: boolean;
    showDurationOverlays: boolean;
    hasEffects: boolean;
    isManageMode: boolean;
    iconSize: number;
    itemSize: number;
    badgeSize: number;
}

class EffectsPanelAppV2 extends HandlebarsApplicationMixin(ApplicationV2) {
    refresh: () => void;

    #settings: Settings;
    #draggable: Draggable | null = null;

    #currentShownEffectInfoId: string | null = null;
    #isManageMode = false;
    #wasDragged = false;

    constructor(options?: DeepPartial<ApplicationConfiguration>) {
        super(options);
        this.refresh = foundry.utils.debounce(this.render.bind(this), 100);

        this.#settings = new Settings();
    }

    static override DEFAULT_OPTIONS: DeepPartial<ApplicationConfiguration> = {
        id: "crucible-effects-panel",
        window: {
            frame: false,
            minimizable: false,
            resizable: false,
            positioned: true,
        },
    };

    static override PARTS = {
        effectsPanel: {
            id: "content",
            template: "modules/crucible-effects-panel/templates/effects-panel.hbs",
        },
    };

    resetCurrentShownEffectInfoId(): void {
        this.#currentShownEffectInfoId = null;
    }

    exitManageMode(): void {
        this.#isManageMode = false;
    }

    #resolveVisibility(
        effect: PanelEffect,
        section: EffectSection,
        overrides: Record<string, string> = getEffectOverrides(),
    ): boolean {
        const override = overrides[this.#overrideKey(effect)];

        if (override) return override === EFFECT_DISPLAY.SHOW;

        return this.#inheritedVisibility(effect, section);
    }

    #overrideKey(effect: PanelEffect): string {
        return effect.name.slugify().replaceAll(".", "-");
    }

    #inheritedVisibility(effect: PanelEffect, section: EffectSection): boolean {
        if (section === "disabled") return this.#settings.showDisabledEffects;
        if (section === "suppressed") return this.#settings.showSuppressedEffects;
        if (section === "temporary") return true;
        if (effect.showIcon === CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS) return true;
        return this.#settings.showPersistentEffects;
    }

    async #toggleEffectVisibility(effect: PanelEffect): Promise<void> {
        const key = this.#overrideKey(effect);
        const section = this.#getEffectSection(effect);
        const shouldShow = !this.#resolveVisibility(effect, section);

        if (shouldShow === this.#inheritedVisibility(effect, section)) {
            await deleteEffectOverride(key);
        } else {
            await setEffectOverride(key, shouldShow ? EFFECT_DISPLAY.SHOW : EFFECT_DISPLAY.HIDE);
        }

        this.refresh();
    }

    protected override async _prepareContext(_options: ApplicationRenderOptions): Promise<object> {
        const actor = this.actor;
        const effects = this.#actorEffects;
        const token = this.token;
        const overrides = getEffectOverrides();
        const canViewEffectDetails = game.user.role >= this.#settings.viewDetailsPermission;

        const visibleEffects = effects
            .map((effect) => {
                const section = this.#getEffectSection(effect);
                return {
                    effect,
                    section,
                    isHidden: !this.#resolveVisibility(effect, section, overrides),
                };
            })
            .filter(({ isHidden }) => !isHidden || this.#isManageMode);

        const views = await Promise.all(
            visibleEffects.map(({ effect, section, isHidden }) =>
                this.#prepareEffectView({
                    effect,
                    section,
                    isHidden,
                    actor,
                    token,
                    canViewEffectDetails,
                }),
            ),
        );

        const iconSize = this.#settings.iconSize;

        return {
            effectSections: this.#buildSections(views),
            canViewEffectsPanel: game.user.role >= this.#settings.viewPermission,
            canViewEffectDetails,
            showDurationOverlays: this.#settings.showDurationOverlays,
            hasEffects: effects.length > 0,
            isManageMode: this.#isManageMode,
            iconSize,
            itemSize: iconSize + 8,
            badgeSize: Math.max(8, Math.round(iconSize * (15 / 42))),
        } satisfies ViewData;
    }

    async #prepareEffectView({
        effect,
        section,
        isHidden,
        actor,
        token,
        canViewEffectDetails,
    }: {
        effect: PanelEffect;
        section: EffectSection;
        isHidden: boolean;
        actor: SceneActor | Actor<null> | null;
        token: TokenDocument | foundry.data.PrototypeToken<Actor> | null;
        canViewEffectDetails: boolean;
    }): Promise<EffectView> {
        const documentTags: CrucibleEffectTags = effect.getTags?.() ?? {};
        const system = (effect as unknown as { system?: CrucibleEffectSystem }).system;
        const tags = this.#mergeTags(documentTags, system?.getTags?.() ?? {});
        const itemParent = effect.parent instanceof Item ? effect.parent : null;

        if (canViewEffectDetails && !tags.duration) {
            tags.duration = this.#formatDuration(effect);
        }

        const description = typeof effect.description === "string" ? effect.description : "";
        let descriptionHTML = "";
        let parentDescriptionHTML: string | null = null;

        if (canViewEffectDetails) {
            descriptionHTML = await TextEditor.enrichHTML(this.#replaceTokenVariables(description, token), {
                relativeTo: effect,
            });

            if (!descriptionHTML && itemParent) {
                const parentDescription = this.#getItemDescription(itemParent);
                if (parentDescription) {
                    parentDescriptionHTML = await TextEditor.enrichHTML(
                        this.#replaceTokenVariables(parentDescription, token),
                        { relativeTo: itemParent },
                    );
                }
            }
        }

        return {
            id: effect.id ?? "",
            uuid: effect.uuid ?? "",
            name: effect.name,
            img: effect.img ?? "",
            tint: effect.tint?.css ?? "",
            section,
            sortTime: documentTags.context?.t ?? Number.POSITIVE_INFINITY,
            tags,
            isHidden,
            disabled: section === "disabled",
            suppressed: section === "suppressed",
            expired: effect.duration.expired,
            isTemporary: section === "temporary",
            overlay: Boolean(effect.flags?.core?.overlay),
            maintain: this.#prepareMaintain(effect, actor, system),
            canRemove: this.#canRemoveEffect(effect, actor),
            descriptionHTML,
            parentDescriptionHTML,
            parentName: itemParent?.name ?? null,
        };
    }

    #mergeTags(documentTags: CrucibleEffectTags, systemTags: CrucibleTagSet): CrucibleTagSet {
        const tags: CrucibleTagSet = { ...systemTags };
        const activation = documentTags.activation ?? {};

        for (const [key, value] of Object.entries(activation) as [string, string | CrucibleEffectTag | undefined][]) {
            if (value !== undefined) tags[key] = value;
        }

        for (const [key, value] of Object.entries(documentTags.statuses ?? {}) as [
            string,
            string | CrucibleEffectTag | undefined,
        ][]) {
            if (tags[key] === undefined && value !== undefined) {
                tags[key] =
                    typeof value === "string"
                        ? {
                              label: value,
                              tooltipType: "condition",
                              dataset: { condition: key },
                          }
                        : value;
            }
        }

        return tags;
    }

    #getItemDescription(item: Item): string {
        const system = (item as unknown as { system?: { description?: unknown } }).system;
        const description = system?.description;

        if (typeof description === "string") return description;

        if (description && typeof description === "object") {
            const richDescription = description as { public?: string; value?: string };
            return richDescription.public ?? richDescription.value ?? "";
        }

        return "";
    }

    #formatDuration(effect: PanelEffect): string {
        if (effect.duration.value === Infinity) {
            return game.i18n.localize("EffectsPanel.Unlimited");
        }

        return effect.duration.label ?? `${effect.duration.value} ${effect.duration.units}`;
    }

    #prepareMaintain(
        effect: PanelEffect,
        actor: SceneActor | Actor<null> | null,
        system: CrucibleEffectSystem | undefined,
    ): string | null {
        if (!actor || !system?.suppression?.maintenance) return null;
        if ((actor as unknown as { isIncapacitated?: boolean }).isIncapacitated) return null;

        const maintainedEffects = (actor as unknown as { maintainedEffects?: PanelEffect[] }).maintainedEffects;
        if (!maintainedEffects?.includes(effect)) return null;
        if (game.combat?.combatant?.actor !== actor) return null;

        const action = system.getMaintainAction?.();
        return action?.cost?.focus
            ? game.i18n.localize("EffectsPanel.MaintainCost").replace("{cost}", action.cost.focus)
            : game.i18n.localize("EffectsPanel.Maintain");
    }

    #canRemoveEffect(effect: PanelEffect, actor: SceneActor | Actor<null> | null): boolean {
        if (!actor?.testUserPermission(game.user, "OWNER")) return false;
        if (game.user.role < this.#settings.allowRightClick) return false;
        if (effect.parent instanceof Item && !this.#settings.allowRightClickingItemEffects) return false;
        return true;
    }

    #buildSections(effects: EffectView[]): EffectSectionView[] {
        const sections: EffectSectionView[] = [];
        let showDivider = false;

        for (const section of EFFECT_SECTIONS) {
            const sectionEffects = effects
                .filter((effect) => effect.section === section)
                .sort((a, b) => a.sortTime - b.sortTime || a.name.localeCompare(b.name));

            if (!sectionEffects.length) continue;

            sections.push({
                id: section,
                label: game.i18n.localize(`EffectsPanel.Section${section.capitalize()}`),
                effects: sectionEffects,
                showDivider,
            });
            showDivider = true;
        }

        return sections;
    }

    #getEffectSection(effect: PanelEffect): EffectSection {
        const section = effect.getTags?.().context?.section;
        if (section && EFFECT_SECTIONS.includes(section)) return section;
        if (effect.disabled) return "disabled";
        if (effect.isTemporary) return "temporary";
        return "persistent";
    }

    protected override async _onRender(context: object, options: ApplicationRenderOptions): Promise<void> {
        await super._onRender(context, options);

        this.#initClickListeners();

        // A refresh can occur after the element left the DOM due to debounce
        if (!this.element.isConnected) return;

        this.#draggable?.destroy();

        const leftPosition = this.#getLeftPosition();
        this.#draggable = new Draggable(this.element, {
            limit: this.#dragLimit(leftPosition),
            threshold: 10,
            onDragStart: () => {
                this.#wasDragged = true;
            },
            onDragEnd: (_element: HTMLElement, _x: number, y: number) => {
                setTimeout(() => {
                    this.#resetZIndex();
                }, 100);
                game.user.setFlag(MODULE_ID, USER_FLAGS.TOP_POSITION, y);
                setTimeout(() => {
                    this.#wasDragged = false;
                }, 0);
            },
        });

        this.setPosition({
            left: leftPosition,
            top: this.#getTopPosition(),
        });

        if (this.#currentShownEffectInfoId) {
            const effectInfo = this.element.querySelector<HTMLElement>(
                `[data-effect-id="${this.#currentShownEffectInfoId}"] .effect-info`,
            );
            if (effectInfo) effectInfo.style.display = "block";
        }
    }

    protected override _preClose(_options: ApplicationClosingOptions): Promise<void> {
        this.#draggable?.destroy();
        return Promise.resolve();
    }

    updateLeftPosition(): void {
        if (!this.#draggable) return;
        if (!this.element?.isConnected) return;

        const leftPosition = this.#getLeftPosition();
        this.element.style.left = `${leftPosition}px`;

        // Keep the draggable's horizontal lock in sync with the new position so
        // a subsequent drag does not snap the panel back to its old location.
        this.#draggable.setLimit(this.#dragLimit(leftPosition));
    }

    #getLeftPosition(): number {
        const { uiScale } = game.settings.get("core", "uiConfig") as unknown as {
            uiScale: number;
        };

        const panelWidth = this.element.clientWidth;
        const padding = 18 * uiScale;
        const rightUiLeftEdge = this.#getRightUiLeftEdge();

        return rightUiLeftEdge - padding - panelWidth;
    }

    #getRightUiLeftEdge(): number {
        const edges: number[] = [];

        const sidebar = document.getElementById("sidebar");
        if (sidebar) {
            edges.push(sidebar.getBoundingClientRect().left);
        }

        const isWebrtcRight = ui.webrtc?.element?.classList.contains("right") ?? false;
        if (isWebrtcRight && ui.webrtc?.element) {
            edges.push(ui.webrtc.element.getBoundingClientRect().left);
        }

        if (edges.length === 0) return window.innerWidth;

        return Math.min(...edges);
    }

    #dragLimit(leftPosition: number): { x: [number, number]; y: [number, number] } {
        return {
            x: [leftPosition, leftPosition],
            y: [0, window.innerHeight - 42],
        };
    }

    #getTopPosition(): number {
        return (game.user.getFlag(MODULE_ID, USER_FLAGS.TOP_POSITION) as number | undefined) ?? 12;
    }

    #resetZIndex(): void {
        this.element.style.zIndex = "30";
    }

    #initClickListeners(): void {
        for (const icon of this.element.querySelectorAll<HTMLElement>("div.effect-icon-container")) {
            icon.addEventListener("click", this.#onIconClick.bind(this));
            icon.addEventListener("contextmenu", this.#onIconRightClick.bind(this));
            icon.addEventListener("dblclick", this.#onIconDoubleClick.bind(this));
        }

        for (const button of this.element.querySelectorAll<HTMLElement>("button.effect-maintain")) {
            button.addEventListener("click", this.#onMaintainClick.bind(this));
        }

        for (const button of this.element.querySelectorAll<HTMLElement>("button.effect-remove")) {
            button.addEventListener("click", this.#onRemoveClick.bind(this));
        }

        const manageToggle = this.element.querySelector<HTMLElement>("button.manage-toggle");
        manageToggle?.addEventListener("click", this.#onManageToggleClick.bind(this));
        manageToggle?.addEventListener("contextmenu", this.#onManageToggleRightClick.bind(this));
    }

    #onManageToggleClick(): void {
        if (this.#wasDragged) return;

        this.#resetZIndex();

        this.#isManageMode = !this.#isManageMode;

        this.#currentShownEffectInfoId = null;

        this.refresh();
    }

    async #onManageToggleRightClick(event: MouseEvent): Promise<void> {
        event.preventDefault();

        this.#resetZIndex();

        const confirmed = await DialogV2.confirm({
            window: {
                title: game.i18n.localize("EffectsPanel.ResetEffectDisplayOverrides"),
                controls: [],
            },
            position: {
                width: 300,
                top: event.clientY,
                left: event.clientX - 300 - 18,
            },
            content: `<p>${game.i18n.localize("EffectsPanel.ResetEffectDisplayOverridesContent")}</p>`,
            rejectClose: false,
        });

        if (!confirmed) return;

        await clearEffectOverrides();
        this.refresh();
    }

    #onIconClick(event: Event): void {
        if (event.currentTarget === null) return;

        if (this.#wasDragged) return;

        this.#resetZIndex();

        if (this.#isManageMode) {
            this.#onManageModeIconClick(event);
            return;
        }

        const effectItem = (event.currentTarget as HTMLElement).closest<HTMLElement>(".effect-item");
        const effectInfo = effectItem?.querySelector<HTMLElement>(".effect-info");
        if (!effectItem || !effectInfo) return;

        const effectId = effectItem.dataset.effectId;

        if (effectInfo.style.display === "block") {
            effectInfo.style.display = "none";
            this.#currentShownEffectInfoId = null;
        } else {
            for (const info of this.element.querySelectorAll<HTMLElement>(".effect-info")) {
                info.style.display = "none";
            }
            effectInfo.style.display = "block";
            this.#currentShownEffectInfoId = effectId ?? null;
        }
    }

    #onManageModeIconClick(event: Event): void {
        const effect = this.#effectFromEvent(event);
        if (!effect) return;

        this.#toggleEffectVisibility(effect);
    }

    async #onIconRightClick(event: MouseEvent): Promise<void> {
        if (event.currentTarget === null) return;

        if (this.#wasDragged) return;

        this.#resetZIndex();

        if (this.#isManageMode) return;

        const effect = this.#effectFromEvent(event);
        if (!effect) return;

        if (!this.#canRemoveEffect(effect, this.actor)) return;

        const section = this.#getEffectSection(effect);
        const rightClickBehavior = this.#getRightClickBehavior({
            isTemporary: section === "temporary",
            isShiftOrAlt: event.shiftKey || event.altKey,
        });

        await this.#handleEffectChange({
            eventX: event.clientX,
            eventY: event.clientY,
            effect,
            rightClickBehavior,
        });
    }

    #getRightClickBehavior({ isTemporary, isShiftOrAlt }: { isTemporary: boolean; isShiftOrAlt: boolean }): string {
        if (isTemporary && isShiftOrAlt) {
            return this.#settings.temporaryEffectsShiftRightClickBehavior;
        } else if (!isTemporary && isShiftOrAlt) {
            return this.#settings.persistentEffectsShiftRightClickBehavior;
        } else if (isTemporary) {
            return this.#settings.temporaryEffectsRightClickBehavior;
        } else {
            return this.#settings.persistentEffectsRightClickBehavior;
        }
    }

    async #handleEffectChange({
        eventX,
        eventY,
        effect,
        rightClickBehavior,
    }: {
        eventX: number;
        eventY: number;
        effect: PanelEffect;
        rightClickBehavior: string;
    }): Promise<void> {
        if (effect.parent instanceof Item && !this.#settings.allowRightClickingItemEffects) {
            const item = effect.parent;
            ui.notifications.warn(game.i18n.localize("EffectsPanel.DisablingOrDeletingItemEffectsNotAllowed"), {
                actions: [
                    {
                        label: game.i18n.localize("EffectsPanel.OpenItem"),
                        icon: "fas fa-suitcase",
                        callback: () => item.sheet?.render(true),
                    },
                ],
            } as NotificationOptions);
            return;
        }

        if (rightClickBehavior === RIGHT_CLICK_BEHAVIOR.DIALOG) {
            const content = game.i18n.localize("EffectsPanel.DeleteOrDisableEffectContent", {
                effect: foundry.utils.escapeHTML(effect.name),
            });

            await DialogV2.wait({
                window: {
                    title: game.i18n.localize("EffectsPanel.DeleteOrDisableEffect"),
                    controls: [],
                },
                position: {
                    width: 300,
                    top: eventY,
                    left: eventX - 300 - 18,
                },
                content: `<p>${content}</p>`,
                buttons: [
                    {
                        action: "delete",
                        label: game.i18n.localize("EffectsPanel.Delete"),
                        icon: "fa-solid fa-trash",
                        callback: async () => {
                            await effect.delete();
                        },
                    },
                    {
                        action: "disable",
                        label: effect.disabled
                            ? game.i18n.localize("EffectsPanel.Enable")
                            : game.i18n.localize("EffectsPanel.Disable"),
                        icon: effect.disabled ? "fas fa-check" : "fas fa-close",
                        callback: async () => {
                            await effect.update({
                                disabled: !effect.disabled,
                            });
                        },
                    },
                ],
            });
        } else if (rightClickBehavior === RIGHT_CLICK_BEHAVIOR.DELETE) {
            await effect.delete();
        } else if (rightClickBehavior === RIGHT_CLICK_BEHAVIOR.DISABLE) {
            await effect.update({ disabled: !effect.disabled });
        }
    }

    async #onMaintainClick(event: MouseEvent): Promise<void> {
        event.preventDefault();
        event.stopPropagation();

        const effect = this.#effectFromEvent(event);
        if (!effect) return;

        const system = (effect as unknown as { system?: CrucibleEffectSystem }).system;
        await system?.getMaintainAction?.()?.use?.();

        this.refresh();
    }

    async #onRemoveClick(event: MouseEvent): Promise<void> {
        event.preventDefault();
        event.stopPropagation();

        const effect = this.#effectFromEvent(event);
        if (!effect) return;
        if (!this.#canRemoveEffect(effect, this.actor)) return;

        const confirmed = await DialogV2.confirm({
            window: {
                title: game.i18n.localize("EffectsPanel.RemoveEffect"),
                controls: [],
            },
            content: `<p>${game.i18n
                .localize("EffectsPanel.RemoveEffectContent")
                .replace("{effect}", foundry.utils.escapeHTML(effect.name))}</p>`,
            rejectClose: false,
        });

        if (!confirmed) return;

        await effect.delete();
        this.refresh();
    }

    #onIconDoubleClick(event: Event): void {
        if (event.currentTarget === null) return;

        if (this.#isManageMode) return;

        this.#effectFromEvent(event)?.sheet?.render(true);
    }

    #effectFromEvent(event: Event): PanelEffect | undefined {
        const effectItem = (event.currentTarget as HTMLElement).closest<HTMLElement>(".effect-item");
        const effectId = effectItem?.dataset.effectId;

        return this.#getActorEffects(this.actor).find((effect) => effect.id === effectId);
    }

    get #actorEffects(): PanelEffect[] {
        return this.#getActorEffects(this.actor);
    }

    get actor(): SceneActor | Actor<null> | null {
        const userActor = game.user?.character as Actor<null> | null;
        return canvas.tokens.controlled[0]?.actor ?? userActor ?? null;
    }

    get token(): TokenDocument | foundry.data.PrototypeToken<Actor> | null {
        const controlledToken = canvas.tokens.controlled[0]?.document;
        if (controlledToken) return controlledToken;

        const actor = this.actor;
        return actor?.token ?? actor?.prototypeToken ?? null;
    }

    /**
     * Replaces `{{token.<path>}}` placeholders in the given text with the
     * matching property on the base token (e.g. `{{token.name}}`). Any path
     * available on the token document is supported. Unknown paths are left
     * untouched.
     */
    #replaceTokenVariables(text: string, token: TokenDocument | foundry.data.PrototypeToken<Actor> | null): string {
        if (!token || !text) return text;

        return text.replace(/\{\{\s*token\.([\w.-]+)\s*\}\}/g, (match, path: string) => {
            const value = foundry.utils.getProperty(token, path);
            return value !== undefined && value !== null ? String(value) : match;
        });
    }

    #getActorEffects(actor: SceneActor | Actor<null> | null): PanelEffect[] {
        return [...(actor?.allApplicableEffects() ?? [])] as unknown as PanelEffect[];
    }
}

export { EffectsPanelAppV2 };
