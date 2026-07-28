-- Remove leftover cross-schema FK that blocks Prisma db push.
-- `brands` is not part of DevSync; it references auth.users.
ALTER TABLE IF EXISTS public.brands DROP CONSTRAINT IF EXISTS brands_user_id_fkey;
DROP TABLE IF EXISTS public.brands CASCADE;
