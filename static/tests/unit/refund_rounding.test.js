// STeSI Consulting - Michele Di Croce
import { test, expect } from "@odoo/hoot";
import { setupPosEnv } from "@point_of_sale/../tests/unit/utils";
import { definePosModels } from "@point_of_sale/../tests/unit/data/generate_model_definitions";
import {
    getFilledOrderForPriceCheck,
    prepareRoundingVals,
} from "@point_of_sale/../tests/unit/accounting/utils";
import { mountWithCleanup } from "@web/../tests/web_test_helpers";
import { Body } from "@l10n_it_pos/app/documents/fiscal_document/body/body";
import "@l10n_it_pos_refund_fix/overrides/pos_order";
import "@l10n_it_pos_refund_fix/overrides/body";

definePosModels();

const DISCOUNT = 1;
const SURCHARGE = 6;

async function mountRoundedBody(roundingAmount, roundingMethod, isRefund) {
    const store = await setupPosEnv();
    const { cardPm } = prepareRoundingVals(store, roundingAmount, roundingMethod, false);
    const order = await getFilledOrderForPriceCheck(store);
    if (isRefund) {
        order.is_refund = true;
        order.lines.map((line) => line.setQuantity(-line.qty));
    }
    for (const line of order.lines) {
        for (const tax of line.tax_ids) {
            tax.tax_group_id.pos_receipt_label = "label";
        }
    }
    cardPm.it_payment_code = "0";
    cardPm.it_payment_index = 1;
    order.addPaymentline(cardPm);
    return mountWithCleanup(Body, { props: { order: order } });
}

test("rounding down a sale is sent as a discount", async () => {
    const document = await mountRoundedBody(1, "DOWN", false);
    expect(document.order.appliedRounding).toBe(-0.54);
    expect(document.adjustment.adjustmentType).toBe(DISCOUNT);
    expect(document.adjustment.amount).toBe("0.54");
});

test("rounding up a sale is sent as a surcharge", async () => {
    const document = await mountRoundedBody(0.05, "HALF-UP", false);
    expect(document.order.appliedRounding).toBe(0.01);
    expect(document.adjustment.adjustmentType).toBe(SURCHARGE);
    expect(document.adjustment.amount).toBe("0.01");
});

test("rounding down a refund is sent as a discount", async () => {
    // The refund lines are sent with positive amounts but the order is negative, so its
    // rounding is positive: a surcharge would make the refund exceed the original document.
    const document = await mountRoundedBody(1, "DOWN", true);
    expect(document.order.appliedRounding).toBe(0.54);
    expect(document.adjustment.adjustmentType).toBe(DISCOUNT);
    expect(document.adjustment.amount).toBe("0.54");
});

test("rounding up a refund is sent as a surcharge", async () => {
    const document = await mountRoundedBody(0.05, "HALF-UP", true);
    expect(document.order.appliedRounding).toBe(-0.01);
    expect(document.adjustment.adjustmentType).toBe(SURCHARGE);
    expect(document.adjustment.amount).toBe("0.01");
});
