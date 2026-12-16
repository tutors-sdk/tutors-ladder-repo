import { t } from "@tutors/i18n";
import { toaster } from "@tutors/ui-primitives/utils/toaster";
/**
 * Tell the educator when a lock change from Educator Control or a card's Unlock button was not saved
 * (Rule 0657). The switch is already back on the previous setting, so trying again is the same action.
 */
export async function reportLockChange(change) {
    const result = await change;
    if (result === "unsaved")
        toaster.error({ title: t("lecturer.locks.unsaved"), description: t("lecturer.locks.unsavedHelp") });
    return result;
}
