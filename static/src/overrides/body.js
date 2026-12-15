// STeSI Consulting - Michele Di Croce
import { Body } from "@l10n_it_pos/app/documents/fiscal_document/body/body";
import { patch } from "@web/core/utils/patch";

patch(Body.prototype, {
    // EXTENDS 'l10n_it_pos'
    // The lines of a refund reach the RT with positive amounts, but appliedRounding
    // keeps the sign of the negative order. A sale rounded down (39.20 to 39.00) gives
    // a refund with a positive rounding, which the base setup sends as a surcharge
    // (adjustmentType 6): the RT gets 39.40 for an original document of 39.00 and voids
    // the refund. Reverse the adjustment type on refunds.
    setup() {
        super.setup(...arguments);
        if (this.adjustment && this.order.isRefunded) {
            const SURCHARGE = 6;
            const DISCOUNT = 1;
            this.adjustment.adjustmentType =
                this.adjustment.adjustmentType === SURCHARGE ? DISCOUNT : SURCHARGE;
        }
    },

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
