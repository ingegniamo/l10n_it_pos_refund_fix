# STeSI Consulting - Michele Di Croce
# License OPL-1 (https://www.odoo.com/documentation/user/19.0/legal/licenses/licenses.html).
from odoo.tests import HttpCase, tagged


@tagged('post_install', '-at_install')
class TestRefundRoundingJS(HttpCase):
    def test_refund_rounding_hoot(self):
        self.browser_js(
            '/web/tests?headless&loglevel=2&filter=l10n_it_pos_refund_fix/unit/refund_rounding',
            "",
            "",
            login='admin',
            timeout=600,
            success_signal="[HOOT] Test suite succeeded",
        )
