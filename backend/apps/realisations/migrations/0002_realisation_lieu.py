from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('realisations', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='realisation',
            name='lieu',
            field=models.CharField(
                blank=True,
                help_text='Ville, région ou sites de déploiement (ex. Dakar & Thiès).',
                max_length=200,
                verbose_name='Lieu',
            ),
        ),
    ]
