/* ============================================================================
 * Streets Billboard CMS — configuration
 * ----------------------------------------------------------------------------
 * 1. Create a free project at https://supabase.com
 * 2. In the Supabase SQL editor run:  supabase/schema.sql  then  supabase/seed.sql
 * 3. Create an admin user for streetsbillboardbw@gmail.com
 *    (Authentication → Users → Add user) and add its UUID to the public.admins
 *    table (see the comment at the bottom of schema.sql).
 * 4. Copy your Project URL and "anon public" API key from
 *    Supabase Dashboard → Project Settings → API into the two fields below.
 * 5. Open /StreetsAdmin (StreetsAdmin/index.html) and sign in with the admin
 *    user's e-mail + password. The admin page is unlisted — it is not linked
 *    from the public site.
 *
 * While these fields are empty the site keeps using its built-in static
 * content, and /StreetsAdmin runs in "Demo mode" (browser localStorage only).
 * ========================================================================== */
window.SB_CMS_CONFIG = {
  supabaseUrl: '',        // e.g. 'https://abcdefghijklm.supabase.co'
  supabaseAnonKey: '',    // e.g. 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  mediaBucket: 'media'    // public storage bucket created by schema.sql
};
