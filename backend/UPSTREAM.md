# API source included with the upgrade

This directory is the complete API runtime for this upgrade, based on upstream
Academicall-api commit 3f7c521. The submodule could be cloned but GitHub rejected
its push with “No anonymous write access”. This snapshot keeps all server work,
private question assets, migrations, and tests in the pushed main repository.

Use this directory for deployment and migrations; the root Dockerfile does so.
The existing Academicall-api submodule pointer remains unchanged. It is not the
upgraded backend. No upstream commit that GitHub cannot fetch is referenced.
Root src/controllers, src/routes and prisma are older compatibility scaffolding;
do not deploy those for this upgrade or mix their migration history with this API.

After upstream access is available, copy the changes into that repository and
review/deploy them there, then update the submodule pointer. Keep one API database
and migration history. See ../UPGRADE.md for ordered rollout instructions.
