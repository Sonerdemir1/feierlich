#!/bin/sh
set -e

# `db push` gleicht die Datenbank-Struktur an. Bewusst OHNE
# --accept-data-loss: wuerde eine Aenderung Daten loeschen, bricht der Start ab
# (die vorherige Version bleibt online), statt Daten zu verlieren.
# Spaeter auf `prisma migrate deploy` mit Migrationshistorie umstellen.
# Der Seed nutzt upsert() und darf bei jedem Start laufen.
npx prisma db push
npx prisma db seed

exec npm run start
