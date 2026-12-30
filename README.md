# Italian POS Refund Discount Fix

[![License: OPL-1](https://img.shields.io/badge/licence-OPL--1-F1972B)](https://www.odoo.com/documentation/user/19.0/legal/licenses/licenses.html)

Refunds of Point of Sale orders that carry a `pos_discount` global discount print
on Epson RT fiscal printers as a void (**storno**) instead of a return (**reso**),
and the refunded amount drops the discount. This module fixes both, for the
`l10n_it_pos` fiscal document.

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

## The fix

Two `patch()` overrides, no change to core or to `l10n_it_pos`:

- `PosOrder.isRefunded` detects the refund by line linkage and ignores the
  discount and reward lines (which never carry a negative quantity).
- The fiscal document body forces the global discount line back to the
  `printRecItemAdjustment` branch, so it prints as the adjustment already used on
  sales.

## Requirements

- `l10n_it_pos`
- Effective only when `pos_discount` is also installed (otherwise no-op).

## Changelog

### 19.0.1.2.0
- Remove the refund rounding fix added in 19.0.1.1.0: `l10n_it_pos` 19.0 now reverses the
  rounding adjustment on refunds. The module keeps only the global discount fix.

### 19.0.1.1.0
- Reverse the rounding adjustment type on refunds (now in `l10n_it_pos`, see 19.0.1.2.0).

### 19.0.1.0.0
- First release: refunds with a global discount print as reso.

## Credits

Authors: STeSI Consulting

Contributors: Michele Di Croce — dicroce.m@stesi.consulting
