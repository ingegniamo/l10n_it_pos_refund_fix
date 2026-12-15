# STeSI Consulting - Michele Di Croce
# License OPL-1 (https://www.odoo.com/documentation/user/19.0/legal/licenses/licenses.html).
{
    'name': "Italian POS Refund Discount Fix",
    'summary': "Print POS refunds as reso instead of storno on Epson RT fiscal printers: global discount and rounding",
    'license': 'OPL-1',
    'author': "STeSI Consulting",
    'category': 'Point of Sale',
    'version': '19.0.1.1.0',
    'website': 'https://github.com/ingegniamo/l10n_it_pos_refund_fix',
    'depends': ['l10n_it_pos'],
    'assets': {
        'point_of_sale._assets_pos': [
            'l10n_it_pos_refund_fix/static/src/**/*',
        ],
        'web.assets_unit_tests': [
            'l10n_it_pos_refund_fix/static/src/overrides/**/*',
            'l10n_it_pos_refund_fix/static/tests/unit/**/*',
        ],
    },
}
