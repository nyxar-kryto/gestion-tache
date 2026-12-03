# Image de base : PHP avec le serveur Apache
FROM php:8.3-apache

# Dossier de travail dans le conteneur
WORKDIR /var/www/app

# Copie du projet (sauf ce qui est dans .dockerignore)
COPY . /var/www/app

# Apache : le site est dans public/, et /api mène au dossier api/
RUN sed -i 's|/var/www/html|/var/www/app/public|g' /etc/apache2/sites-available/000-default.conf \
 && echo 'Alias /api /var/www/app/api' > /etc/apache2/conf-available/api.conf \
 && a2enconf api

# Apache doit pouvoir écrire dans storage/
RUN chown -R www-data:www-data /var/www/app/storage

EXPOSE 80