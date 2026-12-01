# Crucible Effects Panel

A Crucible-specific panel of active effects for the selected token.

This is a rebase and refactor of [DFreds Effects Panel](https://github.com/DFreds/dfreds-effects-panel), rebuilt around Crucible's own active effect model: effect sections, suppression reasons, maintenance, condition rules, and Crucible's effect tags.

## Current behavior

- Effects are grouped with Crucible's own sections: temporary, persistent, suppressed, and disabled.
- Suppressed effects are shown instead of hidden, including effects awaiting maintenance, effects suppressed by incapacitation, and effects whose source is inactive.
- Maintained effects expose Crucible's **Maintain** action on the active combatant, except while the actor is incapacitated.
- Duration, status, damage-over-time, property, difficulty, and suppression tags come from Crucible's document and system tags.
- Hovering an effect icon shows Crucible's native effect card, including embedded condition rules.
- Clicking an effect icon pins the enriched description and tags in the panel.
- Right-clicking an effect uses the configured delete/disable behavior.
- Actor owners can remove an effect from the pinned detail view; item and affix effects stay protected unless explicitly allowed.
- Panel actions default to GM permission, while effect details default to player visibility.
- Persistent, suppressed, and disabled effects are shown by default.
- The panel uses Crucible's fonts, frame colors, tag rendering, and effect tooltips.

## Controls

- **Click**: pin or unpin the effect details.
- **Hover**: show the native Crucible effect card.
- **Right-click**: run the configured behavior, or open the delete/disable dialog.
- **Shift/Alt + right-click**: run the configured alternate behavior.
- **Double-click**: open the active effect configuration sheet.
- **Manage button**: choose which effects always show or hide in the panel.

## Install

Manifest URL:

```text
https://github.com/Ebonhawk3829/crucible-effects-panel/releases/latest/download/module.json
```

Requires Foundry VTT 14 and Crucible 0.11.3 or later. Compatibility is verified through Crucible 0.12.0.

## Development

```bash
npm install
npm run build
```

Other scripts: `npm run watch`, `npm run hot`, `npm run lint`, and `npm run link`.

## Attribution

Based on [DFreds Effects Panel](https://github.com/DFreds/dfreds-effects-panel) by Derek Fredrickson (DFreds), used under the MIT license. This fork is not affiliated with DFreds or Foundry Gaming LLC.

## License

MIT. See [LICENSE](LICENSE).
