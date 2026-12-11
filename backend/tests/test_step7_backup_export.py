from django.test import TestCase
from scripts.export_data import exporter_contenus
from scripts.seed import seed_all


class Step7ExportTests(TestCase):
    def test_export_contenus_portable(self):
        seed_all()
        export = exporter_contenus(include_leads=False)
        self.assertEqual(export['format_version'], '1.0')
        self.assertEqual(len(export['expertises']), 6)
        self.assertEqual(len(export['realisations']), 6)
        self.assertNotIn('demandes', export)
        self.assertEqual(export['reglages']['agence']['signature'], 'We create and connect.')
        self.assertEqual(export['reglages']['site']['duree_conservation'], 'À VALIDER PAR NEXUS')
