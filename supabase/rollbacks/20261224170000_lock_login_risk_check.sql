-- Puts the grants on assess_login_risk back exactly as they were before 20261224170000.

GRANT EXECUTE ON FUNCTION public.assess_login_risk(uuid, text, text, text, text) TO PUBLIC, anon, authenticated;
