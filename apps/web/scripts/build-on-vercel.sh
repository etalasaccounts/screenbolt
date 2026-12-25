#!/bin/sh
# Vercel runs this for every deployment. Production also gets the migrations that it does not have yet.
#
# The build comes first, so a build that fails changes nothing in the database. drizzle-kit runs all
# waiting migrations in one transaction. If one fails, none is applied, the deployment stops, and the
# old version stays online.
set -e

pnpm build
if [ "$VERCEL_ENV" = "production" ]; then
  pnpm db:migrate
fi
