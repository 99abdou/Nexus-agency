from .base import *

DEBUG = True

# Vite (5173) et le front local envoient Origin: http://localhost:5173.
# Sans ça, le navigateur affiche « Failed to fetch » sur /auth/admin/login/.
CORS_ALLOW_ALL_ORIGINS = True
