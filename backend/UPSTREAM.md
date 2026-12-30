# API source and deployment

The API repository branch `comma/8162840576` is pushed through `08db01b`.
The initial anonymous-write failure was resolved during the live-QA follow-up
using the connected GitHub credential. The parent submodule now references that
fetchable revision.

`backend/` is a self-contained source copy for the main repository's Dockerfile
and downloadable ZIP. Its Express source and Prisma migration history match the
API branch. Use one API service and one database migration history. The API repo
can be deployed directly, or the root Dockerfile can deploy this copy.

The duplicate root API/schema and nested project snapshot were deleted. Generated
node_modules and dist files were removed from the API repository; install/build
from its lockfile. The API Dockerfile no longer overwrites installed dependencies
with a checked-in node_modules tree.

See ../UPGRADE.md for configuration and docs/LIVE-QA.md in the main repository for
live findings and the deployment status.
