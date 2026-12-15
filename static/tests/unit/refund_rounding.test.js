// STeSI Consulting - Michele Di Croce
import { afterEach, test, expect } from "@odoo/hoot";
import { setupPosEnv } from "@point_of_sale/../tests/unit/utils";
import { definePosModels } from "@point_of_sale/../tests/unit/data/generate_model_definitions";
import { mountWithCleanup } from "@web/../tests/web_test_helpers";
import { PosOrder } from "@point_of_sale/app/models/pos_order";
import { Body } from "@l10n_it_pos/app/documents/fiscal_document/body/body";
import "@l10n_it_pos_refund_fix/overrides/pos_order";
import "@l10n_it_pos_refund_fix/overrides/body";

definePosModels();

// patchWithCleanup does not restore a getter between tests: override it once and
// let each test choose the value, with the real getter as the default.
let forcedRounding;
let owner = PosOrder.prototype;
while (owner && !Object.getOwnPropertyDescriptor(owner, "appliedRounding")) {
    owner = Object.getPrototypeOf(owner);
}
const original = Object.getOwnPropertyDescriptor(owner, "appliedRounding");
Object.defineProperty(PosOrder.prototype, "appliedRounding", {
    configurable: true,
    get() {
        return forcedRounding ?? original.get.call(this);
    },
});
afterEach(() => {
    forcedRounding = undefined;
});

const DISCOUNT = 1;
const SURCHARGE = 6;

async function mountBody(store, qty, rounding) {
    store.addNewOrder();
    const order = store.getOrder();
    order.pricelist_id = false;
    order.currency_id = store.config.currency_id;
    const product = store.models["product.template"].get(11);
    product.taxes_id[0].tax_group_id.pos_receipt_label = "label";
    await store.addLineToOrder({ product_tmpl_id: product, qty }, order);
    forcedRounding = rounding;
    return mountWithCleanup(Body, { props: { order } });
}

test("sale keeps the rounding adjustment type", async () => {
    const store = await setupPosEnv();
    // total rounded down: the printer must receive a discount
    const body = await mountBody(store, 1, -0.2);
    expect(body.adjustment.adjustmentType).toBe(DISCOUNT);
    expect(body.adjustment.amount).toBe("0.20");
});

test("sale rounded up keeps the surcharge type", async () => {
    const store = await setupPosEnv();
    const body = await mountBody(store, 1, 0.2);
    expect(body.adjustment.adjustmentType).toBe(SURCHARGE);
});

test("refund inverts the rounding adjustment type", async () => {
    const store = await setupPosEnv();
    // refund of a sale rounded down: appliedRounding is +0.20, the printer needs a discount
    const body = await mountBody(store, -1, 0.2);
    expect(body.order.isRefunded).toBe(true);
    expect(body.adjustment.adjustmentType).toBe(DISCOUNT);
    expect(body.adjustment.amount).toBe("0.20");
});

test("refund of a sale rounded up gets a surcharge", async () => {
    const store = await setupPosEnv();
    const body = await mountBody(store, -1, -0.2);
    expect(body.adjustment.adjustmentType).toBe(SURCHARGE);
});

test("no rounding means no adjustment", async () => {
    const store = await setupPosEnv();
    const body = await mountBody(store, -1, 0);
    expect(Boolean(body.adjustment)).toBe(false);
});
