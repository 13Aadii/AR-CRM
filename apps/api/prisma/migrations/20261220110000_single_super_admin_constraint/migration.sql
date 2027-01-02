-- Enforce at most one Super Admin row in `User` at the MySQL database level.
-- Generated column returns 1 when isSuperAdmin = 1 and NULL otherwise;
-- MySQL allows multiple NULLs in a UNIQUE index, but at most one 1.
-- Enforce at most one Super Admin row in User.
-- Enforce at most one Super Admin row in User.

ALTER TABLE `User`
    ADD COLUMN `superAdminGuard` TINYINT
    GENERATED ALWAYS AS (
        IF(`isSuperAdmin` = 1, 1, NULL)
    ) VIRTUAL;

CREATE UNIQUE INDEX `uniq_single_super_admin`
    ON `User` (`superAdminGuard`);
