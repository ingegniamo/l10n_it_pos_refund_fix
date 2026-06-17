// STeSI Consulting - Michele Di Croce
import { PosOrder } from "@point_of_sale/app/models/pos_order";
import { patch } from "@web/core/utils/patch";

patch(PosOrder.prototype, {
    // EXTENDS 'l10n_it_pos'
    // pos_discount reapplies the global discount line on refund orders with a
    // positive quantity, so the base check every(qty < 0) returns false and the
    // fiscal header drops the printRecMessage (messageType 4) that marks the
    // receipt as a return. Detect the refund by linkage instead, ignoring the
    // discount and reward lines that never carry a negative quantity.
    get isRefunded() {
        const lines = this.lines.filter(
            (line) => !line.isDiscountLine && !line.is_reward_line
        );
        return lines.length > 0 && lines.every((line) => line.qty < 0);
    },
});
