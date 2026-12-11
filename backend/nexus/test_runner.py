import shutil
import tempfile
from django.test.runner import DiscoverRunner
from django.test.utils import override_settings


class TempMediaTestRunner(DiscoverRunner):
    """Isole MEDIA_ROOT dans un répertoire temporaire pendant les tests."""

    def setup_test_environment(self, **kwargs):
        super().setup_test_environment(**kwargs)
        self._temp_media_dir = tempfile.mkdtemp(prefix='nexus_test_media_')
        self._media_override = override_settings(MEDIA_ROOT=self._temp_media_dir)
        self._media_override.enable()

    def teardown_test_environment(self, **kwargs):
        self._media_override.disable()
        shutil.rmtree(self._temp_media_dir, ignore_errors=True)
        super().teardown_test_environment(**kwargs)
