// STeSI Consulting - Michele Di Croce
import { Body } from "@l10n_it_pos/app/documents/fiscal_document/body/body";
import { patch } from "@web/core/utils/patch";

patch(Body.prototype, {
    // EXTENDS 'l10n_it_pos'
    // On a refund the global discount line keeps a positive price, so the base
    // getter keys it on the price sign and routes it to printRecItem (a sale
    // line) inside the reso, which the RT voids. Force it back to the
    // global-discount branch so it prints as the printRecItemAdjustment already
    // used on sales.
    get lines() {
        const lines = super.lines;
        return lines.map((entry, index) => {
            const line = this.order.lines[index];
            if (line?.isDiscountLine && !entry.isRefund && !entry.isGlobalDiscount) {
                return { ...entry, isGlobalDiscount: true };
            }
            return entry;
        });
    },
});
