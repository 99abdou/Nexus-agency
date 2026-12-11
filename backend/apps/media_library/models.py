import os
from io import BytesIO
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models
from PIL import Image, ImageOps


def validate_image_extension(value):
    ext = os.path.splitext(value.name)[1].lower()
    valid_extensions = {'.jpg', '.jpeg', '.png', '.webp', '.avif'}
    if ext not in valid_extensions:
        raise ValidationError(
            "Format d'image non pris en charge. Formats acceptés : JPG, PNG, WebP, AVIF."
        )


def validate_image_size(value):
    max_size_mb = 10
    if value.size > max_size_mb * 1024 * 1024:
        raise ValidationError(f"La taille du fichier ne doit pas dépasser {max_size_mb} Mo.")


class Media(models.Model):
    """Média image avec texte alternatif et point de recadrage (point focal)."""

    titre = models.CharField('Titre interne', max_length=255, blank=True)
    fichier = models.ImageField(
        'Fichier image',
        upload_to='uploads/%Y/%m/',
        validators=[validate_image_extension, validate_image_size],
    )
    alt = models.CharField(
        'Texte alternatif (accessibilité)',
        max_length=255,
        help_text="Description concise de l'image pour les lecteurs d'écran et le SEO.",
    )
    focal_x = models.FloatField(
        'Point focal horizontal (X)',
        default=0.5,
        validators=[MinValueValidator(0.0), MaxValueValidator(1.0)],
        help_text="Entre 0.0 (gauche) et 1.0 (droite). Défaut : 0.5 (centre).",
    )
    focal_y = models.FloatField(
        'Point focal vertical (Y)',
        default=0.5,
        validators=[MinValueValidator(0.0), MaxValueValidator(1.0)],
        help_text="Entre 0.0 (haut) et 1.0 (bas). Défaut : 0.5 (centre).",
    )
    crop_x = models.PositiveIntegerField('Recadrage X (px)', null=True, blank=True)
    crop_y = models.PositiveIntegerField('Recadrage Y (px)', null=True, blank=True)
    crop_width = models.PositiveIntegerField('Largeur recadrée (px)', null=True, blank=True)
    crop_height = models.PositiveIntegerField('Hauteur recadrée (px)', null=True, blank=True)
    largeur = models.PositiveIntegerField('Largeur (px)', null=True, blank=True, editable=False)
    hauteur = models.PositiveIntegerField('Hauteur (px)', null=True, blank=True, editable=False)
    taille_octets = models.PositiveIntegerField('Taille (octets)', null=True, blank=True, editable=False)
    mime_type = models.CharField('Type MIME', max_length=100, blank=True, editable=False)
    fichier_recadre = models.ImageField(
        'Version recadrée',
        upload_to='uploads/crops/%Y/%m/',
        blank=True,
        null=True,
        editable=False,
    )
    created_at = models.DateTimeField('Créé le', auto_now_add=True)
    updated_at = models.DateTimeField('Modifié le', auto_now=True)

    class Meta:
        verbose_name = 'Média'
        verbose_name_plural = 'Médias'
        ordering = ['-created_at']

    def __str__(self):
        return self.titre or self.alt or os.path.basename(self.fichier.name)

    def clean(self):
        super().clean()
        crop_fields = [self.crop_x, self.crop_y, self.crop_width, self.crop_height]
        if any(v is not None for v in crop_fields) and not all(v is not None for v in crop_fields):
            raise ValidationError(
                "Pour recadrer l'image, les 4 valeurs (X, Y, largeur, hauteur) doivent être renseignées."
            )

    def _process_image_metadata_and_crop(self):
        if not self.fichier:
            return
        self.fichier.open('rb')
        img = Image.open(self.fichier)
        img = ImageOps.exif_transpose(img)
        self.largeur, self.hauteur = img.size
        self.taille_octets = getattr(self.fichier, 'size', None)
        fmt = (img.format or 'JPEG').upper()
        mime_map = {
            'JPEG': 'image/jpeg',
            'JPG': 'image/jpeg',
            'PNG': 'image/png',
            'WEBP': 'image/webp',
            'AVIF': 'image/avif',
        }
        self.mime_type = mime_map.get(fmt, 'image/jpeg')

        # Générer une version recadrée si les coordonnées de recadrage sont fournies
        if all(
            v is not None
            for v in (self.crop_x, self.crop_y, self.crop_width, self.crop_height)
        ) and self.crop_width > 0 and self.crop_height > 0:
            left = min(self.crop_x, max(0, img.width - 1))
            top = min(self.crop_y, max(0, img.height - 1))
            right = min(left + self.crop_width, img.width)
            bottom = min(top + self.crop_height, img.height)
            if right > left and bottom > top:
                cropped = img.crop((left, top, right, bottom))
                buffer = BytesIO()
                save_format = 'PNG' if fmt == 'PNG' else 'WEBP'
                if cropped.mode in ('RGBA', 'P') and save_format == 'JPEG':
                    cropped = cropped.convert('RGB')
                cropped.save(buffer, format=save_format, quality=88)
                base_name = os.path.splitext(os.path.basename(self.fichier.name))[0]
                ext = 'png' if save_format == 'PNG' else 'webp'
                self.fichier_recadre.save(
                    f'{base_name}_crop.{ext}',
                    ContentFile(buffer.getvalue()),
                    save=False,
                )

    def save(self, *args, **kwargs):
        self.full_clean()
        if self.fichier:
            self._process_image_metadata_and_crop()
        super().save(*args, **kwargs)

    @property
    def url_publique(self):
        if self.fichier_recadre:
            return self.fichier_recadre.url
        return self.fichier.url if self.fichier else ''
