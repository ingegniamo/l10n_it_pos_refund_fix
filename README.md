# Italian POS Refund Discount Fix

[![License: OPL-1](https://img.shields.io/badge/licence-OPL--1-F1972B)](https://www.odoo.com/documentation/user/19.0/legal/licenses/licenses.html)

Refunds of Point of Sale orders print on Epson RT fiscal printers as a void
(**storno**) instead of a return (**reso**) in two cases, both fixed here for the
`l10n_it_pos` fiscal document:

1. The order carries a `pos_discount` global discount: the refunded amount also
   drops the discount.
2. The order has a cash rounding: the rounding adjustment reaches the printer with
   the wrong type and the refund exceeds the original document.

## The problem

On Odoo 19 `pos_discount` reapplies the global discount line on refund orders with
a **positive** quantity and inconsistent price signs (positive `price_unit`,
negative subtotal). Two effects follow in `l10n_it_pos`:

| Layer | Base behavior | Result |
|---|---|---|
| `PosOrder.isRefunded` | `every(qty < 0)` | the positive discount line flips it to `false`, so the header skips the `printRecMessage` (messageType 4) that marks the receipt as a return |
| Fiscal document body | keys the discount on the price sign | the line falls through to `printRecItem` (a sale line) inside the refund |

The RT receives a sale line and no return reference, so it voids the receipt.

The same flow works on Odoo 18, where `pos_discount` does not reapply the discount
line on refunds.

### Rounding on refunds

Refund lines reach the printer with positive amounts, but `appliedRounding` keeps the
sign of the negative order. Example with a rounding discount:

| | Odoo | Sent to the printer | Expected |
|---|---|---|---|
| Sale | 39.20 - 0.20 = 39.00 | 39.20, discount 0.20 = 39.00 | OK |
| Refund | -39.20 + 0.20 = -39.00 | 39.20, **surcharge** 0.20 = 39.40 | 39.20, discount 0.20 = 39.00 |

The refund of 39.40 exceeds the original document of 39.00. The RT refuses it and
prints "ANNULLO" in place of the return, and the daily totals leave the refund out.
Epson ePOS Fiscal Print Solution Development Guide Rev. U lists `adjustmentType` 1 as
a discount and 6 as a surcharge on the subtotal (5.4.12), and says the totals of a
refund cannot exceed those of the original document (5.5).

## The fix

Three `patch()` overrides, no change to core or to `l10n_it_pos`:

- `PosOrder.isRefunded` detects the refund by line linkage and ignores the
  discount and reward lines (which never carry a negative quantity).
- The fiscal document body forces the global discount line back to the
  `printRecItemAdjustment` branch, so it prints as the adjustment already used on
  sales.
- `Body.setup` reverses the rounding adjustment type on refunds: a rounding down goes
  to the printer as a discount (1) and a rounding up as a surcharge (6), like on the
  sale. This part works without `pos_discount`.

## Tests

Hoot unit tests (`static/tests/unit/refund_rounding.test.js`), run by
`tests/test_js.py` in headless Chrome:
`odoo-bin -d <db> -u l10n_it_pos_refund_fix --test-enable --test-tags /l10n_it_pos_refund_fix`.

## Requirements

- `l10n_it_pos`
- The global discount fix is effective only when `pos_discount` is also installed; the rounding fix does not need it.

## Changelog

### 19.0.1.1.0
- Fix: refunds with a rounding adjustment no longer send a surcharge in place of a discount, so the RT accepts them as returns instead of printing "ANNULLO". Moved here from `l10n_it_pos_printer_fix`.
- Add Hoot unit tests for the rounding adjustment type and a Python test that runs them.

### 19.0.1.0.0
- First release: refunds with a global discount print as reso.

## Credits

Authors: STeSI Consulting

Contributors: Michele Di Croce — dicroce.m@stesi.consulting
