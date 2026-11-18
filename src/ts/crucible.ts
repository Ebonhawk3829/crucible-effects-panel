const EFFECT_SECTIONS = ["temporary", "persistent", "suppressed", "disabled"] as const;

type EffectSection = (typeof EFFECT_SECTIONS)[number];

interface CrucibleEffectTag {
    label?: string;
    tooltipType?: string;
    tooltip?: string;
    cssClasses?: string;
    color?: { css: string };
    dataset?: Record<string, string>;
    unmet?: boolean;
}

interface CrucibleTagSet {
    [key: string]: string | CrucibleEffectTag | undefined;
}

interface CrucibleEffectTags {
    context?: {
        section?: EffectSection;
        t?: number;
    };
    activation?: CrucibleTagSet;
    statuses?: CrucibleTagSet;
}

interface CrucibleMaintainAction {
    cost?: {
        focus?: string;
    };
    use?: () => Promise<unknown>;
}

interface CrucibleEffectSystem {
    suppression?: Record<string, boolean | undefined>;
    getTags?: () => CrucibleTagSet;
    getMaintainAction?: () => CrucibleMaintainAction | null;
}

type CrucibleEffect = ActiveEffect<Actor | Item | null> & {
    getTags?: () => CrucibleEffectTags;
};

export { EFFECT_SECTIONS };
export type {
    CrucibleEffect,
    CrucibleEffectSystem,
    CrucibleEffectTag,
    CrucibleEffectTags,
    CrucibleMaintainAction,
    CrucibleTagSet,
    EffectSection,
};
